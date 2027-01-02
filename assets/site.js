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
  const kopf = $(".top"), schrank = $(".schrank"), pin = $(".pin"), bahn = $(".bahn"), szenen = $$(".szene"), HOCH = () => kopf.offsetHeight;
  const hex = (c) => Stoff.farbe(c), DUNKEL = "#5E1A2C";

  /* ---- Buehnen aufbauen. Klappt WebGL nicht, bleibt die ruhige Fassung stehen. ---- */
  const B = {};
  const still = () => { ruhig = true; root.classList.remove("bewegt"); bahn.style.transform = ""; $$(".szene h2").forEach((h) => { h.style.transform = ""; }); kopf.style.background = ""; $$("canvas.stoff").forEach((c) => c.remove()); $$(".live").forEach((e) => e.classList.remove("live")); mess(); };
  const buehnen = () => ruhig ? [] : Object.values(B);

  /* ---- Masse: einmal lesen, beim Scrollen nur noch rechnen ---- */
  let X = [], H2 = [], oben = 0, weg = 0, flaechen = [];
  const mess = () => {
    const y = scrollY;
    flaechen = $$("[data-bg]").filter((e) => ruhig || !schrank.contains(e)).map((e) => ({ y: e.getBoundingClientRect().top + y, c: e.dataset.bg }));
    flaechen.push({ y: $(".foot").getBoundingClientRect().top + y, c: DUNKEL });
    if (ruhig) return;
    oben = schrank.offsetTop; weg = schrank.offsetHeight - pin.offsetHeight;
    flaechen.unshift({ y: 0, c: "" }, { y: oben + weg + 1, c: szenen.at(-1).dataset.bg }); X = szenen.map((s) => s.offsetLeft); H2 = szenen.map((s) => $("h2", s));
    B.schrank.opt.bahnen.stange = HOCH(); B.schrank.opt.bahnen.x = X;
    buehnen().forEach((b) => b.mess());
  };
  if (!ruhig) {
    try {
      root.classList.add("bewegt");
      const fl = (k) => new Float32Array(szenen.flatMap((s) => k(s.dataset.bg)));
      B.schrank = new Buehne(pin, { huelle: schrank, rahmen: bahn, aus: still, bahnen: { stange: 72, x: [0, 1e5, 1e5, 1e5, 1e5], farben: fl(hex), stangen: fl((c) => hex(c === DUNKEL ? "#F4B6C6" : DUNKEL)) } });
      B.probe = new Buehne($(".buehne"), { aus: still });
      B.mix = new Buehne($(".mix"), { aus: still });
      B.join = new Buehne($(".join"), { aus: still });
    } catch { still(); }
  }
  mess();

  /* Kopfzeile: uebernimmt die Farbe darunter genau an der Kante, nicht erst danach */
  const marke = $(".brand", kopf), pille = $(".pill", kopf); let stand = "";
  const kopfzeile = (y, cam) => {
    const h = HOCH0; let i = 0; while (i + 1 < flaechen.length && flaechen[i + 1].y <= y) i++;
    const a = flaechen[i], b = flaechen[i + 1], k = b && a.c ? b.y - y : 1e9;
    const imSchrank = a.c === ""; let m = a.c === DUNKEL, p = m;
    if (imSchrank) { const unter = (x) => { let n = 0; while (n + 1 < X.length && X[n + 1] + cam < x) n++; return szenen[n].dataset.bg === DUNKEL; }; m = unter(MX); p = unter(PX); }
    if (k < h / 2) m = p = b.c === DUNKEL;
    const neu = k < h ? `linear-gradient(${a.c || "transparent"} ${k.toFixed(1)}px,${b.c} ${k.toFixed(1)}px)` : a.c || "transparent", s = neu + m + p;
    if (s === stand) return; stand = s;
    kopf.style.background = neu; marke.classList.toggle("dunkel", m); pille.classList.toggle("dunkel", p);
  };
  let HOCH0 = 72, MX = 0, PX = 0;
  const kopfMass = () => { HOCH0 = HOCH(); const a = marke.getBoundingClientRect(), b = pille.getBoundingClientRect(); MX = a.left + a.width / 2; PX = b.left + b.width / 2; };
  kopfMass();

  /* Fahrt an der Stange: jede Szene bekommt einen Moment zum Stehenbleiben */
  const sanft = (f) => f * 0.3 + 0.7 * f * f * f * (f * (f * 6 - 15) + 10);
  const fahrt = (y) => {
    const n = X.length - 1, p = clamp((y - oben) / weg, 0, 1) * n, i = Math.min(n - 1, Math.floor(p));
    return -(X[i] + (X[i + 1] - X[i]) * sanft(p - i));
  };

  if (ruhig) { addEventListener("scroll", () => kopfzeile(scrollY, 0), { passive: true }); }
  else {
    let cam = fahrt(scrollY), zeit = 0, zaeh = 0, sy = scrollY, vy = 0, vq = 0, lang = 0, bilder = 0, breit = innerWidth;
    if (location.hash) $(location.hash)?.scrollIntoView();
    const neu = () => { if (innerWidth === breit && matchMedia("(pointer: coarse)").matches) return; breit = innerWidth; mess(); kopfMass(); cam = fahrt(scrollY); };
    addEventListener("resize", neu);
    document.fonts.ready.then(() => { mess(); kopfMass(); });
    $$("details").forEach((d) => d.addEventListener("toggle", () => setTimeout(mess, 400)));
    szenen[0].addEventListener("focusin", (e) => { if (cam < -40 && e.target.matches(":focus-visible")) scrollTo({ top: 0 }); });

    /* Teile, die erst hereingeschoben werden, wenn man bei ihnen ankommt */
    [[B.probe, ".pruefling", ".buehne"], [B.mix, ".mkleid", ".mix"], [B.mix, ".mset", ".mix"], [B.join, ".jtrag", ".join"]].forEach(([b, s, w], i) => {
      const h = b.teile.find((q) => q.el.matches(s)); h.x = h.tx = (i % 2 ? -1 : 1) * innerWidth; h.el.classList.add("live");
      const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { h.tx = 0; o.disconnect(); } }, { threshold: 0.2 }); o.observe($(w));
    });

    /* Erst der Mantel, dann der Rest der Stange, danach die unteren Buehnen */
    (async () => {
      const [m, ...r] = B.schrank.teile; await m.bereit(); m.om = -1.5; m.go = 2.2; m.wach = 1; m.stoss(220, 500, 0, -700, 0.5);
      for (const h of r) await h.bereit();
      for (const b of [B.probe, B.mix, B.join]) await b.lade();
      buehnen().forEach((b) => { b.geladen = true; }); root.classList.add("geladen");
    })().catch(still);

    const bild = (ms) => {
      if (ruhig) return;
      const t = ms / 1000, roh = t - zeit, dt = clamp(roh || 0.016, 0.001, 0.05); zeit = t;
      const y = scrollY, alt = cam, z = fahrt(y); cam += (z - cam) * (1 - Math.exp(-9 * dt)); if (Math.abs(z - cam) < 0.05) cam = z;
      vq += ((cam - alt) / dt - vq) * (1 - Math.exp(-20 * dt)); vy += ((y - sy) / dt - vy) * (1 - Math.exp(-12 * dt)); sy = y;
      const s = B.schrank; s.cam = cam;
      if (s.sicht && cam !== alt) {
        bahn.style.transform = `translate3d(${cam.toFixed(2)}px,0,0)`;
        H2.forEach((h, i) => { if (h) { const d = clamp(X[i] + cam, innerWidth); h.style.transform = `translate3d(${(d * 0.22).toFixed(2)}px,0,0)`; } });
      }
      kopfzeile(y, cam);
      s.zieh = vq; s.bild(dt, t, vq, 0); B.probe.bild(dt, t, 0, vy); B.mix.bild(dt, t, 0, vy); B.join.bild(dt, t, 0, vy);
      /* Kommt ein Geraet nicht hinterher, wird feiner gerechnet als noetig: dann Aufloesung senken */
      if (root.classList.contains("geladen") && roh < 0.2) { lang += roh > 0.0205 ? 1 : 0; zaeh += roh > 0.05 ? 1 : 0; if (++bilder === 90) { if (zaeh > 60 && B.schrank.dpr === 1 && y < 50) return still(); if (lang > 40) buehnen().forEach((b) => { if (b.dpr > 1) { b.dpr = Math.max(1, b.dpr - 0.5); b.groesse(); } }); bilder = lang = zaeh = 0; } }
      requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
  }
  kopfzeile(scrollY, 0);

  /* ---- Check zum Ausprobieren ---- */
  const probe = $(".probe"), pel = $(".pruefling"), lager = (k) => $(`[data-a="${k}"] svg`);
  const stueck = () => B.probe.teile[0], warte = (ms) => new Promise((r) => setTimeout(r, ruhig ? 0 : ms));
  const DATEN = {
    strick: [[38, 24, 31, 44], "nein", "Lass es. Der Pulli passt zu zwei Teilen in deinem Schrank. Die 70 % Rabatt ändern daran nichts."],
    jacke: [[91, 88, 84, 90], "ja", "Absolut. Die Jeansjacke passt zu 14 deiner Sachen und steht deinen Farben."],
    tee: [[86, 92, 41, 70], "nein", "Lass es. Das Shirt ist okay, aber du hast schon drei davon."],
  };
  const felder = $$("dl div", probe), urteil = $(".urteil"); let lauf = 0, haengt = "strick";
  const haeng = async (k) => {
    if (k === haengt) return; haengt = k;
    if (ruhig) pel.replaceChildren(lager(k).cloneNode(true));
    else await stueck().dreh(lager(k), k === "ja" || k === "nein" ? 1 : 0.84);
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
  const misch = () => {
    nr = (nr + 1) % 9; $(".zahl").textContent = `Outfit ${nr + 1} von 9`;
    if (ruhig) $(".mset").replaceChildren(outfit(nr)); else B.mix.teile.find((h) => h.el.matches(".mset")).dreh(outfit(nr), 1);
  };
  $("#misch").addEventListener("click", misch);
  let ab = [0, 0]; $(".mset").addEventListener("pointerdown", (e) => { ab = [e.clientX, e.clientY]; });
  $(".mset").addEventListener("click", (e) => { if (Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) < 8) misch(); });

  /* Wer sich eintraegt, bekommt den Kopf frei */
  const wl = $("#wl2");
  new MutationObserver((_, m) => { if (!wl.classList.contains("done")) return; m.disconnect(); if (ruhig) $(".jtrag").replaceChildren(lager("frei").cloneNode(true)); else B.join.teile[0].dreh(lager("frei"), 0.95); }).observe(wl, { attributeFilter: ["class"] });
})();
