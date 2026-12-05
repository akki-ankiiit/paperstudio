# Functional smoke suite for paper-studio (Python Playwright). Run: python3 tests/functional.spec.py
import json, pathlib, re, time, traceback
from playwright.sync_api import sync_playwright

BASE = "http://localhost:5183/"
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
MOBILE = {"width": 390, "height": 844}
results, page_errors = [], []
current = [""]
OUT = pathlib.Path(__file__).parent


def clear(p):
    p.click(".native-editor")
    p.eval_on_selector(".native-editor", "el => el.setSelectionRange(0, el.value.length)")
    p.keyboard.press("Delete")
    p.wait_for_timeout(300)
    assert val(p) == "", f"clear failed: {val(p)[:40]!r}"


def open_page(browser, **opts):
    ctx = browser.new_context(viewport=opts.pop("viewport", MOBILE), **opts)
    page = ctx.new_page()
    page.on("pageerror", lambda e: page_errors.append({"test": current[0], "msg": str(e)}))
    page.goto(BASE, wait_until="load")
    page.wait_for_selector(".native-editor", state="attached", timeout=20000)
    page.wait_for_timeout(4000)
    clear(page)
    return ctx, page


def val(p): return p.eval_on_selector(".native-editor", "el => el.value")
def ink(p): return p.eval_on_selector(".ink-layer", "el => el.textContent")
def marker(p): return p.eval_on_selector(".caret-marker", "el => el.getBoundingClientRect().top")
def sel(p): return p.eval_on_selector(".native-editor", "el => el.selectionStart")


def run(name, fn):
    current[0] = name
    r = {"name": name, "status": "PASS", "detail": ""}
    try:
        r["detail"] = fn() or ""
    except AssertionError as e:
        r["status"], r["detail"] = "FAIL", str(e)[:300]
    except Exception as e:
        r["status"], r["detail"] = "FAIL", f"{type(e).__name__}: {str(e).splitlines()[0][:300]}"
    results.append(r)
    print(r["status"], name, "-", r["detail"], flush=True)


def fresh(browser, **opts):
    global ctx, page
    if "ctx" in globals() and ctx:
        ctx.close()
    ctx, page = open_page(browser, **opts)


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=ARGS)
    ctx, page = open_page(browser)

    def t1():
        box = page.eval_on_selector(".paper-mask", "el => { const r = el.getBoundingClientRect(); return {x: r.left + r.width/2, y: r.top + r.height*0.6} }")
        page.mouse.click(box["x"], box["y"])
        a = page.evaluate("() => ({tag: document.activeElement.tagName, cls: document.activeElement.className})")
        assert a["tag"] == "TEXTAREA" and "native-editor" in a["cls"], f"activeElement={a}"
    run("1 focus: click paper -> textarea focused", t1)

    fresh(browser)
    def t2():
        s = "The quick brown fox jumps over the lazy dog while the typewriter hums along, line after line, steadily."
        text = (s + " " + s)[:200]
        assert len(text) == 200
        page.click(".native-editor")
        page.keyboard.type(text, delay=60)
        assert val(page) == text, f"value len={len(val(page))} mismatch"
        assert text in ink(page), "ink layer missing text"
        return "200/200 match; ink contains text"
    run("2 rapid typing 200 chars @60ms", t2)

    fresh(browser)
    def t3():
        page.click(".native-editor")
        page.keyboard.type("a")
        t0 = marker(page)
        r0 = page.eval_on_selector(".rail-stage", "el => el.style.transform + ' | ' + getComputedStyle(el).transform")
        h0 = page.eval_on_selector(".ink-layer", "el => el.getBoundingClientRect().height")
        page.keyboard.type("x" * 300, delay=0)
        page.wait_for_timeout(800)
        t1 = marker(page)
        r1 = page.eval_on_selector(".rail-stage", "el => el.style.transform + ' | ' + getComputedStyle(el).transform")
        h1 = page.eval_on_selector(".ink-layer", "el => el.getBoundingClientRect().height")
        assert h1 > h0, f"ink-layer height {h0:.0f}->{h1:.0f} (no wrap)"
        assert r0 != r1, f"rail-stage transform unchanged: {r0}"
        return f"ink height {h0:.0f}->{h1:.0f} (wrapped); marker top {t0:.1f}->{t1:.1f} (viewport-anchored, not asserted); rail {r0!r} -> {r1!r}"
    run("3 wrapping: caret-marker top + rail-stage transform change", t3)

    fresh(browser)
    def t4():
        page.click(".native-editor")
        page.keyboard.insert_text("abcdefgh")
        for _ in range(5): page.keyboard.press("Backspace")
        assert val(page) == "abc", f"after backspace={val(page)!r}"
        page.keyboard.press("Enter")
        page.keyboard.insert_text("d")
        assert val(page) == "abc\nd", f"after Enter={val(page)!r}"
    run("4 backspace x5 + Enter", t4)

    fresh(browser)
    def t5():
        page.click(".native-editor")
        page.keyboard.insert_text("Hello world")
        page.keyboard.press("Home")
        for _ in range(5): page.keyboard.press("ArrowRight")
        page.keyboard.type("X")
        assert val(page) == "HelloX world", f"Home+5R: {val(page)!r}"
        page.keyboard.press("End"); page.keyboard.press("ArrowLeft"); page.keyboard.press("ArrowLeft")
        page.keyboard.type("Y")
        assert val(page) == "HelloX worYld", f"End+2L: {val(page)!r}"
    run("5 cursor nav: Home/ArrowRight/ArrowLeft insertion offsets", t5)

    fresh(browser)
    def t6():
        page.click(".native-editor")
        page.keyboard.insert_text("The quick brown fox")
        page.eval_on_selector(".native-editor", "el => el.setSelectionRange(4, 9)")
        page.keyboard.insert_text("slow")
        assert val(page) == "The slow brown fox", f"{val(page)!r}"
    run("6 select word via setSelectionRange + insertText", t6)

    fresh(browser)
    def t7():
        page.click(".native-editor")
        page.keyboard.type("abc", delay=30)
        page.keyboard.press("Control+z")
        c = val(page)
        page.keyboard.press("Meta+z")
        m = val(page)
        return f'Control+z -> {c!r}; then Meta+z -> {m!r} (behaviour recorded, not asserted)'
    run("7 undo/redo Control+z / Meta+z (record)", t7)

    fresh(browser)
    def t8():
        u = "Café — naïve façade, 日本語, emoji 👩‍🌾✨, עברית"
        page.click(".native-editor")
        page.keyboard.insert_text(u)
        assert val(page) == u, f"value={val(page)!r}"
        i = ink(page)
        assert "👩‍🌾" in i, "ink missing ZWJ emoji 👩‍🌾"
        assert u in i, f"ink text != input: {i!r}"
    run("8 unicode: textarea + ink layer intact", t8)

    fresh(browser)
    def t9():
        page.click(".native-editor")
        chunk = ("lorem ipsum dolor sit amet " * 30)[:500]
        for _ in range(6): page.keyboard.insert_text(chunk)
        n = len(val(page))
        assert n == 3000, f"length after inserts={n}"
        page.keyboard.type("ZZZZ")
        assert len(val(page)) <= 3000, "exceeded 3000"
        loc = page.get_by_text(re.compile(r"\d[\d,]* / 3,000")).first
        t = loc.text_content(timeout=3000)
        assert "3,000" in t, f"counter={t!r}"
        return f"length={len(val(page))}; counter={t.strip()!r}"
    run("9 3000-char limit + counter", t9)

    fresh(browser)
    def t10():
        page.click(".native-editor")
        page.keyboard.type("Hello")
        page.wait_for_timeout(800)
        g = page.eval_on_selector(".carriage-grip", "el => { const r = el.getBoundingClientRect(); return r.left + r.width/2 }")
        m = page.eval_on_selector(".caret-marker", "el => { const r = el.getBoundingClientRect(); return r.left + r.width/2 }")
        assert abs(g - m) <= 12, f"grip x={g:.1f} marker x={m:.1f} diff={g-m:.1f}"
        return f"diff={g-m:.1f}px"
    run("10 carriage grip aligned with caret (<=12px)", t10)

    fresh(browser)
    def t11():
        page.click(".native-editor")
        page.keyboard.insert_text("Hello world, this is a longer line of text for dragging")
        page.wait_for_timeout(800)
        before = sel(page)
        b = page.eval_on_selector(".carriage-grip", "el => { const r = el.getBoundingClientRect(); return {x: r.left + r.width/2, y: r.top + r.height/2} }")
        page.mouse.move(b["x"], b["y"]); page.mouse.down()
        for i in range(1, 13): page.mouse.move(b["x"] - 5 * i, b["y"])
        page.mouse.up()
        page.wait_for_timeout(400)
        after = sel(page)
        assert after < before, f"selectionStart {before}->{after}"
        return f"selectionStart {before}->{after}"
    run("11 carriage drag 60px left decreases selectionStart", t11)

    fresh(browser)
    def t12():
        page.click(".native-editor")
        page.keyboard.insert_text(" zebrafern")
        page.wait_for_timeout(1000)
        page.reload(wait_until="load")
        page.wait_for_selector(".native-editor", state="attached", timeout=20000)
        page.wait_for_timeout(4000)
        assert "zebrafern" in val(page), f"value={val(page)[:80]!r}"
    run("12 persistence across reload", t12)

    fresh(browser)
    def t13():
        btn = page.locator("button[aria-label='Mute sounds']:visible, button[aria-label='Enable sounds']:visible, .sound-toggle:visible").first
        assert btn.count() > 0, "no sound toggle"
        read = "el => ({p: el.getAttribute('aria-pressed'), l: el.getAttribute('aria-label'), t: el.textContent.trim()})"
        before = btn.evaluate(read)
        btn.click(); page.wait_for_timeout(300)
        after = btn.evaluate(read)
        assert after != before, f"no state change: {before}"
        return f"before={before} after={after}"
    run("13 sound toggle state change", t13)

    ctx.close()
    ctx, page = open_page(browser, reduced_motion="reduce")
    def t14():
        page.click(".native-editor")
        page.keyboard.type("calm words", delay=30)
        assert val(page) == "calm words", f"{val(page)!r}"
    run("14 reduced motion: typing works", t14)
    ctx.close()

    b2 = pw.chromium.launch(args=["--disable-gpu", "--disable-webgl", "--disable-3d-apis"])
    c2 = b2.new_context(viewport=MOBILE)
    p2 = c2.new_page()
    p2.on("pageerror", lambda e: page_errors.append({"test": "15 webgl-fallback", "msg": str(e)}))
    current[0] = "15 webgl-fallback"
    try:
        p2.goto(BASE, wait_until="load")
        p2.wait_for_selector(".native-editor", state="attached", timeout=20000)
        p2.wait_for_timeout(4000)
        has_canvas = p2.query_selector(".rail-stage canvas") is not None
        clear(p2)
        p2.keyboard.type("fallback ok", delay=20)
        v = val(p2)
        assert v == "fallback ok", f"value={v!r}"
        results.append({"name": "15 WebGL fallback (no swiftshader, --disable-webgl)", "status": "PASS", "detail": f"typing value correct; .rail-stage canvas present={has_canvas}"})
    except Exception as e:
        results.append({"name": "15 WebGL fallback (no swiftshader, --disable-webgl)", "status": "FAIL", "detail": str(e).splitlines()[0][:300]})
    print(results[-1], flush=True)
    c2.close(); b2.close()

    ctx, page = open_page(browser, viewport={"width": 1440, "height": 900})
    def t16():
        page.get_by_role("button", name="Start writing").click()
        page.wait_for_timeout(300)
        tag = page.evaluate("() => document.activeElement.tagName")
        assert tag == "TEXTAREA", f"activeElement={tag}"
        over = []
        for w in [1440, 1280, 1024, 768, 390, 375]:
            page.set_viewport_size({"width": w, "height": 900})
            page.wait_for_timeout(300)
            sw, iw = page.evaluate("() => [document.documentElement.scrollWidth, window.innerWidth]")
            if sw > iw: over.append(f"{w}: scrollWidth={sw}")
        assert not over, "overflow " + ", ".join(over)
        return "focus ok; no overflow at 1440/1280/1024/768/390/375"
    run("16 desktop: Start writing focuses textarea; no h-overflow", t16)

    def t17():
        assert not page_errors, json.dumps(page_errors)[:400]
        return "0 pageerror events"
    run("17 no uncaught page errors (all tests)", t17)

    ctx.close(); browser.close()

lines = ["# Functional test results", "", f"Target: {BASE} (Python Playwright, chromium)", "",
         "| # | Test | Status | Detail |", "|---|---|---|---|"]
for i, r in enumerate(results, 1):
    lines.append(f"| {i} | {r['name']} | {r['status']} | {r['detail'].replace('|', '\\|')} |")
lines += ["", f"Page errors collected: {len(page_errors)}"] + [f"- [{e['test']}] {e['msg']}" for e in page_errors]
(OUT / "RESULTS.md").write_text("\n".join(lines) + "\n")
(OUT / "results.json").write_text(json.dumps({"results": results, "pageErrors": page_errors}, indent=2, ensure_ascii=False))
print("done")
