"""End-to-end checks for kakanihomes.com, using the fake Firestore from the kakani-advisory test harness.
Run: python3 tests/test_homes.py  (needs ../kakani-advisory checked out next to this repo)"""
import asyncio, os, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ADV = os.path.join(os.path.dirname(HERE), "kakani-advisory", "tests", "e2e", "test_e2e.py")
__file__ = ADV
src = open(ADV).read(); exec(src[:src.index("async def main")])
P, F = [], []
def ok(c, m): (P if c else F).append(m); print(("PASS " if c else "FAIL ") + m)

async def main():
    import functools, http.server, threading
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=HERE)
    http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8798), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = "http://127.0.0.1:8798"
    from playwright.async_api import async_playwright
    errs = []
    import glob, re as _re
    wrong = set()
    for f in glob.glob(os.path.join(HERE, "**/*.html"), recursive=True):
        for u in _re.findall(r'href="https://kakaniwealth\.com(/[^"#?]*)', open(f).read()):
            if u != "/" and (os.path.exists(os.path.join(HERE, u.strip("/"), "index.html")) or os.path.isfile(os.path.join(HERE, u.strip("/")))): wrong.add(u)
    ok(not wrong, f"no link sends a kakanihomes page to kakaniwealth.com {sorted(wrong)[:5]}")
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await ctx_for(b); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(base + "/"); await pg.wait_for_timeout(1200)
        ok("Kakani Homes" in await pg.title() and await pg.locator(".kh-hero h1").count() == 1, "home page loads with Kakani Homes title")
        ok(await pg.locator("#pr-latest .pr-item").count() == 8, "home shows 8 featured listings")
        tabs = await pg.evaluate("[...document.querySelectorAll('#primary-nav .dd-toggle')].map(b=>b.textContent.replace('▾','').trim())")
        ok(tabs == ["Cities", "Buy", "Rent", "Manage", "Finance", "Interiors", "For Professionals"], f"top menu {tabs}")
        ok(await pg.locator(".kh-login-btn").is_visible() and await pg.locator(".kh-cta .kh-sl").is_visible(), "Login and Shortlist on top right")
        await pg.click(".kh-login-btn"); ok(await pg.locator("#kh-login").is_visible() and await pg.locator("#kh-google").is_visible(), "Login opens a modal with Google sign-in")
        await pg.keyboard.press("Escape"); ok(await pg.locator("#kh-login").is_hidden(), "Escape closes the login modal")
        ok(await pg.locator(".kh-partner[href='/partner-with-us/']").is_visible(), "Partner with us button at top right")
        ints = await pg.evaluate("[...[...document.querySelectorAll('.nav-dd')].find(d=>d.querySelector('.dd-toggle').textContent.includes('Interiors')).querySelectorAll('.dd-menu a')].map(a=>a.textContent)")
        ok(len(ints) >= 18 and "Modular Kitchen" in ints and "Pooja Room" in ints and "3 BHK Interiors" in ints, f"Interiors menu has all sub-tabs ({len(ints)})")
        an = open(os.path.join(HERE, "assets/analytics.js")).read()
        ok("G-BQ41RZYMPD" in an and "GTM-PV2V43PJ" in an and "zusd73ve8s" in an and "G-MYCQNWZ3WM" not in an, "Kakani Homes analytics IDs (GA4, GTM, Clarity)")
        await pg.click(".kh-tab[data-purpose=rent]"); await pg.select_option("#kh-form [name=city]", "Pune"); await pg.click("#kh-form button[type=submit]"); await pg.wait_for_timeout(1500)
        ok("/search/" in pg.url and "purpose=rent" in pg.url and "city=Pune" in pg.url and "type=" not in pg.url, f"home search goes to results {pg.url}")
        ok((await pg.inner_text("#sy-h1")) == "Properties for rent in Pune" and await pg.locator("#pr-grid .sy-card").count() > 0, "results page shows Pune rentals")
        await pg.goto(base + "/"); href = await pg.evaluate("[...document.querySelectorAll('#primary-nav .nav-dd:first-child a')].find(a=>a.textContent.trim()==='Thane').getAttribute('href')")
        await pg.goto(base + href); await pg.wait_for_timeout(800)
        ok(pg.url.endswith("/thane-real-estate/") and (await pg.inner_text("h1")) == "Thane Real Estate", f"Cities menu opens the Thane page on this site ({pg.url})")
        await pg.goto(base + "/city/pune/"); await pg.wait_for_timeout(1500)
        ok(pg.url.endswith("/pune-real-estate/"), f"old city URL redirects ({pg.url})")
        ok((await pg.inner_text("h1")) == "Pune Real Estate" and int(await pg.inner_text(".khc-stats [data-count=all]")) == 18, "Pune page counts its listings live")
        ok(await pg.locator("#kh-track .kh-fc").count() >= 10, "featured carousel filled")
        await pg.click("#kh-ftabs button[data-loc='Baner']"); await pg.wait_for_timeout(200)
        ok(all("Baner" in t for t in await pg.locator("#kh-track .kh-fc").all_inner_texts()), "carousel locality tab filters")
        await pg.click("#kh-track .kh-fc .kh-heart"); await pg.wait_for_timeout(200)
        ok(await pg.inner_text(".kh-cta .kh-sl-count") == "1" and "/pune-real-estate/" in pg.url, "heart adds to shortlist without opening the card")
        await pg.click(".kh-atab[data-tab=owners]"); ok(await pg.locator(".kh-apane[data-pane=owners]").is_visible() and await pg.locator(".kh-apane[data-pane=buyers]").is_hidden(), "audience tabs switch")
        await pg.click(".kh-stab[data-tab=rent]"); await pg.click("#kh-fb-bhk"); await pg.select_option("#kh-sf [name=bhk]", "2")
        await pg.click("#kh-fb-budget"); await pg.click("#kh-bpre .sy-chip >> nth=1"); await pg.fill("#kh-sf [name=q]", "Wakad"); await pg.click("#kh-sf button[type=submit]"); await pg.wait_for_timeout(1500)
        ok("purpose=rent" in pg.url and "city=Pune" in pg.url and "bhk=2" in pg.url and "min=15000" in pg.url and "q=Wakad" in pg.url, f"city search with filters goes to results {pg.url}")
        await pg.goto(base + "/shortlist/"); await pg.wait_for_timeout(1500)
        ok(await pg.locator("#kh-shortlist .sy-card").count() == 1 and "1 saved property" in await pg.inner_text("#kh-sl-n"), "shortlist page lists the saved property")
        await pg.click("#kh-shortlist .kh-heart"); await pg.wait_for_timeout(300)
        ok(await pg.locator("#kh-shortlist .sy-card").count() == 0 and await pg.locator(".kh-cta .kh-sl-count").is_hidden(), "removing from shortlist updates page and counter")
        await pg.goto(base + "/pune-real-estate/"); await pg.click(".kh-stab[data-tab=val]")
        ok(await pg.locator("#kh-val").is_visible(), "Valuation tab shows the price-opinion form")
        for u in ["/interiors/modular-kitchen/", "/interiors/pooja-room/", "/partner-with-us/", "/cities/"]:
            r = await pg.goto(base + u); ok(r.status == 200 and await pg.locator("h1").count() == 1, f"{u} loads")
        await pg.goto(base + "/interiors/modular-kitchen/"); f = pg.locator("#interiors-modular-kitchen-form")
        await f.locator("[name=name]").fill("Int Test"); await f.locator("[name=phone]").fill("9876511111"); await f.locator("[name=consent]").check(); await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(1500)
        ok(await pg.evaluate("Object.values(window.__store).some(v=>v && v.form==='interiors-modular-kitchen')"), "interiors consultation saves a lead")
        await pg.evaluate("localStorage.clear()")
        await pg.goto(base + "/sale/apartments-for-sale-in-mumbai/?view=map"); await pg.wait_for_timeout(1800)
        n = int((await pg.inner_text("#pr-count")).split()[0])
        ok(await pg.evaluate("document.querySelectorAll('#sy-leaf .sy-pin').length") == n and n > 10, f"Mumbai map view shows {n} pins")
        await pg.goto(base + "/listing/?id=sample-1"); await pg.wait_for_timeout(1500)
        ok("SAMPLE LISTING" in await pg.inner_text("#pr-dmain"), "listing page shows sample badge")
        f = pg.locator("#property-enquiry-form")
        await f.locator("[name=name]").fill("Test Buyer"); await f.locator("[name=phone]").fill("9876512345"); await f.locator("[name=consent]").check()
        await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(1500)
        lead = await pg.evaluate("Object.values(window.__store).find(v=>v && v.form==='property-enquiry') || null")
        ok(bool(lead) and "sample-1" in lead.get("product", ""), "listing enquiry saves a lead to the shared CRM")
        hrefs = await pg.evaluate("[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))")
        ok(not [h for h in hrefs if h.startswith("/") and h.split("/")[1].split("?")[0] in ("loans", "calculators", "insurance", "legal", "account")], "links to loans/insurance pages point to kakaniwealth.com")
        await pg.evaluate("localStorage.clear()"); await pg.goto(base + "/post/"); await pg.wait_for_timeout(600)
        f = pg.locator("#property-post-form")
        await f.locator("[name=name]").fill("Owner"); await f.locator("[name=phone]").fill("9876501234"); await f.locator("[name=p_loc]").fill("Savedi")
        await f.locator("[name=p_area]").fill("1100"); await f.locator("[name=p_price]").fill("6500000"); await f.locator("[name=p_owner]").check(); await f.locator("[name=consent]").check()
        await f.locator("button[type=submit]").click(); await pg.wait_for_timeout(1500)
        ok(await pg.evaluate("Object.values(window.__store).some(v=>v && v.form==='property-post' && v.note.includes('Savedi'))"), "post property saves an owner lead")
        await ctx.close()
        for w in (360, 768, 1280, 1440):
            ctx = await ctx_for(b, width=w); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); bad = []
            for u in ["/", "/search/", "/sale/apartments-for-sale-in-mumbai/", "/listing/?id=sample-3", "/post/", "/interiors/", "/finance/", "/mumbai-real-estate/", "/shortlist/", "/interiors/wardrobe/", "/partner-with-us/"]:
                await pg.goto(base + u); await pg.wait_for_timeout(400)
                if await pg.evaluate("document.documentElement.scrollWidth") > w + 1: bad.append(u)
            if w >= 1280:
                over = await pg.evaluate("(()=>{const h=document.querySelector('.header-inner');const r=h.getBoundingClientRect();return [...h.querySelectorAll('a,button')].filter(e=>e.offsetParent).some(e=>e.getBoundingClientRect().right>r.right+1)})()")
                ok(not over, f"header fits at {w}px")
            ok(not bad, f"no horizontal scroll at {w}px {bad}")
            await ctx.close()
        ok(not errs, f"no JavaScript errors {errs[:3]}")
        await b.close()
    print(f"\n{len(P)} passed, {len(F)} failed"); sys.exit(1 if F else 0)

asyncio.run(main())
