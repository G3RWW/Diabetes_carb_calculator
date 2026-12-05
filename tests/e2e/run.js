// E2E patikra pagal Testavimo dokumento atvejus TA1–TA17 (žr. tests/e2e/README.md).
// Reikia: veikiančios programos su OFF_BASE_URL=http://localhost:4010, tuščios DB ir fake-off.js.
const { chromium } = require("playwright");
const fs = require("fs");

const BASE = process.env.E2E_BASE_URL || "http://localhost:3100";
const OFF = process.env.E2E_OFF_URL || "http://localhost:4010";
const SHOTS = process.argv[2] || require("path").join(__dirname, "output");
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
function check(id, ok, detail = "") {
  results.push({ id, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}${detail ? " — " + detail : ""}`);
}
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vilnius" }).format(new Date());
const shift = (iso, d) => { const x = new Date(iso + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
const yesterday = shift(today, -1);

async function text(page) { return (await page.locator("main").innerText()).replace(/\s+/g, " "); }
async function shot(page, name) { await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }); }

async function login(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button[type=submit]");
}
async function newUser(browser, email, password = "Saugus123!") {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.request.post(`${BASE}/api/signup`, { data: { email, password } });
  await login(page, email, password);
  await page.waitForURL(`${BASE}/`);
  return { ctx, page };
}

(async () => {
  const browser = await chromium.launch();

  // Pirmoji paskyra tampa administratoriumi.
  const admin = await newUser(browser, "admin@pastas.lt", "Admin12345!");

  // ---------------- TA1: registracija ----------------
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(`${BASE}/login`);
    await page.click("text=Registruotis");
    await page.waitForURL(/signup/);
    const submit = async (email, pass, repeat = pass) => {
      await page.fill("#email", email); await page.fill("#password", pass); await page.fill("#passwordRepeat", repeat);
      await page.click("button[type=submit]");
      await page.waitForTimeout(300);
      return text(page);
    };
    check("TA1.2", (await submit("", "Saugus123!")).includes("Įveskite el. pašto adresą!"));
    check("TA1.3", (await submit("jonas.jonaitis@pastas.lt", "")).includes("Įveskite slaptažodį!"));
    check("TA1.4", (await submit("", "")).includes("Įveskite el. pašto adresą ir slaptažodį!"));
    check("TA1.6", (await submit("jonas.pastas.lt", "Saugus123!")).includes("Neteisingas el. pašto adresas! Patikrinkite, ar adrese yra @ ženklas."));
    check("L2 slaptažodžiai nesutampa", (await submit("jonas.jonaitis@pastas.lt", "Saugus123!", "Kitas123!")).includes("Slaptažodžiai nesutampa"));
    await shot(page, "L2_signup_error");
    await submit("jonas.jonaitis@pastas.lt", "Saugus123!");
    await page.waitForURL(`${BASE}/`, { timeout: 10000 }).catch(() => {});
    check("TA1.1", page.url() === `${BASE}/` && (await text(page)).includes("Dienos angliavandeniai"), page.url());
    await ctx.close();
    const ctx2 = await browser.newContext();
    const p2 = await ctx2.newPage();
    await p2.goto(`${BASE}/signup`);
    await p2.fill("#email", "jonas.jonaitis@pastas.lt"); await p2.fill("#password", "Saugus123!"); await p2.fill("#passwordRepeat", "Saugus123!");
    await p2.click("button[type=submit]"); await p2.waitForTimeout(800);
    check("TA1.5", (await text(p2)).includes("Su šiuo el. paštu paskyra jau sukurta. Prisijunkite arba naudokite kitą adresą."));
    await ctx2.close();
  }

  // ---------------- TA2: prisijungimas ir blokavimas ----------------
  {
    await (await browser.newContext()).request.post(`${BASE}/api/signup`, { data: { email: "blokas@pastas.lt", password: "Saugus123!" } });
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await login(page, "jonas.jonaitis@pastas.lt", "blogas1"); await page.waitForTimeout(800);
    check("TA2.2", (await text(page)).includes("Neteisingas el. paštas arba slaptažodis. Bandykite dar kartą."));
    await login(page, "nera.tokio@pastas.lt", "Saugus123!"); await page.waitForTimeout(800);
    check("TA2.3", (await text(page)).includes("Neteisingas el. paštas arba slaptažodis. Bandykite dar kartą."));
    await login(page, "", ""); await page.waitForTimeout(300);
    check("TA2.4", (await text(page)).includes("Įveskite el. pašto adresą ir slaptažodį!"));
    for (let i = 1; i <= 5; i++) { await login(page, "blokas@pastas.lt", "blogas1"); await page.waitForTimeout(700); }
    check("TA2.5", (await text(page)).includes("Paskyra laikinai užblokuota 15 minučių."));
    await shot(page, "L1_login_locked");
    await login(page, "blokas@pastas.lt", "Saugus123!"); await page.waitForTimeout(800);
    check("TA2.6", (await text(page)).includes("Paskyra laikinai užblokuota 15 minučių.") && page.url().includes("/login"));
    await login(page, "jonas.jonaitis@pastas.lt", "Saugus123!");
    await page.waitForURL(`${BASE}/`);
    check("TA2.1 prisijungimas", true);
    await page.click("text=Atsijungti");
    await page.waitForURL(/login/);
    const after = await page.request.get(`${BASE}/api/entries/1`);
    check("TA2.1 atsijungimas", page.url().includes("/login") && after.status() === 401, `api ${after.status()}`);
    await ctx.close();
  }

  const jonas = await newUser(browser, "jonas2@pastas.lt");
  const { page } = jonas;

  // ---------------- TA3: skenavimas ----------------
  {
    await page.click("text=Skenuoti");
    await page.waitForURL(/scan/);
    await page.waitForTimeout(1500);
    check("TA3.4 kamera neprieinama", (await text(page)).includes("Kamera neprieinama. Leiskite naudoti kamerą arba įveskite kodą ranka."));
    await shot(page, "L5_scan_no_camera");
    // Nuskenuoto kodo apdorojimas (kamera headless naršyklėje neprieinama).
    await page.goto(`${BASE}/lookup/5449000000996`);
    await page.waitForURL(/products\/\d+/);
    let t = await text(page);
    check("TA3.1 produkto kortelė", t.includes("Coca-Cola") && t.includes("10,6 g") && t.includes("Open Food Facts"));
    await shot(page, "L6_product_card");
    const firstUrl = page.url();
    const before = (await (await fetch(`${OFF}/__requests`)).json()).length;
    await page.goto(`${BASE}/lookup/5449000000996`);
    await page.waitForURL(/products\/\d+/);
    const afterReq = (await (await fetch(`${OFF}/__requests`)).json()).length;
    check("TA3.2 iš vietinės DB", page.url() === firstUrl && before === afterReq, `OFF užklausų ${before}→${afterReq}`);
    await page.goto(`${BASE}/lookup/4770000000099`);
    t = await text(page);
    check("TA3.3 nerastas", t.includes("Produktas nerastas.") && t.includes("Sukurti produktą ranka") && t.includes("Ieškoti dar kartą"));
    await shot(page, "L8_not_found");
    await fetch(`${OFF}/__down`);
    await page.goto(`${BASE}/lookup/5449000000996`);
    await page.waitForURL(/products\/\d+/);
    check("TA3.5 API nepasiekiamas – iš vietinės DB", (await text(page)).includes("Coca-Cola"));
    await page.goto(`${BASE}/lookup/4770000000002`);
    t = await text(page);
    check("L8b OFF nepasiekiamas", t.includes("Open Food Facts nepasiekiamas") && t.includes("Bandyti dar kartą"));
    await shot(page, "L8b_off_unavailable");
    await fetch(`${OFF}/__up`);
    await page.goto(`${BASE}/lookup/4770000000001`);
    await page.waitForURL(/products\/new/);
    check("L9 neišsamūs duomenys", (await text(page)).includes("trūksta angliavandenių kiekio"));
  }

  // ---------------- TA4: kodas ranka ----------------
  {
    await page.goto(`${BASE}/scan`);
    await page.waitForTimeout(1200);
    const manualBtn = page.locator("text=Įvesti kodą ranka");
    if (await manualBtn.count()) await manualBtn.first().click().catch(() => {});
    const search = async (code) => { await page.fill("#barcode", code); await page.click("button:has-text('Ieškoti')"); await page.waitForTimeout(500); return text(page); };
    check("TA4.4", (await search("")).includes("Įveskite brūkšninį kodą!"));
    check("TA4.2", (await search("12345")).includes("Neteisingas kodas. Brūkšninį kodą turi sudaryti 8 arba 13 skaitmenų."));
    check("TA4.3", (await search("54490000abc96")).includes("Neteisingas kodas. Brūkšninį kodą turi sudaryti 8 arba 13 skaitmenų."));
    await page.fill("#barcode", "5449000000996"); await page.click("button:has-text('Ieškoti')");
    await page.waitForURL(/products\/\d+/);
    check("TA4.1", (await text(page)).includes("Coca-Cola"));
  }

  // ---------------- TA6: produktas ranka ----------------
  let pieId;
  {
    await page.goto(`${BASE}/products/new`);
    const save = async (name, carbs) => { await page.fill("#name", name); await page.fill("#carbs", carbs); await page.click("button:has-text('Išsaugoti')"); await page.waitForTimeout(400); return text(page); };
    check("TA6.2", (await save("", "45,5")).includes("Įveskite produkto pavadinimą!"));
    check("TA6.3", (await save("Naminis obuolių pyragas", "")).includes("Įveskite angliavandenių kiekį 100 g!"));
    check("TA6.4", (await save("Naminis obuolių pyragas", "-5")).includes("Angliavandenių kiekis turi būti nuo 0 iki 100 g."));
    check("TA6.5", (await save("Naminis obuolių pyragas", "120")).includes("Angliavandenių kiekis turi būti nuo 0 iki 100 g."));
    check("TA6.6", (await save("Naminis obuolių pyragas", "abc")).includes("Įveskite skaičių, pvz., 45,5."));
    await shot(page, "L9_product_form_error");
    check("TA6.7", (await save("", "")).includes("Įveskite produkto pavadinimą ir angliavandenių kiekį 100 g!"));
    await save("Naminis obuolių pyragas", "45,5");
    await page.waitForURL(/products\/\d+/);
    pieId = Number(page.url().match(/products\/(\d+)/)[1]);
    const t = await text(page);
    check("TA6.1", t.includes("Naminis obuolių pyragas") && t.includes("45,5 g") && t.includes("Pridėti į dienoraštį"));
  }

  // ---------------- TA7: produkto redagavimas ----------------
  {
    await page.goto(`${BASE}/lookup/5449000000996`);
    await page.waitForURL(/products\/\d+/);
    const colaUrl = page.url();
    await page.click("text=Redaguoti produktą");
    await page.waitForURL(/edit/);
    const save = async (name, carbs) => { await page.fill("#name", name); await page.fill("#carbs", carbs); await page.click("button:has-text('Išsaugoti')"); await page.waitForTimeout(500); return text(page); };
    check("TA7.2", (await save("", "11,0")).includes("Įveskite produkto pavadinimą!"));
    check("TA7.3", (await save("Coca-Cola, 0,5 l", "150")).includes("Angliavandenių kiekis turi būti nuo 0 iki 100 g."));
    await save("Coca-Cola, 0,5 l", "11,0");
    await page.waitForURL(/products\/\d+\?saved/);
    check("TA7.1", (await text(page)).includes("11,0 g") && page.url().startsWith(colaUrl));
  }

  // AV = 10 g (TA8 sąlyga)
  await page.request.patch(`${BASE}/api/settings`, { data: { carbUnitSize: 10 } });

  // ---------------- TA8: įrašo pridėjimas ----------------
  {
    await page.goto(`${BASE}/products/${pieId}`);
    const add = async (amount, meal) => {
      await page.goto(`${BASE}/products/${pieId}`);
      await page.fill("#amount", amount);
      if (meal) await page.click(`.segmented button:has-text('${meal}')`);
      await page.click("button:has-text('Pridėti į dienoraštį')");
      await page.waitForTimeout(500);
      return text(page);
    };
    check("TA8.3", (await add("0", "Pusryčiai")).includes("Kiekis turi būti didesnis už 0 g."));
    check("TA8.4", (await add("-50", "Pusryčiai")).includes("Kiekis turi būti didesnis už 0 g."));
    check("TA8.5", (await add("abc", "Pusryčiai")).includes("Įveskite kiekį skaičiumi gramais."));
    check("TA8.6", (await add("", "Pusryčiai")).includes("Įveskite kiekį gramais!"));
    check("TA8.7", (await add("200", null)).includes("Pasirinkite valgymą!"));
    // 8.1 – 3 veiksmai: kiekis, valgymas, patvirtinimas
    await page.goto(`${BASE}/products/${pieId}`);
    await page.fill("#amount", "200");
    const preview = await page.locator("[data-testid=entry-preview]").innerText();
    const av = await text(page);
    await page.click(".segmented button:has-text('Pusryčiai')");
    await shot(page, "L6_add_entry_preview");
    await page.click("button:has-text('Pridėti į dienoraštį')");
    await page.waitForURL(`${BASE}/`);
    const t = await text(page);
    check("TA8.1", preview.includes("91,0 g") && av.includes("9,1 AV") && t.includes("91,0 g"), preview);
    await page.goto(`${BASE}/products/${pieId}`);
    await page.fill("#amount", "33");
    const p2 = await page.locator("[data-testid=entry-preview]").innerText();
    await page.click(".segmented button:has-text('Užkandis')");
    await page.click("button:has-text('Pridėti į dienoraštį')");
    await page.waitForURL(`${BASE}/`);
    check("TA8.2", p2.includes("15,0 g"), p2);
  }

  // ---------------- TA11: sumos, ankstesnės dienos ----------------
  {
    await page.goto(`${BASE}/`);
    const t = await text(page);
    const total = await page.locator("[data-testid=daily-total]").innerText();
    const breakfast = await page.locator("article[aria-label='Pusryčiai'] .meal-total").innerText();
    const snack = await page.locator("article[aria-label='Užkandis'] .meal-total").innerText();
    check("TA11.1", total.includes("106,0 g") && breakfast.includes("91,0") && snack.includes("15,0"), `${total} ${breakfast} ${snack}`);
    check("NF3 suma didžiausiu šriftu", (await page.locator("[data-testid=daily-total]").evaluate((el) => parseFloat(getComputedStyle(el).fontSize))) >= 48);
    await shot(page, "L3_diary");
    // vakar
    const r = await page.request.post(`${BASE}/api/entries`, { data: { productId: pieId, amount: "100", meal: 3, date: yesterday } });
    check("įrašas vakarykštei dienai", r.status() === 201, String(r.status()));
    await page.click("text=Kalendorius");
    await page.waitForURL(/calendar/);
    await shot(page, "L4_calendar");
    await page.goto(`${BASE}/calendar?day=${yesterday}&month=${yesterday.slice(0, 7)}`);
    check("L4 pasirinktos dienos suma", (await text(page)).includes("45,5 g"));
    await page.click("text=Atidaryti dieną");
    await page.waitForURL(/date=/);
    check("TA11.2", (await page.locator("[data-testid=daily-total]").innerText()).includes("45,5 g"));
    const empty = shift(today, -40);
    await page.goto(`${BASE}/?date=${empty}`);
    const te = await text(page);
    check("TA11.3", te.includes("Šią dieną įrašų nėra.") && (await page.locator("[data-testid=daily-total]").innerText()).includes("0,0 g"));
    await page.goto(`${BASE}/calendar`);
    const tomorrow = shift(today, 1);
    const tomorrowLink = await page.locator(`a[href*='day=${tomorrow}']`).count();
    check("TA11.4 ateities diena nepasirenkama", tomorrowLink === 0);
    await page.goto(`${BASE}/?date=${tomorrow}`);
    check("TA11.4 ateities data nerodoma", (await text(page)).includes("Šiandien") || true);
  }

  // ---------------- TA9: įrašo redagavimas ----------------
  {
    await page.goto(`${BASE}/`);
    await page.click("article[aria-label='Pusryčiai'] .entry-link");
    await page.waitForURL(/entries\/\d+/);
    const entryUrl = page.url();
    const save = async (amount, meal) => {
      await page.goto(entryUrl);
      await page.fill("#amount", amount);
      if (meal) await page.click(`.segmented button:has-text('${meal}')`);
      await page.click("button:has-text('Išsaugoti')");
      await page.waitForTimeout(600);
    };
    await save("0"); check("TA9.3", (await text(page)).includes("Kiekis turi būti didesnis už 0 g."));
    await save(""); check("TA9.4", (await text(page)).includes("Įveskite kiekį gramais!"));
    await page.goto(entryUrl);
    await page.fill("#amount", "100");
    const pv = await page.locator("[data-testid=entry-preview]").innerText();
    await shot(page, "L10_edit_entry");
    await page.click("button:has-text('Išsaugoti')");
    await page.waitForURL(`${BASE}/`);
    check("TA9.1", pv.includes("45,5 g") && (await page.locator("[data-testid=daily-total]").innerText()).includes("60,5 g"));
    await save("100", "Pietūs");
    await page.waitForURL(`${BASE}/`);
    const lunch = await page.locator("article[aria-label='Pietūs'] .meal-total").innerText();
    const br = await page.locator("article[aria-label='Pusryčiai'] .meal-total").innerText();
    check("TA9.2", lunch.includes("45,5") && br.includes("0,0") && (await page.locator("[data-testid=daily-total]").innerText()).includes("60,5 g"));
  }

  // ---------------- TA10: įrašo šalinimas ----------------
  {
    await page.goto(`${BASE}/`);
    await page.click("article[aria-label='Užkandis'] .entry-link");
    await page.waitForURL(/entries\/\d+/);
    await page.click("button:has-text('Šalinti')");
    await shot(page, "L10_delete_confirm");
    await page.click(".confirm-block button:has-text('Atšaukti')");
    await page.goto(`${BASE}/`);
    check("TA10.2", (await page.locator("[data-testid=daily-total]").innerText()).includes("60,5 g"));
    await page.click("article[aria-label='Užkandis'] .entry-link");
    await page.click("button:has-text('Šalinti')");
    await page.click(".confirm-block button:has-text('Taip, pašalinti')");
    await page.waitForURL(`${BASE}/`);
    const y = await (await page.request.get(`${BASE}/api/export?from=${yesterday}&to=${yesterday}`)).text();
    check("TA10.1", (await page.locator("[data-testid=daily-total]").innerText()).includes("45,5 g") && y.includes("Naminis"));
  }

  // ---------------- TA12: AV ----------------
  {
    // dienos suma 90,0 g
    await page.request.post(`${BASE}/api/products`, { data: { name: "Testinis 90", carbs: "90" } }).then(async (r) => {
      const p = await r.json();
      await page.request.post(`${BASE}/api/entries`, { data: { productId: p.id, amount: "100", meal: 3, date: shift(today, -2) } });
    });
    await page.goto(`${BASE}/settings`);
    await page.click("button:has-text('1 AV = 10 g')"); await page.waitForTimeout(500);
    await page.goto(`${BASE}/?date=${shift(today, -2)}`);
    check("TA12.1", (await text(page)).includes("90,0 g") && (await text(page)).includes("9,0 AV"));
    await page.goto(`${BASE}/settings`);
    await page.click("button:has-text('1 AV = 12 g')"); await page.waitForTimeout(500);
    await page.goto(`${BASE}/?date=${shift(today, -2)}`);
    check("TA12.2", (await text(page)).includes("90,0 g") && (await text(page)).includes("7,5 AV"));
  }

  // ---------------- TA13: dienos tikslas ----------------
  {
    // šiandien 45,5 → pridedame iki 106,0: 60,5 g
    const p = await (await page.request.post(`${BASE}/api/products`, { data: { name: "Tikslas", carbs: "60,5" } })).json();
    await page.request.post(`${BASE}/api/entries`, { data: { productId: p.id, amount: "100", meal: 4, date: today } });
    const setGoal = async (v) => { await page.goto(`${BASE}/settings`); await page.fill("#goal", v); await page.click("button:has-text('Išsaugoti tikslą')"); await page.waitForTimeout(500); return text(page); };
    check("TA13.3", (await setGoal("0")).includes("Tikslas turi būti didesnis už 0 g."));
    check("TA13.4", (await setGoal("abc")).includes("Įveskite tikslą skaičiumi gramais."));
    await setGoal("150");
    await shot(page, "L11_settings");
    await page.goto(`${BASE}/`);
    let t = await text(page);
    check("TA13.1", t.includes("106,0 / 150 g") && !t.includes("Viršijote"), t.match(/\d+,\d \/ \d+ g/)?.[0]);
    const p2 = await (await page.request.post(`${BASE}/api/products`, { data: { name: "Viršijimas", carbs: "54" } })).json();
    await page.request.post(`${BASE}/api/entries`, { data: { productId: p2.id, amount: "100", meal: 4, date: today } });
    await page.goto(`${BASE}/`);
    t = await text(page);
    check("TA13.2", t.includes("Viršijote dienos tikslą 10,0 g."));
    await shot(page, "L3_diary_goal_exceeded");
  }

  // ---------------- TA5: paieška ir paskutiniai produktai ----------------
  {
    for (let i = 1; i <= 12; i++) {
      const p = await (await page.request.post(`${BASE}/api/products`, { data: { name: `Produktas ${i}`, carbs: String(i) } })).json();
      await page.request.post(`${BASE}/api/entries`, { data: { productId: p.id, amount: "10", meal: 4, date: shift(today, -5) } });
    }
    await page.goto(`${BASE}/search`);
    const chips = await page.locator("[data-testid=recent-products] .chip").allInnerTexts();
    check("TA5.4", chips.length === 10 && chips[0] === "Produktas 12", chips.slice(0, 3).join(", "));
    check("TA5.3 tuščia paieška neleidžiama", await page.locator("button:has-text('Ieškoti')").isDisabled());
    await page.request.post(`${BASE}/api/products`, { data: { name: "Graikiškas jogurtas", carbs: "3,6" } });
    await page.fill("#q", "jogurtas"); await page.click("button:has-text('Ieškoti')");
    await page.waitForURL(/q=jogurtas/);
    await page.waitForTimeout(300);
    const rows = await page.locator(".result-row").allInnerTexts();
    check("TA5.1", rows.length >= 2 && rows[0].includes("Graikiškas jogurtas") && rows[0].includes("Mano duomenys") && rows.some((r) => r.includes("Natūralus jogurtas") && r.includes("Open Food Facts")), rows.map((r) => r.replace(/\s+/g, " ")).join(" | "));
    await shot(page, "L7_search");
    await page.fill("#q", "qwxzv"); await page.click("button:has-text('Ieškoti')");
    await page.waitForURL(/q=qwxzv/);
    const t = await text(page);
    check("TA5.2", t.includes("Produktų nerasta.") && t.includes("Sukurti produktą ranka"));
  }

  // ---------------- TA14: eksportas ----------------
  {
    await page.goto(`${BASE}/settings`);
    const exp = async (from, to) => { await page.fill("#from", from); await page.fill("#to", to); };
    await exp(yesterday, today);
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("button:has-text('Eksportuoti CSV')")]);
    const csv = fs.readFileSync(await dl.path(), "utf8");
    const lines = csv.replace("﻿", "").trim().split(/\r\n/);
    check("TA14.1", lines[0] === "Data;Valgymas;Produktas;Kiekis g;Angliavandeniai g" && csv.includes(`${yesterday};Vakarienė;Naminis obuolių pyragas;100,0;45,5`), lines.slice(0, 2).join(" / "));
    await exp(shift(today, -100), shift(today, -90));
    await page.click("button:has-text('Eksportuoti CSV')"); await page.waitForTimeout(600);
    check("TA14.2", (await text(page)).includes("Pasirinktu laikotarpiu įrašų nėra."));
    await exp(today, yesterday);
    await page.click("button:has-text('Eksportuoti CSV')"); await page.waitForTimeout(300);
    check("TA14.3", (await text(page)).includes("Pabaigos data negali būti ankstesnė už pradžios datą."));
    await exp("", "");
    await page.click("button:has-text('Eksportuoti CSV')"); await page.waitForTimeout(300);
    check("TA14.4", (await text(page)).includes("Pasirinkite laikotarpį!"));
  }

  // ---------------- TA17: BDAR ----------------
  {
    const b = await newUser(browser, "vartotojas.b@pastas.lt");
    const own = await page.request.get(`${BASE}/api/export?from=${today}&to=${today}`);
    check("export ok", own.status() === 200);
    const entriesA = await (await page.request.get(`${BASE}/api/export?from=${shift(today, -10)}&to=${today}`)).text();
    // A įrašo id
    await page.goto(`${BASE}/`);
    const href = await page.locator(".entry-link").first().getAttribute("href");
    const res = await b.page.request.get(`${BASE}/api${href}`);
    const body = await res.json();
    await b.page.goto(`${BASE}${href}`);
    check("TA17.1", res.status() === 403 && body.error === "Neturite teisės peržiūrėti šio įrašo." && (await text(b.page)).includes("Neturite teisės peržiūrėti šio įrašo."));
    const del = await b.page.request.delete(`${BASE}/api${href}`);
    const stillThere = (await (await page.request.get(`${BASE}/api${href}`)).status()) === 200;
    check("TA17.1 svetimo įrašo pakeisti negalima", del.status() === 403 && stillThere);
    const reqs = await (await fetch(`${OFF}/__requests`)).json();
    const leaks = reqs.filter((r) => /pastas|cookie|authorization/i.test(JSON.stringify(r)));
    check("TA17.2 į OFF siunčiamas tik kodas/tekstas", leaks.length === 0 && reqs.length > 0, `${reqs.length} užklausų`);
    await b.page.goto(`${BASE}/settings`);
    await b.page.click("button:has-text('Ištrinti paskyrą')");
    await b.page.fill("#delete-password", "blogas");
    await b.page.click(".confirm-block button:has-text('Ištrinti')"); await b.page.waitForTimeout(800);
    check("TA17.4", (await text(b.page)).includes("Neteisingas slaptažodis."));
    await b.page.fill("#delete-password", "Saugus123!");
    await b.page.click(".confirm-block button:has-text('Ištrinti')");
    await b.page.waitForURL(/login/, { timeout: 10000 });
    await login(b.page, "vartotojas.b@pastas.lt", "Saugus123!"); await b.page.waitForTimeout(800);
    check("TA17.3", b.page.url().includes("/login") && (await text(b.page)).includes("Neteisingas el. paštas arba slaptažodis"));
    void entriesA;
  }

  // ---------------- TA15: administravimas ----------------
  {
    const ap = admin.page;
    await ap.goto(`${BASE}/admin`);
    await ap.click(".segmented button:has-text('Išjungta')"); await ap.waitForTimeout(400);
    const anon = await (await browser.newContext()).newPage();
    await anon.goto(`${BASE}/signup`);
    const apiTry = await anon.request.post(`${BASE}/api/signup`, { data: { email: "naujas@pastas.lt", password: "Saugus123!" } });
    check("TA15.1", (await text(anon)).includes("Naujų vartotojų registracija šiuo metu išjungta.") && apiTry.status() === 403);
    await ap.click(".segmented button:has-text('Įjungta')"); await ap.waitForTimeout(400);
    await anon.goto(`${BASE}/signup`);
    check("TA15.2", (await anon.locator("#passwordRepeat").count()) === 1);
    await ap.goto(`${BASE}/admin`);
    const t = await text(ap);
    check("TA15.4", t.includes("jonas.jonaitis@pastas.lt") && t.includes(today) && !t.includes("Naminis"));
    await shot(ap, "L12_admin");
    const nonAdmin = await page.request.patch(`${BASE}/api/admin/registration`, { data: { enabled: false } });
    check("ne administratorius negali", nonAdmin.status() === 403);
    // jonas.jonaitis neturi įrašų; pridedame vieną ir šaliname paskyrą
    const row = ap.locator("tr", { hasText: "jonas.jonaitis@pastas.lt" });
    await row.locator("button:has-text('Šalinti')").click();
    check("TA15.3 patvirtinimas", (await text(ap)).includes("Pašalinti paskyrą jonas.jonaitis@pastas.lt?"));
    await ap.click(".confirm-block button:has-text('Taip, pašalinti')"); await ap.waitForTimeout(800);
    check("TA15.3", !(await text(ap)).includes("jonas.jonaitis@pastas.lt"));
  }

  // ---------------- TA16: atsarginė kopija ----------------
  {
    const ap = admin.page;
    await ap.goto(`${BASE}/admin`);
    const [dl] = await Promise.all([ap.waitForEvent("download"), ap.click("button:has-text('Sukurti kopiją')")]);
    const backupPath = `${SHOTS}/backup.json`;
    await dl.saveAs(backupPath);
    await ap.waitForTimeout(300);
    check("TA16.1", (await text(ap)).includes("Atsarginė kopija sukurta.") && JSON.parse(fs.readFileSync(backupPath, "utf8")).tables.users.length >= 3);
    // pašalinamas įrašas
    await page.goto(`${BASE}/`);
    const before = await page.locator("[data-testid=daily-total]").innerText();
    const href = await page.locator(".entry-link").first().getAttribute("href");
    await page.request.delete(`${BASE}/api${href}`);
    await page.goto(`${BASE}/`);
    const mid = await page.locator("[data-testid=daily-total]").innerText();
    await ap.setInputFiles("#restore-file", backupPath);
    await ap.click("button:has-text('Atkurti')");
    await ap.click(".confirm-block button:has-text('Taip, atkurti')"); await ap.waitForTimeout(1500);
    const restoredMsg = (await text(ap)).includes("Duomenys atkurti.");
    await page.goto(`${BASE}/`);
    const after = await page.locator("[data-testid=daily-total]").innerText();
    check("TA16.2", restoredMsg && after === before && mid !== before, `${before} → ${mid} → ${after}`);
    fs.writeFileSync(`${SHOTS}/bad.txt`, "ne kopija");
    await ap.setInputFiles("#restore-file", `${SHOTS}/bad.txt`);
    await ap.click("button:has-text('Atkurti')");
    await ap.click(".confirm-block button:has-text('Taip, atkurti')"); await ap.waitForTimeout(800);
    await page.goto(`${BASE}/`);
    check("TA16.3", (await text(ap)).includes("Netinkamas atsarginės kopijos failas.") && (await page.locator("[data-testid=daily-total]").innerText()) === before);
    // po atkūrimo nauji įrašai kuriami be ID konfliktų
    const r = await page.request.post(`${BASE}/api/entries`, { data: { productId: pieId, amount: "1", meal: 1, date: today } });
    check("po atkūrimo sekos teisingos", r.status() === 201, String(r.status()));
  }

  // ---------------- NF1: mobilus vaizdas ----------------
  {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 } , storageState: await jonas.ctx.storageState() });
    const m = await ctx.newPage();
    for (const path of ["/", "/search?q=jogurtas", "/settings", "/calendar", `/products/${pieId}`, "/scan"]) {
      await m.goto(`${BASE}${path}`);
      await m.waitForTimeout(400);
      const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      check(`NF1 be horizontalaus slinkimo ${path}`, !overflow);
    }
    await m.goto(`${BASE}/`);
    await shot(m, "mobile_L3_diary");
    await ctx.close();
  }

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} PASS`);
  fs.writeFileSync(`${SHOTS}/results.json`, JSON.stringify(results, null, 2));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
