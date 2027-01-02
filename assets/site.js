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
   Normales Scrollen. Bewegung als Antwort: Knoepfe, Check, Outfits, Etikett zum Ziehen, Buegel zum Anstossen. */
(() => {
  if (!document.body.classList.contains("start")) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches, warte = (ms) => new Promise((r) => setTimeout(r, ruhig ? 0 : ms));

  /* Einmal sanft einblenden, was beim Laden noch unter dem Bildschirm liegt */
  if (!ruhig && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove("wartet"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    $$(".zeig").filter((e) => e.getBoundingClientRect().top > innerHeight).forEach((e) => { e.classList.add("wartet"); io.observe(e); });
  }

  /* Federn: laufen nur, solange sich etwas bewegt. f = { x, v, z(iel), k(raft), d(aempfung) } */
  const wach = new Set(); let uhr = 0;
  const takt = (t) => {
    const dt = Math.min((t - uhr) / 1000 || .016, .032); uhr = t;
    wach.forEach((w) => {
      let still = true;
      w.f.forEach((f) => { for (let i = 0; i < 4; i++) { f.v += ((f.z - f.x) * f.k - f.v * f.d) * dt / 4; f.x += f.v * dt / 4; } if (Math.abs(f.v) > .05 || Math.abs(f.z - f.x) > .02) still = false; });
      if (still) { w.f.forEach((f) => { f.x = f.z; f.v = 0; }); wach.delete(w); }
      w.mal();
    });
    if (wach.size) requestAnimationFrame(takt);
  };
  const wecke = (w) => {
    if (ruhig) { w.f.forEach((f) => { f.x = f.z; f.v = 0; }); w.mal(); return; }
    if (!wach.size) { uhr = performance.now(); requestAnimationFrame(takt); } wach.add(w);
  };

  /* Haengendes Teil: schwingt am Haken, wenn man mit der Maus daran entlangstreift oder es antippt */
  const MAX = 9, haenge = (el, k = 60) => {
    const f = { x: 0, v: 0, z: 0, k, d: 3.2 }, w = { f: [f], mal: () => { el.style.transform = f.x ? `rotate(${f.x.toFixed(3)}deg)` : ""; } };
    el.classList.add("haengt");
    w.stoss = (v) => { const g = MAX * Math.sqrt(k); f.v = Math.max(-g, Math.min(g, f.v + v)); wecke(w); };
    el.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && e.movementX) w.stoss(-Math.max(-14, Math.min(14, e.movementX)) * .9); });
    el.addEventListener("click", (e) => { const r = el.getBoundingClientRect(); w.stoss(e.clientX < r.left + r.width / 2 ? -40 : 40); });
    el.haenger = w; return w;
  };
  haenge($(".hero .an"), 34).stoss(-26);
  haenge($(".jtrag .an"), 34); haenge($(".pruefling svg"));

  /* Die Reihe im Schrank bekommt einmal einen Schubs, wenn sie auftaucht */
  const reihe = $$(".reihe > svg, .mit").map((el) => haenge(el)), etikett = $(".tag");
  const schubs = () => { reihe.forEach((w, i) => setTimeout(() => w.stoss(i % 2 ? 24 : -24), i * 55)); setTimeout(() => { zug.f[0].v += 260; wecke(zug); }, 350); };

  /* Etikett: am Faden ziehen. Senkrechtes Wischen bleibt Scrollen (touch-action: pan-y). */
  const faden = $(".faden", etikett), zettel = $(".zettel", etikett), am = $(".sw", etikett), pulli = reihe[2];
  const zug = { f: [{ x: 0, v: 0, z: 0, k: 90, d: 4 }, { x: 0, v: 0, z: 0, k: 420, d: 13 }], mal: () => {
    const [w, l] = zug.f; am.setAttribute("transform", `rotate(${w.x.toFixed(2)})`);
    zettel.setAttribute("transform", `translate(0 ${l.x.toFixed(2)})`); faden.setAttribute("transform", `scale(1 ${Math.max(.2, 1 + l.x / 84).toFixed(3)})`);
  } };
  let griff = null;
  etikett.addEventListener("pointerdown", (e) => {
    if (griff || e.button) return; const r = etikett.getBoundingClientRect(), m = r.width / 140, x = (e.clientX - r.left) / m - 70, y = (e.clientY - r.top) / m;
    griff = { id: e.pointerId, m, l: Math.hypot(x, y) - zug.f[1].x, w: Math.atan2(-x, y) * 57.3 - zug.f[0].x, r };
    wach.delete(zug); etikett.setPointerCapture(e.pointerId); etikett.classList.add("fest"); e.preventDefault();
  });
  etikett.addEventListener("pointermove", (e) => {
    e.stopPropagation(); if (!griff || e.pointerId !== griff.id) return;
    const x = (e.clientX - griff.r.left) / griff.m - 70, y = (e.clientY - griff.r.top) / griff.m, [w, l] = zug.f, zuviel = Math.hypot(x, y) - griff.l;
    let wi = Math.atan2(-x, y) * 57.3 - griff.w; wi = ((wi + 540) % 360) - 180;
    w.x = wi; w.v = 0; l.x = zuviel > 0 ? 150 * (1 - 1 / (1 + zuviel / 190)) : Math.max(-30, zuviel * .25); l.v = 0; zug.mal();
    pulli.f[0].z = Math.max(-7, Math.min(7, wi / 90 * (2 + Math.max(0, l.x) / 14))); wecke(pulli);
  });
  const los = (e) => { if (!griff || e.pointerId !== griff.id) return; griff = null; etikett.classList.remove("fest"); pulli.f[0].z = 0; wecke(pulli); wecke(zug); };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => etikett.addEventListener(n, los));
  etikett.addEventListener("click", (e) => e.stopPropagation());
  if ("IntersectionObserver" in window && !ruhig) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); schubs(); } }, { threshold: .5 }).observe($(".reihe"));

  /* Knoepfe: Farbe laeuft vom Zeiger aus, auf dem Handy einmal kurz beim Tippen */
  $$(".btn, .pill, .wl button").forEach((b) => {
    const ort = (e) => { const r = b.getBoundingClientRect(); b.style.setProperty("--x", e.clientX - r.left + "px"); b.style.setProperty("--y", e.clientY - r.top + "px"); };
    b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { ort(e); b.classList.add("voller"); } });
    b.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { ort(e); b.classList.remove("voller"); } });
    b.addEventListener("click", (e) => { if (e.pointerType && e.pointerType !== "mouse") { ort(e); b.classList.add("voller"); setTimeout(() => b.classList.remove("voller"), 380); } });
  });

  /* Fragen klappen weich auf und zu */
  $$(".fragen details").forEach((d) => {
    const s = $("summary", d); let lauf = null;
    s.addEventListener("click", (e) => {
      if (ruhig || !d.animate) return; e.preventDefault();
      const von = d.offsetHeight, auf = lauf ? !d.classList.contains("auf") : !d.open; if (lauf) lauf.cancel();
      d.open = true; d.classList.toggle("auf", auf); d.classList.toggle("zu", !auf); const rand = d.offsetHeight - d.clientHeight;
      const bis = auf ? d.offsetHeight : s.offsetHeight + rand; d.style.overflow = "hidden";
      lauf = d.animate({ height: [von + "px", bis + "px"] }, { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" });
      lauf.onfinish = () => { lauf = null; d.open = auf; d.classList.remove("zu"); d.style.overflow = ""; };
    });
  });

  /* Ein Teil wird zum anderen: das neue laeuft von oben nach unten ueber das alte */
  const wechsel = (wirt, svg, dauer, stoss, k) => {
    const alt = wirt.lastElementChild, neu = document.createElement("div"); neu.className = "lage"; neu.append(svg); haenge(svg, k);
    wirt.replaceChildren(alt, neu); if (ruhig) { alt.remove(); return; }
    const o = { duration: dauer, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" };
    alt.animate({ clipPath: ["inset(-10% -30% -10% -30%)", "inset(110% -30% -10% -30%)"] }, o);
    const a = neu.animate({ clipPath: ["inset(-10% -30% 110% -30%)", "inset(-10% -30% -10% -30%)"] }, o);
    a.onfinish = () => { alt.remove(); a.cancel(); };
    if (stoss) setTimeout(() => svg.haenger.stoss(stoss), dauer * .72);
  };

  /* Check zum Ausprobieren */
  const probe = $(".probe"), pel = $(".pruefling"), lager = (k) => $(`[data-a="${k}"] svg`).cloneNode(true);
  const DATEN = {
    strick: [[38, 24, 31, 44], "nein", "Lass es. Der Pulli passt zu zwei Teilen in deinem Schrank. Die 70 % Rabatt ändern daran nichts."],
    jacke: [[91, 88, 84, 90], "ja", "Absolut. Die Jeansjacke passt zu 14 deiner Sachen und steht deinen Farben."],
    tee: [[86, 92, 41, 70], "nein", "Lass es. Das Shirt ist okay, aber du hast schon drei davon."],
  };
  const felder = $$("dl div", probe), urteil = $(".urteil"); let lauf = 0, haengt = "strick";
  const haeng = (k, ...w) => { if (k !== haengt) { haengt = k; wechsel(pel, lager(k), ...w); } };
  const marke = $(".marke"), rutsch = () => {
    const b = $("[aria-pressed=true] span", probe); if (!b) return; const r = b.getBoundingClientRect(), q = marke.parentElement.getBoundingClientRect(), neu = !marke.style.opacity;
    if (neu) marke.style.transition = "none";
    Object.assign(marke.style, { width: r.width + "px", height: r.height + "px", transform: `translate(${r.left - q.left}px,${r.top - q.top}px)`, opacity: 1 });
    if (neu) { void marke.offsetWidth; marke.style.transition = ""; }
  };
  addEventListener("resize", rutsch);
  const zaehl = (el, bis, id) => {
    if (ruhig) { el.textContent = bis; return; } const t0 = performance.now();
    const z = (t) => { if (id !== lauf) return; const p = Math.min(1, Math.max(0, (t - t0) / 650)); el.textContent = Math.round(bis * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(z); }; requestAnimationFrame(z);
  };
  const pruef = async (k) => {
    const id = ++lauf, [werte, a, text] = DATEN[k];
    $$("[data-teil]", probe).forEach((b) => b.setAttribute("aria-pressed", b.dataset.teil === k)); rutsch();
    felder.forEach((f) => { $("dd", f).textContent = "–"; f.style.setProperty("--v", 0); });
    urteil.textContent = "Placarset schaut kurz drauf …"; haeng(k, 380);
    await warte(450); if (id !== lauf) return;
    for (let i = 0; i < 4; i++) { felder[i].style.setProperty("--v", werte[i] / 100); zaehl($("dd", felder[i]), werte[i], id); await warte(130); if (id !== lauf) return; }
    await warte(650); if (id !== lauf) return;
    haeng(a, 720, a === "ja" ? 46 : 34, a === "ja" ? 50 : 210); urteil.textContent = text;
  };
  $$("[data-teil]", probe).forEach((b) => { b.setAttribute("aria-pressed", "false"); b.addEventListener("click", () => pruef(b.dataset.teil)); });

  /* ---- Outfit-Mixer: 3 Oberteile mal 3 Unterteile ---- */
  const O = ["tee", "strick", "hemd"], U = ["jeans", "rock", "weit"], UY = { jeans: 373, rock: 366, weit: 373 }, msvg = $(".mset svg"); let nr = 0;
  /* Oberteil faehrt nach links weg, Unterteil einen Hauch spaeter nach rechts, die neuen kommen von der anderen Seite */
  const schieb = (el, href, y, x, spaet) => {
    el.getAnimations().forEach((a) => a.cancel()); el.parentNode.querySelectorAll(".geht").forEach((g) => g.dataset.zu === el.dataset.zu && g.remove());
    const alt = el.cloneNode(true); alt.classList.add("geht"); el.before(alt); el.setAttribute("href", href); if (y) el.setAttribute("y", y);
    if (ruhig) { alt.remove(); return; }
    alt.animate({ transform: ["none", `translateX(${x}px)`], opacity: [1, 0] }, { duration: 240, delay: spaet, easing: "cubic-bezier(.5,0,.8,.4)", fill: "both" }).onfinish = () => alt.remove();
    el.animate({ transform: [`translateX(${-x}px)`, "none"], opacity: [0, 1] }, { duration: 520, delay: 130 + spaet, easing: "cubic-bezier(.25,1.35,.45,1)", fill: "backwards" });
  };
  $(".o", msvg).dataset.zu = "o"; $(".u", msvg).dataset.zu = "u";
  $("#misch").addEventListener("click", () => {
    nr = (nr + 1) % 9; $(".zahl").textContent = `Outfit ${nr + 1} von 9`; const u = U[(nr + Math.floor(nr / 3)) % 3];
    schieb($(".u:not(.geht)", msvg), "#t-" + u, UY[u], 150, 70); schieb($(".o:not(.geht)", msvg), "#t-" + O[nr % 3], 0, -150, 0);
  });

  /* Wer sich eintraegt, bekommt den Kopf frei */
  const wl = $("#wl2");
  new MutationObserver((_, o) => { if (wl.classList.contains("done")) { o.disconnect(); wechsel($(".jtrag"), lager("frei"), 800, 30, 34); } }).observe(wl, { attributeFilter: ["class"] });
})();
