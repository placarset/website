/* ---------- Stoff ----------
   Zeichnet alles, was an der Stange haengt, als echten Stoff mit WebGL. Ohne Bibliothek.
   Jedes Teil [data-hang] ist ein Netz: Es pendelt und dreht sich am Haken, der Saum kommt
   spaeter an als der Buegel, und eine Membran gibt nach, wenn jemand daran zieht.
   Grundlage ist das SVG im HTML. Ohne WebGL oder bei "weniger Bewegung" bleibt es einfach stehen. */
const Stoff = (() => {
  const SP = 20, ZE = 26, N = (SP + 1) * (ZE + 1), PAD = 0.07, TAU = Math.PI * 2;
  const clamp = (v, a, b = -a) => Math.min(Math.max(a, b), Math.max(Math.min(a, b), v));
  const farbe = (c) => {
    c = c.trim();
    if (c[0] === "#") return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
    return (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map((v) => v / 255);
  };

  /* ---- SVG zu Maske: Rot = Stofffarbe, Gruen = Naht/Umriss, Blau = dritte Farbe ---- */
  const masken = new Map();
  const maske = (svg, rand, hoehe) => {
    const sets = svg.outerHTML, key = sets + rand;
    if (masken.has(key)) return masken.get(key);
    const vb = svg.viewBox.baseVal, b = vb.width * (1 + 2 * PAD), h = vb.height * (1 + 2 * PAD);
    const defs = new Set(), sammel = (s) => { for (const [, id] of s.matchAll(/href="#([\w-]+)"/g)) { const o = document.getElementById(id).outerHTML; if (!defs.has(o)) { defs.add(o); sammel(o); } } };
    sammel(svg.innerHTML);
    const H = Math.min(1500, Math.ceil(Math.max(320, hoehe) * Math.min(devicePixelRatio || 1, 2) * (1 + 2 * PAD))), W = Math.ceil(H * b / h);
    const xml = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb.x - vb.width * PAD} ${vb.y - vb.height * PAD} ${b} ${h}" fill="#f00"><defs>${[...defs].join("")}</defs>${svg.innerHTML}</svg>`
      .replaceAll("var(--f)", "#f00").replaceAll("var(--c)", "#0f0").replaceAll("var(--d)", "#00f").replaceAll("currentColor", "#f00").replaceAll("&nbsp;", " ");
    const bild = new Image();
    bild.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
    const p = bild.decode().then(() => {
      const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), x = c.getContext("2d");
      if (rand) {
        const s = Object.assign(document.createElement("canvas"), { width: W, height: H }), y = s.getContext("2d");
        y.drawImage(bild, 0, 0, W, H); y.globalCompositeOperation = "source-in"; y.fillStyle = "#0f0"; y.fillRect(0, 0, W, H);
        const r = rand * H / h;
        for (let i = 0; i < 28; i++) x.drawImage(s, Math.cos(i / 28 * TAU) * r, Math.sin(i / 28 * TAU) * r);
      }
      x.drawImage(bild, 0, 0, W, H);
      return { c, vb: [vb.width, vb.height] };
    });
    masken.set(key, p);
    return p;
  };

  /* ---- Shader ---- */
  const FALTE = `
    uniform float uT, uPh, uFalte, uSig;
    float falte(float x, float s){ float q = x * uSig;
      return uSig * uFalte * pow(s, 1.25) * (.62 * sin(q * 6.2 + 1.3 * sin(s * 2.1 + uPh) + uPh + uT * .55) + .26 * sin(q * 13. - uPh * 2. + s * 2.2 - uT * .4)); }
    float steigung(float x, float s){ float q = x * uSig;
      return uFalte * pow(s, 1.25) * (3.85 * cos(q * 6.2 + 1.3 * sin(s * 2.1 + uPh) + uPh + uT * .55) + 3.38 * cos(q * 13. - uPh * 2. + s * 2.2 - uT * .4)); }`;
  const VS = `#version 300 es
    in vec3 aP; in vec2 aL; in vec2 aG; uniform vec2 uGr, uHaken, uVersatz; ${FALTE}
    out vec2 vL; out float vG, vC;
    void main(){ float z = aP.z + falte(aL.x, aL.y) * 16. * aG.y, f = 1500. / (1500. - z);
      vec2 p = uHaken + uVersatz + vec2(aP.x, aP.y - falte(aL.x, aL.y) * 5.) * f;
      vL = aL; vG = aG.x; vC = aG.y;
      gl_Position = vec4(p.x / uGr.x * 2. - 1., 1. - p.y / uGr.y * 2., 0., 1.); }`;
  const FS = `#version 300 es
    precision highp float; in vec2 vL; in float vG, vC; out vec4 o; ${FALTE}
    uniform sampler2D uA, uB; uniform vec2 uMA, uMB; uniform vec3 uF, uC, uD; uniform float uWeich, uScan, uOben;
    vec4 lies(sampler2D t, vec2 m, bool r){ vec2 u = vec2(.5 + (r ? -vL.x : vL.x) * .5 * m.x, vL.y * m.y * (1. - uOben) + uOben);
      if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return vec4(0.);
      if (uWeich > 0.) { float lo = max(0., log2(float(textureSize(t, 0).y)) - 5.6); vec4 s = vec4(0.); for (int i = 0; i < 8; i++) { float w = float(i) * .785; s += textureLod(t, u + vec2(cos(w), sin(w) * .6) * .02, lo); } vec2 k = smoothstep(vec2(0.), vec2(.06, .05), min(u, 1. - u)); return s / 8. * k.x * max(k.y, step(u.y, .5)); }
      return texture(t, u); }
    void main(){ bool r = vC < 0.; vec4 m = r ? lies(uB, uMB, true) : lies(uA, uMA, false);
      if (uWeich > 0.) { o = vec4(.14, .02, .07, 1.) * m.a * uWeich; return; }
      if (m.a < .004) discard;
      float d = (-steigung(vL.x, vL.y) * .1 + vG) * (r ? -1. : 1.);
      d = clamp(d, -1., 1.);
      vec3 c = m.r * uF + m.g * uC + m.b * uD;
      float lum = dot(uF, vec3(.3, .6, .1));
      vec3 hell = c + (vec3(1., .86, .88) * m.a - c) * mix(.2, .5, lum), dunkel = c * mix(.5, .74, lum);
      c = d > 0. ? mix(c, hell, d) : mix(c, dunkel, -d);
      float b = exp(-pow((vL.y - uScan) * 16., 2.)), k = exp(-pow((vL.y - uScan) * 70., 2.));
      c = mix(c, vec3(.97, .95, .93) * m.a, b * .28 + k * .6);
      o = vec4(c, m.a); }`;
  const VW = `#version 300 es
    void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
  /* Vorhaenge: Jede neue Farbe wird als Stoffbahn an der Stange hereingezogen */
  const FW = `#version 300 es
    precision highp float; out vec4 o; uniform vec2 uGr; uniform float uPx, uT, uStange, uV, uNurStange; uniform float uX[5]; uniform vec3 uFa[5], uSt[5];
    void main(){ vec2 p = vec2(gl_FragCoord.x, uGr.y * uPx - gl_FragCoord.y) / uPx; vec3 c = uFa[0], st = uSt[0];
      float s = clamp((p.y - uStange) / (uGr.y - uStange), 0., 1.);
      for (int i = 1; i < 5; i++) {
        float fi = float(i), nah = smoothstep(0., 260., uX[i]) * smoothstep(0., 260., uGr.x - uX[i]);
        float e = uX[i] + nah * s * s * (uV * 90. + 16. * sin(s * 3.2 - uT * .9 + fi) + 7. * sin(s * 9. + uT * 1.3));
        float t = p.x - e, a = smoothstep(-.7, .7, t);
        c *= 1. - .2 * exp(min(t, 0.) / 26.) * (1. - a) * s * nah;
        float tief = max(t, 0.), stark = exp(-tief / 300.) * nah * smoothstep(0., .05, s);
        float w = tief / (30. + 46. * s + tief * .09), d = cos(w * 6.283 / 1.35 + .5 * sin(s * 3. + fi)) ;
        vec3 f = d > 0. ? mix(uFa[i], min(uFa[i] * 1.12 + vec3(.09, .05, .06), 1.), d * stark) : mix(uFa[i], uFa[i] * .8, -d * stark);
        c = mix(c, f, a); st = mix(st, uSt[i], smoothstep(-.7, .7, p.x - uX[i])); }
      if (uNurStange > .5) { o = vec4(st, 1.); return; }
      o = vec4(c, 1.); }`;

  const programm = (gl, v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([a, q]) => { const s = gl.createShader(a); gl.shaderSource(s, q); gl.compileShader(s); gl.attachShader(p, s); });
    ["aP", "aL", "aG"].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "Shader");
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace("[0]", "")] = gl.getUniformLocation(p, a); }
    return { p, u };
  };

  /* ---- Ein Teil am Haken ---- */
  const ALT = 48; // Gedaechtnis fuer den Saum: so viele Schritte zurueck
  class Teil {
    constructor(el, buehne, i) {
      Object.assign(this, { weg: true, el, b: buehne, i, ph: i * 1.7 + 0.6, x: 0, tx: 0, vx: 0, w: 0, om: 0, g: 0, go: 0, tg: 0, l: 0, lv: 0, grund: 0, falte: 0, scan: -1, sig: 1, wach: 0, seiten: [null, null], hx: 0, hy: 0, br: 1, ho: 1 });
      this.hw = new Float32Array(ALT); this.hg = new Float32Array(ALT); this.hp = 0;
      this.u = new Float32Array(N * 3); this.v = new Float32Array(N * 3);
      this.pos = new Float32Array(N * 3); this.licht = new Float32Array(N * 2); this.ruhe = new Float32Array(N * 2);
      this.rand = +el.dataset.rand || 0;
      this.schatten = el.dataset.schatten === undefined ? 0.2 : +el.dataset.schatten;
      this.eltern = null;
      el.addEventListener("pointerdown", (e) => this.greif(e));
      el.addEventListener("pointermove", (e) => this.streif(e));
      const los = () => { this.zug = null; el.classList.remove("zu"); };
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => el.addEventListener(n, los));
    }
    mess() {
      const s = this.el.querySelector("svg"), r = s.getBoundingClientRect(), o = this.b.ursprung();
      this.px = r.left + r.width / 2 - o[0]; this.py = r.top - o[1]; this.br = r.width; this.ho = r.height;
      if (this.haelt) { const q = this.eltern; this.ax = clamp((this.px - q.px) / (q.br / 2), 0.9); this.ay = clamp((this.py - q.py) / q.ho, 0, 1); }
      const st = getComputedStyle(s), f = (n, d) => farbe(st.getPropertyValue(n) || d);
      this.fa = s.classList.contains("tl") || s.classList.contains("tag") ? f("--f", st.color) : farbe(st.color);
      this.fc = f("--c", "#F7F2EE"); this.fd = f("--d", "#F7F2EE");
    }
    /* Seite fuellen: 0 = vorn, 1 = hinten. Hinten sieht man erst, wenn sich das Teil dreht. */
    async seite(svg, hoehe) {
      const m = await maske(svg, this.rand, hoehe), t = this.b.textur(m);
      return { t, vb: m.vb, rel: hoehe / (this.el.offsetHeight || 1) };
    }
    async bereit() { if (!this.br || this.da) return; this.seiten[0] = this.passt(await this.seite(this.el.querySelector("svg"), this.ho)); this.da = true; }
    /* Einmal um den Haken drehen, auf der Rueckseite haengt das neue Teil */
    async dreh(svg, rel) {
      const s = this.passt(await this.seite(svg, rel * this.el.offsetHeight));
      if (this.laeuft) { this.naechste = s; return; }
      this.start(s);
    }
    passt(s) { s.bh = Math.min(s.rel * this.el.offsetHeight, Math.min(innerWidth * 0.88, this.b.wirt.clientWidth * 0.92) * s.vb[1] / s.vb[0]); s.bb = s.bh * s.vb[0] / s.vb[1]; return s; }
    start(s) { this.seiten[1] = s; this.laeuft = true; this.tg = Math.PI; this.wach = 1; return s; }
    wende() {
      for (let i = 0; i < ALT; i++) this.hg[i] -= Math.PI;
      this.g -= Math.PI; this.tg = 0; this.sig *= -1; this.laeuft = false;
      const a = this.seiten; a[0] = a[1];
      for (let k = 0; k < 3; k++) for (let j = 0; j <= ZE; j++) for (let i = 0; i < (SP + 1) / 2 | 0; i++) for (const f of [this.u, this.v]) {
        const p = (j * (SP + 1) + i) * 3 + k, q = (j * (SP + 1) + SP - i) * 3 + k, t = f[p]; f[p] = f[q]; f[q] = t;
      }
      if (this.naechste) { const s = this.naechste; this.naechste = null; this.start(s); }
    }
    punkt(e) { const r = this.b.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    nah(x, y) {
      let m = 1e9, k = -1;
      for (let i = 0; i < N; i++) { const dx = this.hx + this.pos[i * 3] - x, dy = this.hy + this.pos[i * 3 + 1] - y, d = dx * dx + dy * dy; if (d < m) { m = d; k = i; } }
      return [k, Math.sqrt(m)];
    }
    greif(e) {
      if (!this.da || e.button) return;
      const [x, y] = this.punkt(e), [k, d] = this.nah(x, y);
      if (d > 60) return;
      this.zug = { k: Math.max(k, (SP + 1) * 3), x, y, x0: x, y0: y }; this.el.classList.add("zu"); this.wach = 1;
      try { this.el.setPointerCapture(e.pointerId); } catch { /* egal */ }
    }
    streif(e) {
      if (!this.da) return;
      const [x, y] = this.punkt(e);
      if (this.zug) { this.zug.x = x; this.zug.y = y; return; }
      if (e.pointerType !== "mouse") return;
      const dx = clamp(e.movementX || 0, 50), dy = clamp(e.movementY || 0, 50), [k, d] = this.nah(x, y);
      if (d > 50) return;
      this.stoss(k, dx * 9, dy * 7, -Math.hypot(dx, dy) * 12, 0.2);
      this.om = clamp(this.om - dx * 0.005, 2.4); this.go = clamp(this.go + dx * 0.012 * (1 - 2 * (this.px > x)), 3);
      this.wach = 1;
    }
    stoss(k, x, y, z, r) {
      const ci = k % (SP + 1), cj = k / (SP + 1) | 0;
      for (let j = 2; j <= ZE; j++) for (let i = 0; i <= SP; i++) {
        const a = (i - ci) / SP, b = (j - cj) / ZE, w = Math.exp(-(a * a + b * b) / (r * r)), p = (j * (SP + 1) + i) * 3;
        this.v[p] += x * w; this.v[p + 1] += y * w; this.v[p + 2] += z * w;
      }
    }
    schritt(dt, t, vq, vy) {
      this.vx += (62 * (this.tx - this.x) - 12.5 * this.vx) * dt; this.x += this.vx * dt;
      const v = this.vx + vq + (this.ev || 0), zug = this.zug;
      let ziel = clamp(v * 0.00021, 0.4) + 0.011 * Math.sin(t * 0.7 + this.ph) * this.falte, k = 24, d = 1.7;
      if (zug) {
        const r0 = Math.atan2(this.ruhe[zug.k * 2], this.ruhe[zug.k * 2 + 1]), r1 = Math.atan2(zug.x - this.hx, Math.max(40, zug.y - this.hy));
        ziel = clamp(r0 - r1, 0.9) * 0.8; k = 90; d = 13;
      }
      this.om += (k * (ziel - this.w) - d * this.om) * dt; this.w += this.om * dt;
      const gz = this.tg + this.grund + clamp(v * 0.00028, 0.75) + 0.07 * Math.sin(t * 0.43 + this.ph * 2) * this.falte + (zug ? clamp((zug.x - zug.x0) * 0.002, 0.5) : 0);
      const [gk, gd] = this.laeuft || Math.abs(gz - this.g) > 1 ? [34, 6.6] : [15, 2.9];
      this.go += (gk * (gz - this.g) - gd * this.go) * dt; this.g += this.go * dt;
      this.lv += (-120 * (this.l - clamp(vy * 0.0001, 0.055)) - 8 * this.lv) * dt; this.l += this.lv * dt;
      this.hp = (this.hp + 1) % ALT; this.hw[this.hp] = this.w; this.hg[this.hp] = this.g;
      if (this.laeuft) { const alt = this.hg[(this.hp + ALT - 26) % ALT]; if (alt > 1.9 && this.g > 1.9) this.wende(); }
      this.falte += (1 - this.falte) * dt * 1.1;
      if (this.wach || zug) this.membran(dt, zug);
    }
    /* Auslenkung als gedaempfte Welle auf dem Netz, oben fest am Buegel */
    membran(dt, zug) {
      const { u, v } = this, Z = (SP + 1) * 3; let e = 0;
      if (zug) {
        const gr = this.ho * 0.34, bx = this.basis[zug.k * 2], by = this.basis[zug.k * 2 + 1];
        let dx = zug.x - this.hx - bx, dy = zug.y - this.hy - by; const l = Math.hypot(dx, dy), f = l > 0 ? gr * Math.tanh(l / gr) / l : 0; dx *= f; dy *= f;
        const ci = zug.k % (SP + 1), cj = zug.k / (SP + 1) | 0;
        for (let j = 2; j <= ZE; j++) for (let i = 0; i <= SP; i++) {
          const a = (i - ci) / SP * this.br / this.ho, b = (j - cj) / ZE, w = Math.exp(-(a * a + b * b) / 0.035) * Math.min(1, j / 8), p = (j * (SP + 1) + i) * 3;
          v[p] += (dx * w - u[p]) * 900 * w * dt; v[p + 1] += (dy * w - u[p + 1]) * 900 * w * dt; v[p + 2] += (l * 0.3 * w - u[p + 2]) * 500 * w * dt;
          if (w > 0.05) { const q = 1 - 24 * w * dt; v[p] *= q; v[p + 1] *= q; v[p + 2] *= q; }
        }
      }
      for (let j = 1; j <= ZE; j++) {
        const s = j / ZE, K = 46 + 900 * (1 - s) ** 5, D = Math.max(0, 1 - (4.2 + 8 * (1 - s)) * dt);
        for (let i = 0; i <= SP; i++) for (let k = 0; k < 3; k++) {
          const p = (j * (SP + 1) + i) * 3 + k, c = u[p];
          const n = (i ? u[p - 3] : c) + (i < SP ? u[p + 3] : c) + u[p - Z] + (j < ZE ? u[p + Z] : c) - 4 * c;
          v[p] = (v[p] + (780 * n - K * c) * dt) * D;
        }
      }
      for (let p = Z; p < N * 3; p++) { u[p] += v[p] * dt; e += Math.abs(v[p]) + Math.abs(u[p]); }
      if (!zug && e < N * 0.15) { this.wach = 0; u.fill(0); v.fill(0); }
    }
    /* Netz aus Verlauf und Membran aufbauen */
    netz(cam) {
      const { pos, licht, ruhe, u, br, ho } = this; this.basis ||= new Float32Array(N * 2);
      if (this.haelt) { const q = this.eltern, i = Math.round((this.ax + 1) / 2 * SP), j = Math.round(this.ay * ZE), p = (j * (SP + 1) + i) * 3; const nx = q.hx + q.pos[p]; this.hx = nx; this.hy = q.hy + q.pos[p + 1]; }
      else { this.hx = this.px + this.x + cam; this.hy = this.py; }
      const s0 = this.seiten[0], s1 = this.laeuft ? this.seiten[1] : s0;
      const bb = Math.max(s0.bb, s1.bb) * (1 + 2 * PAD), hh = Math.max(s0.bh, s1.bh) * (1 + PAD); this.kb = bb; this.kh = hh;
      let cx = 0, cy = 0; const dy = hh / ZE;
      for (let j = 0; j <= ZE; j++) {
        const s = j / ZE, q = (this.hp + ALT - Math.min(ALT - 1, Math.round(26 * s ** 1.3))) % ALT, w = this.hw[q], g = this.hg[q], c = Math.cos(w), n = Math.sin(w), cg = Math.cos(g), sg = Math.sin(g), st = 1 + this.l * s;
        if (j) { cx -= n * dy * st; cy += c * dy * st; }
        for (let i = 0; i <= SP; i++) {
          const r = j * (SP + 1) + i, p = r * 3, nx = i / SP * 2 - 1, X = nx * bb / 2;
          this.basis[r * 2] = cx + X * cg * c; this.basis[r * 2 + 1] = cy + X * cg * n;
          ruhe[r * 2] = X; ruhe[r * 2 + 1] = s * hh;
          pos[p] = this.basis[r * 2] + u[p]; pos[p + 1] = this.basis[r * 2 + 1] + u[p + 1]; pos[p + 2] = -X * sg + u[p + 2];
          licht[r * 2 + 1] = cg;
        }
      }
      for (let j = 0; j <= ZE; j++) for (let i = 0; i <= SP; i++) {
        const r = j * (SP + 1) + i, a = (i ? r - 1 : r) * 3, b = (i < SP ? r + 1 : r) * 3, o = (j ? r - SP - 1 : r) * 3, n = (j < ZE ? r + SP + 1 : r) * 3, cg = licht[r * 2 + 1];
        const zx = (u[b + 2] - u[a + 2]) / (bb * 2 / SP), zy = (u[n + 2] - u[o + 2]) / (hh * 2 / ZE);
        licht[r * 2] = clamp(-zx * 1.5 + zy * 0.9, 0.9) - (1 - Math.abs(cg)) * 0.55 * Math.sign(cg || 1);
      }
    }
  }

  /* ---- Eine Leinwand mit mehreren Teilen ---- */
  class Buehne {
    constructor(wirt, opt = {}) {
      this.wirt = wirt; this.opt = opt;
      const cv = this.cv = document.createElement("canvas"); cv.className = "stoff"; cv.setAttribute("aria-hidden", "true");
      const gl = this.gl = cv.getContext("webgl2", { alpha: !opt.bahnen, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
      if (!gl) throw new Error("kein WebGL");
      this.pr = programm(gl, VS, FS); if (opt.bahnen) this.wand = programm(gl, VW, FW);
      this.ix = gl.createBuffer(); const ix = new Uint16Array(SP * ZE * 6); let k = 0;
      for (let j = 0; j < ZE; j++) for (let i = 0; i < SP; i++) { const a = j * (SP + 1) + i, b = a + 1, c = a + SP + 1, d = c + 1; ix.set([a, c, b, b, c, d], k); k += 6; }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ix); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
      const L = new Float32Array(N * 2); for (let r = 0; r < N; r++) { L[r * 2] = (r % (SP + 1)) / SP * 2 - 1; L[r * 2 + 1] = (r / (SP + 1) | 0) / ZE; }
      this.bl = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bl); gl.bufferData(gl.ARRAY_BUFFER, L, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
      this.bp = gl.createBuffer(); this.bg = gl.createBuffer();
      [[this.bp, 0, 3], [this.bg, 2, 2]].forEach(([b, i, n]) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, N * n * 4, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.aniso = gl.getExtension("EXT_texture_filter_anisotropic"); this.texe = new Map();
      wirt.prepend(cv); this.cam = 0; this.dpr = Math.min(devicePixelRatio || 1, 2); this.sicht = false; this.teile = []; this.rest = 0;
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.tot = true; cv.remove(); this.teile.forEach((h) => h.el.classList.remove("live")); opt.aus?.(); });
      this.teile = [...wirt.querySelectorAll("[data-hang]")].map((el, i) => new Teil(el, this, i));
      this.teile.forEach((h) => { const e = h.el.dataset.haelt; if (e) { h.haelt = true; h.eltern = this.teile.find((q) => q.el.matches(e)); } });
      new IntersectionObserver(([e]) => { this.sicht = e.isIntersecting; }, { rootMargin: "12% 0px" }).observe(opt.huelle || wirt);
    }
    ursprung() { return [(this.opt.rahmen || this.cv).getBoundingClientRect().left, this.cv.getBoundingClientRect().top]; }
    textur({ c }) {
      const gl = this.gl; if (this.texe.has(c)) return this.texe.get(c);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      this.texe.set(c, t); return t;
    }
    mess() {
      const r = this.cv.getBoundingClientRect(); this.W = r.width; this.H = r.height;
      this.teile.forEach((h) => h.mess()); this.teile.forEach((h) => h.seiten.forEach((s) => s && h.passt(s)));
      if (this.geladen) this.teile.forEach((h) => h.bereit());
      this.groesse();
    }
    groesse() { const w = Math.round(this.W * this.dpr), h = Math.round(this.H * this.dpr); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
    async lade() { for (const h of this.teile) { await h.bereit(); await new Promise((r) => setTimeout(r, 0)); } }
    /* dt in s, vq = Fahrt entlang der Stange, vy = Scrolltempo */
    bild(dt, t, vq, vy) {
      if (!this.sicht || this.tot) return;
      this.rest = Math.min(this.rest + dt, 0.05); const n = Math.floor(this.rest * 120); this.rest -= n / 120;
      const gl = this.gl, W = this.W, H = this.H, d = this.dpr;
      gl.viewport(0, 0, this.cv.width, this.cv.height);
      if (this.wand) this.bahnen(t, 0); else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
      const { p, u } = this.pr; gl.useProgram(p); gl.uniform2f(u.uGr, W, H); gl.uniform1f(u.uT, t); gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1);
      for (const h of this.teile) {
        if (!h.da || !h.br) continue;
        const mx = h.haelt ? h.eltern.hx : h.px + h.x + this.cam, weit = h.br * 0.75 + 60;
        if (((mx < -weit || mx > W + weit) && Math.abs(h.x - h.tx) < 1) || (h.haelt && h.eltern.weg)) { h.weg = true; continue; }
        if (h.haelt) { const nx = h.hx; h.ev = h.alt === undefined || h.weg ? 0 : clamp((nx - h.alt) / Math.max(dt, 0.004), 1600) * 0.5; h.alt = nx; }
        if (this.opt.bahnen && !h.haelt) h.grund = clamp((mx - W / 2) / W * 1.15, 0.72) * (h.el.dataset.gier || 1);
        h.weg = false;
        for (let i = 0; i < n; i++) h.schritt(1 / 120, t, h.haelt ? 0 : vq, vy);
        h.netz(this.cam);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bp); gl.bufferData(gl.ARRAY_BUFFER, h.pos, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bg); gl.bufferData(gl.ARRAY_BUFFER, h.licht, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
        const A = h.seiten[0], B = h.laeuft ? h.seiten[1] : A;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t);
        const mass = (s) => [h.kb / (s.bb * (1 + 2 * PAD)), h.kh / (s.bh * (1 + PAD))];
        gl.uniform2fv(u.uMA, mass(A)); gl.uniform2fv(u.uMB, mass(B)); gl.uniform1f(u.uOben, PAD / (1 + 2 * PAD));
        gl.uniform2f(u.uHaken, h.hx, h.hy); gl.uniform1f(u.uPh, h.ph); gl.uniform1f(u.uSig, h.sig); gl.uniform1f(u.uScan, h.scan);
        gl.uniform1f(u.uFalte, h.falte * (0.62 + Math.min(Math.abs(h.om) * 0.35 + Math.abs(h.go) * 0.12 + Math.abs(vy) * 0.00012, 0.7)));
        gl.uniform3fv(u.uF, h.fa); gl.uniform3fv(u.uC, h.fc); gl.uniform3fv(u.uD, h.fd);
        if (h.schatten) { gl.uniform1f(u.uWeich, h.schatten * h.falte); gl.uniform2f(u.uVersatz, h.ho * 0.035, h.ho * 0.03); gl.drawElements(gl.TRIANGLES, SP * ZE * 6, gl.UNSIGNED_SHORT, 0); }
        gl.uniform1f(u.uWeich, 0); gl.uniform2f(u.uVersatz, 0, 0); gl.drawElements(gl.TRIANGLES, SP * ZE * 6, gl.UNSIGNED_SHORT, 0);
        if (!h.live) { h.live = true; h.el.classList.add("live"); }
      }
      if (this.wand) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.round((H - this.opt.bahnen.stange - 12) * d), this.cv.width, Math.round(12 * d)); this.bahnen(t, 1); gl.disable(gl.SCISSOR_TEST); }
    }
    bahnen(t, nur) {
      const gl = this.gl, { p, u } = this.wand, b = this.opt.bahnen; gl.useProgram(p);
      gl.uniform2f(u.uGr, this.W, this.H); gl.uniform1f(u.uPx, this.dpr); gl.uniform1f(u.uT, t); gl.uniform1f(u.uStange, b.stange); gl.uniform1f(u.uV, clamp(-(this.zieh || 0) * 0.0006, 1)); gl.uniform1f(u.uNurStange, nur);
      gl.uniform1fv(u.uX, b.x.map((x) => x + this.cam)); gl.uniform3fv(u.uFa, b.farben); gl.uniform3fv(u.uSt, b.stangen); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  return { Buehne, clamp, farbe };
})();
