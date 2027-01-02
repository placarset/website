// Placarset Warteliste. Keine Cookies, kein Tracking.
// Nach dem Brevo-Setup hier die Formular-URL aus dem Brevo-Einbettungscode eintragen.
const BREVO_ACTION = "https://77c96365.sibforms.com/serve/MUIFALl2K56a2HTQoRyiH4GrY1u8SnK76N87lBvOza73YhtcHSFo17f8DZrIMenr_D4E1SlheY17pwrujcWXVQic1aIXYxgNuimFRWnQxvTjtOL5zu4QqBwXE2aeAvh4fy4Q8ManqKkVhBGK4lMxTMV6Ez10M6JNEKLTvaYCQnH5lwMJv-61mfGMY2yfoZOhes3amjngOVn8uGIotQ==?isAjax=1";

document.querySelectorAll("form.wl").forEach((f) => {
  const msg = f.querySelector(".msg");
  const btn = f.querySelector("button");
  const email = f.querySelector("input[type=email]");
  const ok = f.querySelector("input[type=checkbox]");
  const say = (t, err) => { msg.textContent = t; msg.classList.toggle("err", !!err); };

  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (f.querySelector(".hp").value) return;
    const v = email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { say("Hm, die E-Mail-Adresse sieht nicht ganz richtig aus.", true); email.focus(); return; }
    if (!ok.checked) { say("Setz bitte noch den Haken, damit wir dir schreiben dürfen.", true); ok.focus(); return; }
    if (!BREVO_ACTION) { say("Die Warteliste öffnet in Kürze. Bis dahin findest du uns auf ");
      const a = document.createElement("a"); a.href = "https://www.instagram.com/placarset/"; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Instagram"; msg.append(a, "."); return; }
    btn.disabled = true; say("Einen Moment …");
    try {
      const r = await fetch(BREVO_ACTION, { method: "POST", body: new FormData(f), mode: "cors" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false) throw new Error();
      f.classList.add("done");
      say("Fast geschafft! Check dein Postfach und bestätige deine Anmeldung. Erst dann bist du auf der Liste.");
    } catch {
      say("Das hat leider nicht geklappt. Versuch es gleich nochmal oder schreib an hello@placarset.com.", true);
    } finally { btn.disabled = false; }
  });
});

/* ---------- Startseite ----------
   Eine Stange laeuft durch die ganze Seite. Oben faehrt man beim Scrollen an ihr entlang,
   darunter haengen Check, Outfit-Mixer und Warteliste. Den Stoff zeichnet stoff.js. */
(() => {
  if (!document.body.classList.contains("start")) return;
  const root = document.documentElement, { Buehne, clamp } = Stoff;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  root.classList.add("js");
  let ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const kopf = $(".top"), schrank = $(".schrank"), pin = $(".pin"), kaps = $$(".kap"), stange = $(".stange", pin), DUNKEL = "#5E1A2C";
  const seiteBauen = (h, svg, rel) => h.bauen(svg, rel);
  const sanft = (a, b, x) => { const f = clamp((x - a) / (b - a), 0, 1); return f * f * f * (f * (f * 6 - 15) + 10); };
  const misch3 = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f), rgb = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(",")})`;

  /* ---- Masse: einmal lesen, beim Scrollen nur noch rechnen ---- */
  const B = {}, buehnen = () => ruhig ? [] : Object.values(B);
  let oben = 0, weg = 1, tief = 0, flaechen = [], KH = 72;
  const mess = () => {
    const y = scrollY; KH = kopf.offsetHeight;
    flaechen = $$("[data-bg]").filter((e) => ruhig || !schrank.contains(e)).map((e) => ({ y: e.getBoundingClientRect().top + y, c: e.dataset.bg }));
    flaechen.push({ y: $(".foot").getBoundingClientRect().top + y, c: DUNKEL });
    if (ruhig) return;
    oben = schrank.offsetTop; weg = schrank.offsetHeight - pin.offsetHeight; tief = kaps[0].offsetHeight;
    flaechen.unshift({ y: 0, c: "" }, { y: oben + weg + 1, c: kaps.at(-1).dataset.bg });
    buehnen().forEach((b) => b.mess());
  };
  const still = () => { ruhig = true; root.classList.remove("bewegt"); $$(".kt").forEach((h) => h.removeAttribute("style")); kopf.style.background = stange.style.background = ""; $$("canvas.stoff").forEach((c) => c.remove()); $$(".live").forEach((e) => e.classList.remove("live")); mess(); };
  let haupt, anh, menge = [];
  if (!ruhig) {
    try {
      root.classList.add("bewegt");
      /* Der eine Buegel: Platz fuer den Stoff ist das, was der Text uebrig laesst */
      const platz = () => {
        const W = pin.clientWidth, H = kaps[0].offsetHeight, schmal = W <= 900;
        Object.assign(haupt, { px: schmal ? W / 2 : W * 0.72, py: KH, ho: H, br: W * 0.5, maxb: schmal ? Math.min(W * 0.84, 460) : W * 0.46 });
        haupt.rel = kaps.map((k) => (schmal ? H - $(".kt", k).offsetHeight - 30 : H - 44) / H);
        haupt.seiten.forEach((s, i) => { s.rel = haupt.rel[i]; });
        const s = haupt.seiten[2], r = anh.ho = (s ? s.bh : H * 0.6) * 0.44; anh.br = r * 0.56; anh.maxb = 1e4;
      };
      B.schrank = new Buehne(pin, { aus: still, grund: [...Stoff.farbe(kaps[0].dataset.bg), 1], mess: platz });
      const T = B.schrank.teile; haupt = T.find((h) => h.el.matches(".haupt")); anh = T.find((h) => h.el.matches(".anh")); menge = T.filter((h) => h !== haupt && h !== anh);
      Object.assign(anh, { an: haupt, ax: 0.42, ay: 0.3, skal: 0 });
      B.probe = new Buehne($(".probe"), { aus: still });
      B.mix = new Buehne($(".mix"), { aus: still });
      B.join = new Buehne($(".join"), { aus: still });
    } catch { still(); }
  }
  mess();

  /* Kopfzeile: uebernimmt die Farbe darunter genau an der Kante, nicht erst danach */
  let stand = "";
  const kopfzeile = (y, dunkel) => {
    let i = 0; while (i + 1 < flaechen.length && flaechen[i + 1].y <= y) i++;
    const a = flaechen[i], b = flaechen[i + 1], k = b && a.c ? b.y - y : 1e9;
    const d = k < KH / 2 ? b.c === DUNKEL : a.c ? a.c === DUNKEL : dunkel;
    const neu = k < KH ? `linear-gradient(${a.c} ${k.toFixed(1)}px,${b.c} ${k.toFixed(1)}px)` : a.c || "transparent", s = neu + d;
    if (s === stand) return; stand = s;
    kopf.style.background = neu; kopf.classList.toggle("dunkel", d);
  };

  if (ruhig) { addEventListener("scroll", () => kopfzeile(scrollY), { passive: true }); }
  else {
    const grund = kaps.map((k) => Stoff.farbe(k.dataset.bg)), rohr = kaps.map((k) => Stoff.farbe(k.dataset.bg === DUNKEL ? "#F4B6C6" : DUNKEL)), texte = kaps.map((k) => $(".kt", k)), n = kaps.length - 1;
    const stelle = () => clamp((scrollY - oben) / weg, 0, 1) * n;
    if (location.hash) $(location.hash)?.scrollIntoView();
    let p = stelle(), zeit = 0, zaeh = 0, sy = scrollY, vy = 0, lang = 0, bilder = 0, breit = innerWidth, gemalt = -1;
    addEventListener("resize", () => { if (innerWidth === breit && matchMedia("(pointer: coarse)").matches) return; breit = innerWidth; mess(); gemalt = -1; });
    document.fonts.ready.then(mess);
    $$("details").forEach((d) => d.addEventListener("toggle", () => setTimeout(mess, 400)));
    kaps[0].addEventListener("focusin", (e) => { if (p > 0.3 && e.target.matches(":focus-visible")) scrollTo({ top: 0 }); });
    menge.forEach((h) => { h.x = h.tx = (h.px < innerWidth / 2 ? -1 : 1) * innerWidth; });

    /* Teile drehen sich ins Bild, wenn man bei ihnen ankommt */
    [B.probe, B.mix, B.join].forEach((b) => b.teile.forEach((h, i) => {
      h.g = -2.4; h.hg.fill(-2.4); h.halt = true; h.el.classList.add("live");
      const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { h.halt = false; o.disconnect(); } }, { threshold: 0.15 }); o.observe(h.el);
    }));

    /* Erst der Mantel, dann was sich darunter verbirgt, danach die unteren Buehnen */
    (async () => {
      await haupt.seite(0, $(".kb svg", kaps[0]), haupt.rel[0]); haupt.da = true; root.classList.add("haengt");
      haupt.om = -1.9; haupt.go = 2.6; haupt.wach = 1; haupt.stoss(260, 700, 0, -900, 0.5);
      for (let i = 1; i <= n; i++) await haupt.seite(i, $(".kb svg", kaps[i]), haupt.rel[i]);
      mess(); await anh.seite(0, $(".schild svg")); anh.da = true;
      for (const h of menge) await h.bereit();
      for (const b of [B.probe, B.mix, B.join]) await b.lade();
      for (const k of ["nein", "ja", "jacke", "tee"]) await vorrat(k);
      buehnen().forEach((b) => { b.geladen = true; }); root.classList.add("geladen");
    })().catch(still);

    const bild = (ms) => {
      if (ruhig) return;
      const t = ms / 1000, roh = t - zeit, dt = clamp(roh || 0.016, 0.001, 0.05); zeit = t;
      const y = scrollY, z = stelle(); p += (z - p) * (1 - Math.exp(-13 * dt)); if (Math.abs(z - p) < 0.0004) p = z;
      vy += ((y - sy) / dt - vy) * (1 - Math.exp(-12 * dt)); sy = y;
      const i = Math.min(n - 1, Math.floor(p)), f = p - i, m = sanft(0.42, 0.58, f);
      if (B.schrank.sicht && p !== gemalt) {
        gemalt = p;
        haupt.tg = (i + sanft(0.2, 0.8, f)) * Math.PI;
        B.schrank.grundfarbe = [...misch3(grund[i], grund[i + 1], m), 1]; stange.style.background = rgb(misch3(rohr[i], rohr[i + 1], m));
        /* Am Handy steht der Text unter dem Stoff: er kommt von unten und verschwindet an Ort und Stelle */
        const schmal = breit <= 900;
        texte.forEach((e, j) => {
          const d = p - j, o = 1 - (schmal && d > 0 ? sanft(0.06, 0.36, d) : sanft(0.24, 0.5, Math.abs(d)));
          e.style.opacity = o.toFixed(3); e.style.transform = `translate3d(0,${(schmal && d > 0 ? 0 : -d * tief * 0.34).toFixed(1)}px,0)`; e.style.visibility = o ? "" : "hidden";
        });
        const voll = sanft(0.3, 0.8, p) * (1 - sanft(1.2, 1.7, p));
        menge.forEach((h, j) => { h.tx = (1 - voll) * (h.px < innerWidth / 2 ? -1 : 1) * innerWidth * (0.85 + 0.1 * (j % 3)); h.grund = clamp((h.px - innerWidth / 2) / innerWidth * 1.5, 0.75); });
        anh.soll = sanft(1.72, 1.9, p) * (1 - sanft(2.12, 2.3, p));
      }
      anh.skal += ((anh.soll || 0) - anh.skal) * (1 - Math.exp(-14 * dt));
      kopfzeile(y, kaps[m > 0.5 ? i + 1 : i].dataset.bg === DUNKEL);
      B.schrank.bild(dt, t, vy); B.probe.bild(dt, t, vy); B.mix.bild(dt, t, vy); B.join.bild(dt, t, vy);
      /* Kommt ein Geraet nicht hinterher, Aufloesung senken. Reicht das nicht, ruhige Fassung. */
      if (root.classList.contains("geladen") && roh < 0.2) {
        lang += roh > 0.0205 ? 1 : 0; zaeh += roh > 0.05 ? 1 : 0;
        if (++bilder === 90) { if (zaeh > 60 && B.schrank.dpr === 1 && y < 50) return still(); if (lang > 40) buehnen().forEach((b) => { if (b.dpr > 1) { b.dpr = Math.max(1, b.dpr - 0.5); b.groesse(); } }); bilder = lang = zaeh = 0; }
      }
      requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
  }
  kopfzeile(scrollY, false);

  /* ---- Check zum Ausprobieren ---- */
  const probe = $(".probe"), pel = $(".pruefling"), lager = (k) => $(`[data-a="${k}"] svg`);
  const stueck = () => B.probe.teile[0], REL = (k) => k === "ja" || k === "nein" ? 1 : 0.84, fertigeSeiten = {};
  const vorrat = (k) => fertigeSeiten[k] ||= (k === "strick" ? Promise.resolve(stueck().seiten[0]) : seiteBauen(stueck(), lager(k), REL(k)));
  const warte = (ms) => new Promise((r) => setTimeout(r, ruhig ? 0 : ms));
  const DATEN = {
    strick: [[38, 24, 31, 44], "nein", "Lass es. Der Pulli passt zu zwei Teilen in deinem Schrank. Die 70 % Rabatt ändern daran nichts."],
    jacke: [[91, 88, 84, 90], "ja", "Absolut. Die Jeansjacke passt zu 14 deiner Sachen und steht deinen Farben."],
    tee: [[86, 92, 41, 70], "nein", "Lass es. Das Shirt ist okay, aber du hast schon drei davon."],
  };
  const felder = $$("dl div", probe), urteil = $(".urteil"); let lauf = 0, haengt = "strick";
  const haeng = async (k) => {
    if (k === haengt) return; haengt = k;
    if (ruhig) pel.replaceChildren(lager(k).cloneNode(true));
    else stueck().dreh(await vorrat(k));
  };
  const zaehl = (dd, n, id) => {
    if (ruhig) { dd.textContent = n; return; }
    const t0 = performance.now(), f = (t) => { if (id !== lauf) return; const p = clamp((t - t0) / 800, 0, 1); dd.textContent = Math.round(n * (1 - (1 - p) ** 4)); if (p < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  /* Ein Lichtstreifen faehrt am Stoff hinunter, waehrenddessen kommen die vier Werte */
  const abtasten = (id) => new Promise((r) => {
    if (ruhig) return r();
    const h = stueck(), t0 = performance.now(); let j = 0;
    const f = (t) => {
      const p = (t - t0) / 1700; if (id !== lauf || p >= 1) { h.scan = -1; return r(); }
      h.scan = -0.08 + 1.16 * (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);
      const n = Math.floor(h.scan * 26); if (n > j && n > 2 && n < 26) { j = n; h.stoss(n * 21 + 10, 0, 6, 46, 0.3); h.wach = 1; }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  const sag = (t) => { urteil.textContent = t; urteil.classList.remove("neu"); void urteil.offsetWidth; urteil.classList.add("neu"); };
  const pruef = async (k) => {
    const id = ++lauf, [werte, a, text] = DATEN[k];
    $$("[data-teil]", probe).forEach((b) => b.setAttribute("aria-pressed", b.dataset.teil === k));
    felder.forEach((f) => { $("dd", f).textContent = "–"; f.style.setProperty("--v", 0); });
    sag("Placarset schaut kurz drauf …");
    const gleich = k === haengt; await haeng(k); await warte(gleich ? 250 : 900); if (id !== lauf) return;
    const fertig = abtasten(id);
    for (let i = 0; i < 4; i++) { await warte(i ? 360 : 300); if (id !== lauf) return; felder[i].style.setProperty("--v", werte[i] / 100); zaehl($("dd", felder[i]), werte[i], id); }
    await fertig; await warte(350); if (id !== lauf) return;
    await haeng(a); await warte(450); if (id !== lauf) return;
    sag(text);
  };
  $$("[data-teil]", probe).forEach((b) => { b.setAttribute("aria-pressed", "false"); b.addEventListener("click", () => pruef(b.dataset.teil)); });
  const erst = new IntersectionObserver(([e]) => { if (e.isIntersecting) { erst.disconnect(); setTimeout(() => { if (!lauf) pruef("strick"); }, ruhig ? 0 : 900); } }, { threshold: 0.6 });
  erst.observe($(".buehne"));

  /* ---- Outfit-Mixer: 3 Oberteile mal 3 Unterteile ---- */
  const O = ["tee", "strick", "hemd"], U = ["jeans", "rock", "weit"], UY = { jeans: 373, rock: 366, weit: 373 }, msvg = $(".mset svg"); let nr = 0;
  const outfit = (n) => {
    const o = O[n % 3], u = U[(n + Math.floor(n / 3)) % 3], s = msvg.cloneNode(true), eu = $(".u", s);
    $(".o", s).setAttribute("href", "#t-" + o); eu.setAttribute("href", "#t-" + u); eu.setAttribute("y", UY[u]); return s;
  };
  const mixer = () => B.mix.teile.find((h) => h.el.matches(".mset"));
  const misch = async () => {
    nr = (nr + 1) % 9; const s = outfit(nr); $(".zahl").textContent = `Outfit ${nr + 1} von 9`;
    if (ruhig) $(".mset").replaceChildren(s); else mixer().dreh(await seiteBauen(mixer(), s, 1));
  };
  $("#misch").addEventListener("click", misch);
  let ab = [0, 0]; $(".mset").addEventListener("pointerdown", (e) => { ab = [e.clientX, e.clientY]; });
  $(".mset").addEventListener("click", (e) => { if (Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) < 8) misch(); });

  /* Wer sich eintraegt, bekommt den Kopf frei */
  const wl = $("#wl2");
  new MutationObserver(async (_, m) => { if (!wl.classList.contains("done")) return; m.disconnect(); if (ruhig) $(".jtrag").replaceChildren(lager("frei").cloneNode(true)); else B.join.teile[0].dreh(await seiteBauen(B.join.teile[0], lager("frei"), 0.95)); }).observe(wl, { attributeFilter: ["class"] });
})();
