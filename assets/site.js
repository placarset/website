// Placarset Warteliste. Keine Cookies, kein Tracking.
// Formular-URL aus Brevo (Formular „Warteliste placarset.com“, Double-Opt-in). isAjax=1: Brevo antwortet mit JSON.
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

/* ---------- Kleiderstange ----------
   Jedes [data-hang] haengt als Pendel an der Stange. Ansagen (.cloth) biegen sich
   zusaetzlich wie Stoff: Der Saum kommt spaeter an als der Buegel. */
(() => {
  const root = document.documentElement;
  if (!document.body.classList.contains("start")) return;
  root.classList.add("js");
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!ruhig) { root.classList.add("bewegt"); document.querySelector(".pin").removeAttribute("tabindex"); }
  const clamp = (v, a) => Math.max(-a, Math.min(a, v));
  const $ = (s, r = document) => r.querySelector(s);

  const parse = (d) => d.split("M").slice(1).map((s) => {
    const p = s.replace("Z", "").trim().split(" ").map((q) => q.split(",").map(Number)), out = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 55) || 1;
      for (let k = 0; k < n; k++) out.push(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n);
    });
    return out;
  });

  class Hang {
    constructor(el, i) {
      Object.assign(this, { el, seite: i % 2 ? 1 : -1, x: 0, tx: 0, vx: 0, w: 0, om: 0, b: 0, bv: 0, l: 0, lv: 0, ph: i * 1.7, an: false });
      this.lies();
      el.addEventListener("pointermove", (e) => {
        if (ruhig) return;
        this.om = clamp(this.om - clamp(e.movementX || 0, 40) * 0.012, 2.6);
      });
    }
    lies() {
      this.sw = $(".sw", this.el); this.c = $(".cloth", this.el); this.pts = null;
      if (this.c) { this.pts = parse(this.c.getAttribute("d")); this.H = Math.max(...this.pts.flat().filter((_, i) => i % 2)); }
    }
    schritt(dt, t, vx, vy) {
      const ax = 70 * (this.tx - this.x) - 13 * this.vx;
      this.vx += ax * dt; this.x += this.vx * dt;
      const ziel = clamp((this.vx + vx) * 0.00024 + vy * 0.00005 * this.seite, 0.34);
      this.om += (-26 * (this.w - ziel) - 1.9 * this.om) * dt;
      this.w += this.om * dt;
      this.bv += (-85 * (this.b - clamp(this.om, 3)) - 5 * this.bv) * dt;
      this.b += this.bv * dt;
      this.lv += (-120 * (this.l - clamp(vy * 0.02, 42)) - 9 * this.lv) * dt;
      this.l += this.lv * dt;
    }
    mal(t) {
      this.el.style.transform = Math.abs(this.x) > 0.2 ? `translate3d(${this.x.toFixed(1)}px,0,0)` : "";
      this.sw.setAttribute("transform", `rotate(${(this.w * 57.3).toFixed(2)})`);
      if (!this.pts) return;
      const A = 5 + Math.min(Math.abs(this.b) * 16, 34), B = this.b * 92, L = this.l, H = this.H, T = t + this.ph;
      let d = "";
      for (const c of this.pts) {
        for (let i = 0; i < c.length; i += 2) {
          const x = c[i], y = c[i + 1], s = Math.max(0, (y - 90) / (H - 90)), q = s * s;
          d += (i ? " " : "M") + (x + B * q + A * s * Math.sin(y * 0.0075 - T * 2.1)).toFixed(1) + "," + (y + L * q + A * 0.9 * s * Math.sin(x * 0.011 + T * 1.6)).toFixed(1);
        }
        d += "Z";
      }
      this.c.setAttribute("d", d);
    }
  }

  const alle = [...document.querySelectorAll("[data-hang]")].map((el, i) => new Hang(el, i));
  const von = new Map(alle.map((h) => [h.el, h]));

  /* Kopfzeile nimmt die Farbe des Abschnitts an, der darunter liegt */
  const kopf = $(".top"), teile = [...document.querySelectorAll("[data-bg]")];
  let farbe = "";
  const kopfFarbe = () => {
    const s = teile.findLast((e) => { const r = e.getBoundingClientRect(); return r.top <= 73 && r.bottom > 40 && r.left <= innerWidth / 2; }) || teile[0];
    if (s.dataset.bg === farbe) return;
    farbe = s.dataset.bg; kopf.style.backgroundColor = farbe; kopf.classList.toggle("dunkel", farbe === "#5E1A2C");
  };
  addEventListener("scroll", kopfFarbe, { passive: true }); kopfFarbe();

  if (!ruhig) {
    /* Beim ersten Auftauchen werden die grossen Ansagen an der Stange hereingeschoben */
    const rein = [".hmantel", ".mkleid", ".mset", ".jtrag"].map((s) => von.get($(s)));
    rein.forEach((h) => { h.x = h.tx = innerWidth; });
    /* beobachtet wird der Behaelter, weil das Teil selbst gerade ausserhalb haengen kann */
    const huelle = new Map();
    alle.forEach((h) => { const p = h.el.closest(".bahn") ? h.el : h.el.parentElement; huelle.set(p, [...(huelle.get(p) || []), h]); });
    const sicht = new IntersectionObserver((es) => es.forEach((e) => {
      (huelle.get(e.target) || []).forEach((h) => { h.an = e.isIntersecting; });
    }), { rootMargin: "80px 100% 80px 100%" });
    huelle.forEach((_, p) => sicht.observe(p));
    const start = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      rein.forEach((h) => { if (e.target.contains(h.el)) h.tx = 0; });
      start.unobserve(e.target);
    }), { threshold: 0.25 });
    [".hero", ".mix", ".join"].forEach((s) => start.observe($(s)));

    /* Schrank: senkrecht scrollen, waagerecht an der Stange entlang */
    const sch = $(".schrank"), bahn = $(".bahn");
    let weg = 0, bx = 0, zeit = 0, rest = 0, sy = scrollY, vy = 0;
    const mass = () => { weg = bahn.scrollWidth - document.documentElement.clientWidth; };
    addEventListener("resize", mass); mass(); document.fonts?.ready.then(mass);
    const ziel = () => { const r = sch.getBoundingClientRect(); return -weg * Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))); };
    bx = ziel();
    const bild = (ms) => {
      const t = ms / 1000, dt = Math.min(t - zeit || 0.016, 0.05); zeit = t;
      const alt = bx, z = ziel(); bx += (z - bx) * (1 - Math.exp(-11 * dt));
      if (Math.abs(z - bx) < 0.1) bx = z;
      if (bx !== alt) { bahn.style.transform = `translate3d(${bx.toFixed(1)}px,0,0)`; kopfFarbe(); }
      const vbx = (bx - alt) / dt, y = scrollY;
      vy += ((y - sy) / dt - vy) * 0.25; sy = y;
      rest += dt; const n = Math.floor(rest * 120); rest -= n / 120;
      for (const h of alle) {
        if (!h.an) continue;
        const inBahn = bahn.contains(h.el);
        for (let i = 0; i < n; i++) h.schritt(1 / 120, t, inBahn ? vbx : 0, inBahn ? 0 : vy);
        h.mal(t);
      }
      requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
  }

  /* Check zum Ausprobieren */
  const probe = $(".probe"), stueck = von.get($(".pruefling")), lager = (k) => $(`[data-a="${k}"]`).innerHTML;
  const warte = (ms) => new Promise((r) => setTimeout(r, ruhig ? 0 : ms));
  const DATEN = {
    strick: [[38, 24, 31, 44], "nein", "Lass es. Der Pulli passt zu zwei Teilen in deinem Schrank. Die 70 % Rabatt ändern daran nichts."],
    jacke: [[91, 88, 84, 90], "ja", "Absolut. Die Jeansjacke passt zu 14 deiner Sachen und steht deinen Farben."],
    tee: [[86, 92, 41, 70], "nein", "Lass es. Das Shirt ist okay, aber du hast schon drei davon."],
  };
  const felder = [...probe.querySelectorAll("dl div")], urteil = $(".urteil");
  let lauf = 0;
  const haeng = async (k, id) => {
    const b = $(".buehne").offsetWidth;
    if (!ruhig) { stueck.tx = -b; await warte(330); if (id !== lauf) return false; }
    stueck.el.innerHTML = lager(k); stueck.lies();
    if (!ruhig) { stueck.x = b; stueck.vx = 0; stueck.tx = 0; }
    return true;
  };
  const zaehl = (dd, n, id) => {
    if (ruhig) { dd.textContent = n; return; }
    const t0 = performance.now();
    const f = (t) => { if (id !== lauf) return; const p = Math.min(1, Math.max(0, (t - t0) / 900)); dd.textContent = Math.round(n * (1 - (1 - p) ** 4)); if (p < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  const pruef = async (k) => {
    const id = ++lauf, [werte, a, text] = DATEN[k];
    probe.querySelectorAll("[data-teil]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.teil === k));
    probe.classList.remove("laeuft");
    felder.forEach((f) => { f.querySelector("dd").textContent = "–"; f.style.setProperty("--v", 0); });
    urteil.textContent = "Placarset schaut kurz drauf …";
    if (!await haeng(k, id)) return;
    await warte(650); if (id !== lauf) return;
    probe.classList.add("laeuft");
    for (let i = 0; i < 4; i++) {
      await warte(330); if (id !== lauf) return;
      felder[i].style.setProperty("--v", werte[i] / 100); zaehl(felder[i].querySelector("dd"), werte[i], id);
    }
    await warte(700); if (id !== lauf) return;
    probe.classList.remove("laeuft");
    if (!await haeng(a, id)) return;
    await warte(250); if (id !== lauf) return;
    urteil.textContent = text;
  };
  probe.querySelectorAll("[data-teil]").forEach((b) => { b.setAttribute("aria-pressed", "false"); b.addEventListener("click", () => pruef(b.dataset.teil)); });
  const erst = new IntersectionObserver(([e]) => { if (e.isIntersecting) { erst.disconnect(); if (!lauf) pruef("strick"); } }, { threshold: 0.6 });
  erst.observe($(".buehne"));

  /* Outfit-Mixer: 3 Oberteile mal 3 Unterteile */
  const O = ["tee", "strick", "hemd"], U = ["jeans", "rock", "weit"], UY = { jeans: 373, rock: 366, weit: 373 };
  const mset = von.get($(".mset")); let nr = 0;
  const misch = () => {
    nr = (nr + 1) % 9;
    const o = O[nr % 3], u = U[(nr + Math.floor(nr / 3)) % 3], eo = $(".o", mset.el), eu = $(".u", mset.el);
    eo.setAttribute("href", "#t-" + o); eu.setAttribute("href", "#t-" + u); eu.setAttribute("y", UY[u]);
    mset.om = (nr % 2 ? 1 : -1) * 2.4;
    $(".zahl").textContent = `Outfit ${nr + 1} von 9`;
  };
  $("#misch").addEventListener("click", misch); mset.el.addEventListener("click", misch);
})();
