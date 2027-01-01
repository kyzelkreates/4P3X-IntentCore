"""Run with Python Playwright and a local Chromium executable."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

def check(browser, page):
    ctx = browser.new_context(offline=True, viewport={"width": 320, "height": 780})
    p = ctx.new_page()
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("request", lambda r: errors.append("Network") if r.url.startswith("http") else None)
    p.set_default_timeout(5000)
    p.goto(page.resolve().as_uri())
    assert p.locator("#showMark img").evaluate("(img)=>img.naturalWidth>0")
    suite = page.stem.endswith("Suite")
    for n in range(3) if suite else [p.evaluate("START")]:
        if suite:
            p.click("#nav" + str(n))
        brand = ['4P3X IntentBench™', '4P3X IntentCore™', '4P3X Bridge™'][n]
        assert p.inner_text('#title') == brand and brand in p.title()
        if suite:
            assert p.inner_text('#nav' + str(n)) == brand
        assert p.is_visible("#pane" + str(n))
        p.evaluate("""() => {
          const e=document.querySelector('section:not([hidden]) textarea');
          if(e){ e.value='DEMO-PRIVATE-NEVER-EXPORT'; e.dispatchEvent(new Event('input')); }
        }""")
        if not p.evaluate("document.querySelector('#community').open"):
            p.click("#community summary")
        p.click("#tryUnit")
        assert '3 / 3' in p.inner_text("#unitStatus"), p.inner_text("#unitStatus")
        assert p.input_value("#walkResult") == '0'
        p.select_option("#walkResult", "2")
        p.select_option("#walkCase", "1")
        assert p.input_value("#walkResult") == '0'
        p.select_option("#walkTopic", "2")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        p.click("#walkPreview")
        preview = p.inner_text("#walkJSON")
        assert 'DEMO-PRIVATE' not in preview
        with p.expect_download() as event:
            p.click("#walkSave")
        result = json.loads(event.value.path().read_text())
        assert result["project"] == brand
        assert result == json.loads(preview)
        assert set(result) == {"version","project","manual","feedback"}
        assert result["feedback"] == "Privacy concern"
        assert result["version"] == "0.7.0"
        assert [r["result"] for r in result["manual"]] == ["Failed","Not tested","Not tested"]
        print("PASS", result["project"], "logic, manual separation, preview, local export and narrow view")
    assert not errors, errors
    ctx.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=sys.argv[1])
        for path in sorted(Path("dist").glob("*.html")):
            check(browser, path)
        browser.close()
