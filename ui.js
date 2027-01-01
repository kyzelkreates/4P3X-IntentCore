// 4P3X AI™ · Kyzel Kreates™ · SPDX-License-Identifier: MIT
const $ = (id) => document.getElementById(id);
const esc = (x) =>
  String(x).replace(
    /[<>&"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const clone = (x) => JSON.parse(JSON.stringify(x));
const paths = {
  play: 'M6 4l13 8-13 8z',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  run: 'M3 12h5l3-9 4 18 3-9h3',
  core: 'M12 2 2 8l10 6 10-6-10-6M2 12l10 6 10-6M2 16l10 6 10-6',
  bridge: 'M3 3h18v14H9l-6 4zM7 8h10M7 12h6',
  copy: 'M9 8h12v13H9zM5 16H3V3h12v2',
  next: 'M4 12h16m-7-7 7 7-7 7',
  speaker: 'M4 9h4l5-5v16l-5-5H4zM17 8q4 4 0 8m3-11q6 7 0 14',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v1',
  access: 'M3 19 9 4l6 15M5 14h8m3-3q5-4 5 2v6m0-5c-8-1-7 7 0 4',
};
const icon = (k) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const names = ['4P3X IntentBench™', '4P3X IntentCore™', '4P3X Bridge™'],
  panels = [0, 1, 2].map((n) => $('pane' + n));
const chip = (s, c = '') => `<span class="chip ${c}">${esc(s)}</span>`;
function options(arr, selected) {
  return arr
    .map((x) => {
      const [v, t] = Array.isArray(x) ? x : [x, x];
      return `<option value="${esc(v)}" ${String(v) === String(selected) ? 'selected' : ''}>${esc(t)}</option>`;
    })
    .join('');
}
function bind(id, fn) {
  $(id).onclick = fn;
}
const byReason = {
  clear: 'All declared checks passed for this simulation.',
  refused: 'The owner said no.',
  revoked: 'Permission was withdrawn. Old approvals stay retired.',
  stale: 'The information needs a fresh check.',
  budget: 'The proposed cost exceeds the cap.',
  meaning: 'A rewrite or accessible version needs checking.',
  migration: 'The replacement assistant has not been reviewed.',
  missing: 'A required condition is absent from the plan.',
  extra: 'A possibly unrelated condition is attached.',
  uncertain: 'The wording is tentative.',
  disagree: 'At least one participant is waiting or unsure.',
  evidence: 'There are too few independent sources.',
  waiting: 'A required condition remains unmet.',
  permission: 'There is no current owner permission.',
};
const describe = (d) => ({ ask: 'Clarify', hold: 'Hold', allow: 'Ready in simulation' })[d];
const summary = (r) =>
  `<div class="result ${r.decision}">${chip(describe(r.decision), r.decision)}<p>${esc(byReason[r.reason])}</p></div>`;
let toastTimer;
function notify(msg) {
  clearTimeout(toastTimer);
  $('toast').textContent = msg;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => ($('toast').hidden = true), 4200);
}
function popup(title, html) {
  $('modalTitle').textContent = title;
  $('modalContent').innerHTML = '<div class="stack">' + html + '</div>';
  if (!$('modal').open) $('modal').showModal();
}
bind('close', () => $('modal').close());
function save(name, text) {
  if (window.Native) {
    Native.save(name, text);
    return;
  }
  const a = document.createElement('a');
  a.download = name;
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function readFile(el, fn, limit = 24000000) {
  const f = el.files[0];
  el.value = '';
  if (!f) return;
  if (f.size > limit) return notify('File too large. Choose a smaller JSON file.');
  const r = new FileReader();
  r.onload = () => {
    try {
      fn(r.result);
    } catch (e) {
      notify('Cannot import. ' + e.message.slice(0, 130));
    }
  };
  r.onerror = () => notify('This device could not read the file.');
  r.readAsText(f);
}
window.voiceReport = (text) => {
  if ($('speechState')) $('speechState').textContent = String(text).slice(0, 220);
};
function stopVoice() {
  if (window.Native) Native.stop();
  else if (window.speechSynthesis) window.speechSynthesis.cancel();
}
function speak(t) {
  stopVoice();
  voiceReport('Requesting local English voice…');
  if (window.Native) return Native.speak(t);
  const synth = window.speechSynthesis,
    voice = synth && synth.getVoices().find((v) => v.localService && /^en/i.test(v.lang));
  if (!voice) {
    voiceReport('No local English voice available.');
    return notify('No local English voice detected. Use the reading view.');
  }
  const u = new SpeechSynthesisUtterance(t);
  u.onstart = () => voiceReport('Playback started. Check your speaker.');
  u.onend = () => voiceReport('Voice engine finished.');
  u.voice = voice;
  u.rate = 0.94;
  u.onerror = () => notify('Voice unavailable. The text is still visible.');
  synth.speak(u);
}
if (window.speechSynthesis) window.speechSynthesis.getVoices();
bind('access', () => {
  popup(
    'Reading options',
    `<p>Changes apply until you close the app.</p><button id="larger">${document.documentElement.classList.contains('large') ? 'Standard' : 'Larger'} text</button><button id="contrast">Toggle high contrast</button><button id="stopSpeak">Stop reading aloud</button>`,
  );
  for (const [id, cls] of [
    ['larger', 'large'],
    ['contrast', 'contrast'],
  ])
    bind(id, () => {
      document.documentElement.classList.toggle(cls);
      $('modal').close();
    });
  bind('stopSpeak', stopVoice);
});
bind('help', () =>
  popup(
    'Your private workspace',
    `<p>${standalone ? names[START] : 'Open 4P3X IntentBench™ to test, 4P3X IntentCore™ to rehearse decisions, or 4P3X Bridge™ to review a message.'}</p><p>Runs offline. Plan actions are simulated. No AI account, network request, automatic send, booking or contact access. Copying or sharing puts the text outside this app.</p><p>A 4P3X Bridge™ draft can be saved for 30 minutes on Android by request. 4P3X IntentCore™ can keep anonymous withdrawal numbers in local storage. Exports are plain files. Only use fictional or consented, de-identified material. Clear saved drafts on shared devices.</p><p>Information you paste is a snapshot. Check the original conversation before acting. Voice requires a local English voice.</p>${chip('4P3X AI™ · Community Independence Edition ' + VERSION, 'purple')}`,
  ),
);
let active = START;
function openProject(n) {
  stopVoice();
  active = n;
  panels.forEach((p, i) => {
    p.hidden = i !== n;
    if ($('nav' + i)) $('nav' + i).setAttribute('aria-current', i === n ? 'page' : 'false');
  });
  $('kicker').textContent = [
    '01   /   Behavioural testing',
    '02   /   Decision rehearsal',
    '03   /   Message review',
  ][n];
  const title = $('title');
  title.textContent = '4P3X ';
  const product = document.createElement('em');
  product.textContent = names[n].slice(5);
  title.append(product);
  $('subtitle').textContent = [
    'Test what an assistant would do when the facts change.',
    'Check what depends on what before you act.',
    'Catch changes before you send.',
  ][n];
  document.title = '4P3X AI™ · ' + names[n];
  window.scrollTo(0, 0);
}
$('access').innerHTML = icon('access');
$('help').innerHTML = icon('info');
$('heroart').innerHTML =
  '<svg viewBox="0 0 300 114" fill="none" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="c"><stop stop-color="#94fa53"/><stop offset="0.5" stop-color="#f8d894"/><stop offset="1" stop-color="#ac65ff"/></linearGradient></defs>' +
  Array.from(
    { length: 7 },
    (_, i) =>
      `<path d="M${i * 7} ${21 + i * 12}h40l23 -17h31l26 26h54l21 -21h50l12 12h${30 - i * 3}" stroke="url(#c)" opacity="${i === 3 ? 1 : 0.32}" stroke-width="1.3"/><circle cx="${i * 7 + 40}" cy="${21 + i * 12}" r="2" fill="#afff75"/>`,
  ).join('') +
  '<path d="M150 6 198 32v49l-48 27-48-27V32Z" fill="#0e0c14" stroke="url(#c)" stroke-width="2"/><path d="M150 14 190 36v41l-40 22-40-22V36Z" fill="#191323" stroke="#594076"/><g id="heroGlyph"></g></svg>';
function showProject(n) {
  openProject(n);
  Community.render(n);
  $('heroGlyph').innerHTML =
    `<path transform="translate(126 33) scale(2)" d="${paths[['run', 'core', 'bridge'][n]]}" stroke="url(#c)" stroke-width="1.8" stroke-linecap="round"/>`;
}
if (!standalone)
  $('nav').innerHTML = names
    .map((x, i) => `<button id="nav${i}">${icon(['run', 'core', 'bridge'][i])}${x}</button>`)
    .join('');
if (!standalone) names.forEach((x, i) => bind('nav' + i, () => showProject(i)));

bind('showMark', () => {
  popup(
    '4P3X AI™',
    '<img class="bigmark" id="bigmark" alt="4P3X AI emblem"><p>Obsidian edition · Community Independence Edition<br>Kyzel Kreates™</p>',
  );
  $('bigmark').src = $('showMark').firstElementChild.src;
});
function parseSafe(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch (_) {
    throw SyntaxError('Invalid JSON.');
  }
  const stack = [],
    tokens = /"(?:[^"\\]|\\.)*"\s*:?|[\[\]{}]/gu;
  let m;
  while ((m = tokens.exec(text)) !== null) {
    const t = m[0];
    if (t === '[' || t === '{') {
      if (stack.length > 15) throw Error('Too deeply nested.');
      stack.push(new Set());
    } else if (t === ']' || t === '}') stack.pop();
    else if (t.endsWith(':')) {
      const k = JSON.parse(t.slice(0, -1)),
        keys = stack[stack.length - 1];
      if (keys.has(k)) throw Error('Repeated JSON field.');
      keys.add(k);
    }
  }
  return obj;
}
