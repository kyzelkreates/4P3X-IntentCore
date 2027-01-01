// 4P3X AI™ · Kyzel Kreates™ · SPDX-License-Identifier: MIT
package uk.co.kyzelkreates.intentcore;

import android.app.*;
import android.os.*;
import android.content.*;
import android.graphics.Insets;
import android.net.Uri;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

/** One bundled HTML page. Android document and text operations always use the system UI. */
public final class MainActivity extends Activity {
    private static final int IMPORT = 1, EXPORT = 2;
    private static final String PAGE = "https://intent.invalid/index.html";
    private WebView view;
    private boolean ready, foreground, loadingSpeech;
    private volatile boolean destroyed;
    private AlertDialog inboundDialog, shareDialog;
    private String incoming, pendingSave, firstUtterance;
    private ValueCallback<Uri[]> chooser;
    private TextToSpeech speech;
    private int speechRequest;
    private String lastPart;
    private DraftVault drafts;

    private void notice(String text) {
        if (!destroyed) Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }
    private void ui(Runnable action) {
        runOnUiThread(() -> {
            if (!destroyed) try { action.run(); }
            catch (RuntimeException error) { notice("This operation is unavailable on this device."); }
        });
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        drafts=new DraftVault(getApplicationContext());
        if (Build.VERSION.SDK_INT>=33) setRecentsScreenshotEnabled(false);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff08080c);
        view = new WebView(this);
        view.setSaveEnabled(false);
        frame.addView(view, FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT);
        view.setBackgroundColor(0xff08080c);
        view.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        if (Build.VERSION.SDK_INT >= 35) {
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        WebSettings s = view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setBlockNetworkLoads(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setSaveFormData(false);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        CookieManager.getInstance().setAcceptCookie(false);
        WebView.setWebContentsDebuggingEnabled(false);
        view.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return new WebResourceResponse("text/plain","UTF-8",403,"Offline",null,new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView v, String url) { ready=true; receive(); }
        });
        view.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> result, FileChooserParams p) {
                if (chooser!=null) { result.onReceiveValue(null); return true; }
                chooser=result;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_LOCAL_ONLY, true);
                try { startActivityForResult(i,IMPORT); }
                catch (RuntimeException e) { chooser=null; result.onReceiveValue(null); notice("No local document picker."); }
                return true;
            }
        });
        view.addJavascriptInterface(new DeviceTools(), "Native");
        Intent launch=getIntent();
        setIntent(new Intent(Intent.ACTION_MAIN));
        // Don't replay a previously accepted or rejected external share on recreation.
        if (state==null && launch!=null && (launch.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY)==0)
            capture(launch);
        try (InputStream f=getAssets().open("index.html"); ByteArrayOutputStream bytes=new ByteArrayOutputStream()) {
            byte[] buf=new byte[8192]; int count;
            while ((count=f.read(buf))>0) bytes.write(buf,0,count);
            view.loadDataWithBaseURL(PAGE,bytes.toString("UTF-8"),"text/html","UTF-8",null);
        } catch (IOException error) { notice("Unable to open the bundled app."); finish(); }
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        capture(intent);
    }
    private void capture(Intent intent) { /* No inbox for this project. */ }
    @Override protected void onResume() {
        super.onResume();
        foreground=true;
        drafts.checkExpiryAsync();
        receive();
    }
    private void receive() {
        if (!ready || !foreground || destroyed || isFinishing() || incoming==null || inboundDialog!=null) return;
        String text=incoming;
        inboundDialog=new AlertDialog.Builder(this).setTitle("Open shared text in 4P3X Bridge™?")
            .setMessage("Only import this text if you shared it intentionally. Check that it belongs to this conversation.\n\n"+text)
            .setNegativeButton("Cancel",null)
            .setPositiveButton("Open",(d,n)-> {
                if (destroyed || !foreground) return;
                String arg=JSONObject.quote(text).replace("\u2028","\\u2028").replace("\u2029","\\u2029");
                view.evaluateJavascript("typeof window.receiveShared === 'function' && window.receiveShared("+arg+")", result->{
                    if ("false".equals(result)) notice("Text was not imported.");
                });
            }).setOnDismissListener((d)->{incoming=null; inboundDialog=null;}).show();
    }

    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        Uri uri=result==RESULT_OK && data!=null ? data.getData() : null;
        boolean ok=uri!=null && "content".equals(uri.getScheme());
        if (ok && checkUriPermission(uri, android.os.Process.myPid(), android.os.Process.myUid(),
                request==IMPORT ? Intent.FLAG_GRANT_READ_URI_PERMISSION : Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                !=android.content.pm.PackageManager.PERMISSION_GRANTED) {
            ok=false;
            notice("No document permission. Select a local file.");
        }
        if (request==IMPORT && chooser!=null) {
            ValueCallback<Uri[]> callback=chooser;
            chooser=null;
            callback.onReceiveValue(ok ? new Uri[]{uri} : null);
        } else if (request==EXPORT && pendingSave!=null) {
            String contents=pendingSave;
            pendingSave=null;
            if (!ok) { notice("Export cancelled."); return; }
            new Thread(()-> {
                try (OutputStream out=getContentResolver().openOutputStream(uri,"wt")) {
                    if(out==null) throw new IOException();
                    out.write(contents.getBytes(StandardCharsets.UTF_8));
                } catch (Exception e) { ui(()->notice("Could not save the file.")); return; }
                ui(()->notice("Export saved."));
            }).start();
        }
    }

    /** One user-selected recovery snapshot. No account data, export path or backup. */
    private static final class DraftVault {
        private static final String KEY="4P3XIntentDraft1", FILE="private-recovery", ITEM="snapshot";
        private static final long TTL=30L*60*1000;
        private static final int LIMIT=256*1024;
        private static final Object LOCK=new Object();
        private static final java.util.concurrent.ScheduledThreadPoolExecutor timer=
            new java.util.concurrent.ScheduledThreadPoolExecutor(1);
        private static java.util.concurrent.ScheduledFuture<?> cleanup;
        static { timer.setRemoveOnCancelPolicy(true); }
        private final Context app;
        private final SharedPreferences store;
        DraftVault(Context context) {
            app=context;
            store=context.getSharedPreferences(FILE,Context.MODE_PRIVATE);
        }
        private int boot() {
            return android.provider.Settings.Global.getInt(app.getContentResolver(),
                android.provider.Settings.Global.BOOT_COUNT,-1);
        }
        private KeyStore keystore() throws Exception {
            KeyStore ks=KeyStore.getInstance("AndroidKeyStore");
            ks.load(null);
            return ks;
        }
        private SecretKey key(boolean create) throws Exception {
            KeyStore ks=keystore();
            if (ks.containsAlias(KEY)) return (SecretKey)ks.getKey(KEY,null);
            if (!create) throw new IOException("Missing key");
            KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
            gen.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256).setRandomizedEncryptionRequired(true).build());
            return gen.generateKey();
        }
        private void schedule(long ms) {
            if (cleanup!=null) cleanup.cancel(false);
            cleanup=timer.schedule(()->restore(),ms,java.util.concurrent.TimeUnit.MILLISECONDS);
        }
        void checkExpiryAsync() { timer.execute(()->restore()); }
        boolean save(String text) {
            if (text==null || text.isEmpty() || text.length()>LIMIT) return false;
            byte[] message=text.getBytes(StandardCharsets.UTF_8);
            if (message.length>LIMIT) return false;
            synchronized (LOCK) {
                try {
                    byte[] payload=ByteBuffer.allocate(20+message.length).putLong(System.currentTimeMillis())
                        .putLong(SystemClock.elapsedRealtime()).putInt(boot()).put(message).array();
                    Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
                    cipher.init(Cipher.ENCRYPT_MODE,key(true));
                    byte[] iv=cipher.getIV();
                    if (iv==null || iv.length!=12) throw new IOException("Recovery unavailable");
                    byte[] box=cipher.doFinal(payload);
                    String value=Base64.encodeToString(ByteBuffer.allocate(12+box.length).put(iv).put(box).array(),Base64.NO_WRAP);
                    if (!store.edit().putString(ITEM,value).commit()) throw new IOException("Write failed");
                    schedule(TTL);
                    return true;
                } catch (Exception failure) { erase(); return false; }
            }
        }
        String restore() {
            synchronized (LOCK) {
                try {
                    String value=store.getString(ITEM,null);
                    if (value==null) return "";
                    if (value.length()>2*LIMIT) throw new IOException("Too large");
                    byte[] data=Base64.decode(value,Base64.NO_WRAP);
                    if (data.length<49 || data.length>LIMIT+48) throw new IOException("Invalid recovery file");
                    Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
                    cipher.init(Cipher.DECRYPT_MODE,key(false),new GCMParameterSpec(128,Arrays.copyOf(data,12)));
                    byte[] raw=cipher.doFinal(data,12,data.length-12);
                    ByteBuffer header=ByteBuffer.wrap(raw);
                    long wall=System.currentTimeMillis()-header.getLong();
                    long elapsed=SystemClock.elapsedRealtime()-header.getLong();
                    if (wall<0 || elapsed<0 || header.getInt()!=boot() || wall>=TTL || elapsed>=TTL) {
                        erase(); return "";
                    }
                    schedule(TTL-Math.max(wall,elapsed));
                    return new String(raw,20,raw.length-20,StandardCharsets.UTF_8);
                } catch (Exception failure) { erase(); return ""; }
            }
        }
        boolean erase() {
            synchronized (LOCK) {
                if (cleanup!=null) cleanup.cancel(false);
                cleanup=null;
                boolean ok;
                try { ok=store.edit().remove(ITEM).commit(); }
                catch (Exception failure) { ok=false; }
                try {
                    KeyStore ks=keystore();
                    if (ks.containsAlias(KEY)) ks.deleteEntry(KEY);
                } catch (Exception failure) { return false; }
                return ok;
            }
        }
    }

    /** Speech is always initiated on screen and restricted to installed local English voices. */
    private void report(String status) {
        if (ready && !destroyed) view.evaluateJavascript(
            "if(typeof window.voiceReport==='function')window.voiceReport("+JSONObject.quote(status)+")",null);
    }
    private void voiceError(String status) {
        quiet();
        report(status);
        notice(status);
    }
    private boolean available(Voice v) {
        return v!=null && !v.isNetworkConnectionRequired() && v.getLocale()!=null &&
            "en".equals(v.getLocale().getLanguage()) && v.getFeatures()!=null &&
            !v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED);
    }
    private void read(String text) {
        if (!foreground || destroyed) return;
        if (loadingSpeech) { firstUtterance=text; return; }
        if (speech==null) {
            loadingSpeech=true;
            firstUtterance=text;
            report("Checking installed English voices…");
            // Some engines call their initialisation callback before the constructor returns.
            try {
                speech=new TextToSpeech(this,status->new Handler(Looper.getMainLooper()).post(()->ui(()->{
                    loadingSpeech=false;
                    String requested=firstUtterance;
                    firstUtterance=null;
                    if (status!=TextToSpeech.SUCCESS || speech==null) {
                        TextToSpeech old=speech;
                        speech=null;
                        if (old!=null) old.shutdown();
                        voiceError("No speech engine available.");
                        return;
                    }
                    if (requested!=null) read(requested);
                })));
            } catch (RuntimeException error) { loadingSpeech=false; voiceError("Speech could not start."); }
            return;
        }
        try {
            Voice chosen=null;
            Set<Voice> voices=speech.getVoices();
            if (voices!=null) for (Voice voice:voices) {
                if (!available(voice)) continue;
                chosen=voice;
                if (Locale.UK.equals(voice.getLocale())) break;
            }
            if (chosen==null || speech.setVoice(chosen)!=TextToSpeech.SUCCESS || !available(speech.getVoice())) {
                voiceError("No installed offline English voice found."); return;
            }
            String prefix=(++speechRequest)+"-";
            String tag=speech.getVoice().getLocale().toLanguageTag();
            if (speech.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                @Override public void onStart(String id) {
                    ui(()->{if ((speechRequest+"-0").equals(id)) report("Reading aloud · "+tag+" · local voice");});
                }
                @Override public void onDone(String id) {
                    ui(()->{if (id!=null && id.equals(lastPart)) {lastPart=null;report("Speech engine finished.");}});
                }
                @Override public void onError(String id) {
                    ui(()->{if (id!=null && id.startsWith(speechRequest+"-")) voiceError("Speech engine failed. Check the installed voice.");});
                }
            })!=TextToSpeech.SUCCESS) { voiceError("Cannot monitor speech on this device."); return; }
            int size=TextToSpeech.getMaxSpeechInputLength()-1;
            if (size<2) {voiceError("Speech is unavailable."); return;}
            for (int i=0;i<text.length();) {
                int end=Math.min(i+size,text.length());
                if (end<text.length() && Character.isHighSurrogate(text.charAt(end-1))) end--;
                lastPart=prefix+i;
                if (speech.speak(text.substring(i,end),i==0?TextToSpeech.QUEUE_FLUSH:TextToSpeech.QUEUE_ADD,null,lastPart)==TextToSpeech.ERROR) {
                    voiceError("Offline speech is unavailable."); return;
                }
                i=end;
            }
        } catch (RuntimeException error) { voiceError("The installed voice could not be used."); }
    }
    private void quiet() {
        boolean active=firstUtterance!=null || lastPart!=null;
        firstUtterance=null; lastPart=null; speechRequest++;
        if (speech!=null) try { speech.stop(); } catch (RuntimeException ignored) {}
        if (active) report("Speech stopped.");
    }
    @Override protected void onPause() { foreground=false; quiet(); super.onPause(); }
    @Override protected void onDestroy() {
        destroyed=true;
        quiet();
        if (speech!=null) try { speech.shutdown(); } catch (RuntimeException ignored) {}
        if (chooser!=null) chooser.onReceiveValue(null);
        if (inboundDialog!=null) inboundDialog.dismiss();
        if (shareDialog!=null) shareDialog.dismiss();
        incoming=null; pendingSave=null;
        view.removeJavascriptInterface("Native");
        if (view.getParent() instanceof ViewGroup) ((ViewGroup)view.getParent()).removeView(view);
        view.destroy();
        super.onDestroy();
    }
    private final class DeviceTools {
        @JavascriptInterface public boolean checkpoint(String text) { return !destroyed && drafts.save(text); }
        @JavascriptInterface public String restore() { return destroyed ? "" : drafts.restore(); }
        @JavascriptInterface public boolean forget() { return !destroyed && drafts.erase(); }
        @JavascriptInterface public void copy(String text) {
            if (text==null || text.isEmpty() || text.length()>100000) return;
            ui(()->{
                ClipData clip=ClipData.newPlainText("4P3X IntentCore™ draft",text);
                PersistableBundle extras=new PersistableBundle();
                extras.putBoolean(ClipDescription.EXTRA_IS_SENSITIVE,true);
                clip.getDescription().setExtras(extras);
                ((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(clip);
                if (Build.VERSION.SDK_INT<33) notice("Copied.");
            });
        }
        @JavascriptInterface public void save(String name,String text) {
            if(name==null || text==null || text.length()>32000000) {ui(()->notice("File too large.")); return;}
            ui(()->{
                if (pendingSave!=null) { notice("An export is already open."); return; }
                String nameSafe=name.replaceAll("[^A-Za-z0-9._-]","_");
                boolean json=nameSafe.endsWith(".json");
                if(!json && !nameSafe.endsWith(".txt")) nameSafe+=".txt";
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(json?"application/json":"text/plain")
                    .putExtra(Intent.EXTRA_LOCAL_ONLY,true).putExtra(Intent.EXTRA_TITLE,nameSafe);
                pendingSave=text;
                try { startActivityForResult(i,EXPORT); }
                catch (RuntimeException e) {pendingSave=null; notice("No document picker available.");}
            });
        }
        @JavascriptInterface public void speak(String text) {
            if(text!=null && !text.isEmpty() && text.length()<=30000) ui(()->read(text));
        }
        @JavascriptInterface public void stop() { ui(()->quiet()); }
        @JavascriptInterface public void share(String text) {
            if (text==null || text.isEmpty() || text.length()>30000) return;
            ui(()->{
                if (!foreground || shareDialog!=null || incoming!=null) return;
                shareDialog=new AlertDialog.Builder(MainActivity.this).setTitle("Share this exact text?")
                    .setMessage(text).setNegativeButton("Cancel",null).setPositiveButton("Choose app",(d,n)->ui(()->{
                        if (!foreground) return;
                        Intent out=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text);
                        Intent picker=Intent.createChooser(out,"Choose a destination");
                        picker.putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS,new ComponentName[]{getComponentName()});
                        try { startActivity(picker); }
                        catch (ActivityNotFoundException error) { notice("No receiving app. Review again and use Copy."); }
                    })).setOnDismissListener(d->shareDialog=null).show();
            });
        }
    }
}
