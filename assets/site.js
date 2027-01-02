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
   Normales Scrollen. Bewegung nur dort, wo jemand etwas antippt, und einmal sanft beim Auftauchen. */
(() => {
  if (!document.body.classList.contains("start")) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches, warte = (ms) => new Promise((r) => setTimeout(r, ruhig ? 0 : ms));

  /* Einmal sanft einblenden, was beim Laden noch unter dem Bildschirm liegt */
  if (!ruhig && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove("wartet"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    $$(".zeig").filter((e) => e.getBoundingClientRect().top > innerHeight).forEach((e) => { e.classList.add("wartet"); io.observe(e); });
  }

  /* Ein Teil gegen ein anderes tauschen */
  const tausch = async (wirt, svg) => {
    const n = (wirt.nr = (wirt.nr || 0) + 1); wirt.classList.add("weg"); await warte(170);
    if (n !== wirt.nr) return; wirt.replaceChildren(svg); void wirt.offsetWidth; wirt.classList.remove("weg");
  };

  /* Check zum Ausprobieren */
  const probe = $(".probe"), pel = $(".pruefling"), lager = (k) => $(`[data-a="${k}"] svg`).cloneNode(true);
  const DATEN = {
    strick: [[38, 24, 31, 44], "nein", "Lass es. Der Pulli passt zu zwei Teilen in deinem Schrank. Die 70 % Rabatt ändern daran nichts."],
    jacke: [[91, 88, 84, 90], "ja", "Absolut. Die Jeansjacke passt zu 14 deiner Sachen und steht deinen Farben."],
    tee: [[86, 92, 41, 70], "nein", "Lass es. Das Shirt ist okay, aber du hast schon drei davon."],
  };
  const felder = $$("dl div", probe), urteil = $(".urteil"); let lauf = 0, haengt = "strick";
  const haeng = (k) => { if (k !== haengt) { haengt = k; tausch(pel, lager(k)); } };
  const pruef = async (k) => {
    const id = ++lauf, [werte, a, text] = DATEN[k];
    $$("[data-teil]", probe).forEach((b) => b.setAttribute("aria-pressed", b.dataset.teil === k));
    felder.forEach((f) => { $("dd", f).textContent = "–"; f.style.setProperty("--v", 0); });
    urteil.textContent = "Placarset schaut kurz drauf …"; haeng(k);
    await warte(450); if (id !== lauf) return;
    for (let i = 0; i < 4; i++) { felder[i].style.setProperty("--v", werte[i] / 100); $("dd", felder[i]).textContent = werte[i]; await warte(110); if (id !== lauf) return; }
    await warte(650); if (id !== lauf) return;
    haeng(a); urteil.textContent = text;
  };
  $$("[data-teil]", probe).forEach((b) => { b.setAttribute("aria-pressed", "false"); b.addEventListener("click", () => pruef(b.dataset.teil)); });

  /* ---- Outfit-Mixer: 3 Oberteile mal 3 Unterteile ---- */
  const O = ["tee", "strick", "hemd"], U = ["jeans", "rock", "weit"], UY = { jeans: 373, rock: 366, weit: 373 }, msvg = $(".mset svg"); let nr = 0;
  const outfit = (n) => {
    const o = O[n % 3], u = U[(n + Math.floor(n / 3)) % 3], s = msvg.cloneNode(true), eu = $(".u", s);
    $(".o", s).setAttribute("href", "#t-" + o); eu.setAttribute("href", "#t-" + u); eu.setAttribute("y", UY[u]); return s;
  };
  $("#misch").addEventListener("click", () => { nr = (nr + 1) % 9; $(".zahl").textContent = `Outfit ${nr + 1} von 9`; tausch($(".mset"), outfit(nr)); });

  /* Wer sich eintraegt, bekommt den Kopf frei */
  const wl = $("#wl2");
  new MutationObserver((_, o) => { if (wl.classList.contains("done")) { o.disconnect(); tausch($(".jtrag"), lager("frei")); } }).observe(wl, { attributeFilter: ["class"] });
})();
