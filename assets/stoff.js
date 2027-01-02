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
  const maske = (svg, hoehe) => {
    const key = svg.outerHTML;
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
    in vec3 aP; in vec2 aL; in vec2 aG; uniform vec2 uGr, uHaken; ${FALTE}
    out vec2 vL; out float vG, vC;
    void main(){ float z = aP.z + falte(aL.x, aL.y) * 22. * aG.y, f = 1500. / (1500. - z);
      vec2 p = uHaken + vec2(aP.x, aP.y - falte(aL.x, aL.y) * 9.) * f;
      vL = aL; vG = aG.x; vC = aG.y;
      gl_Position = vec4(p.x / uGr.x * 2. - 1., 1. - p.y / uGr.y * 2., 0., 1.); }`;
  const FS = `#version 300 es
    precision highp float; in vec2 vL; in float vG, vC; out vec4 o; ${FALTE}
    uniform sampler2D uA, uB; uniform vec2 uMA, uMB; uniform vec3 uFA, uCA, uFB, uCB, uD; uniform float uScan, uOben;
    vec4 lies(sampler2D t, vec2 m, float x){ vec2 u = vec2(.5 + x * .5 * m.x, vL.y * m.y * (1. - uOben) + uOben);
      return u.x < 0. || u.x > 1. || u.y > 1. ? vec4(0.) : texture(t, u); }
    void main(){ bool r = vC < 0.; vec4 m = r ? lies(uB, uMB, -vL.x) : lies(uA, uMA, vL.x);
      if (m.a < .004) discard;
      vec3 F = r ? uFB : uFA, C = r ? uCB : uCA;
      float d = clamp((-steigung(vL.x, vL.y) * .125 + vG) * (r ? -1. : 1.), -1., 1.), lum = dot(F, vec3(.3, .6, .1));
      vec3 c = m.r * F + m.g * C + m.b * uD;
      c = d > 0. ? mix(c, c + (vec3(1., .86, .88) * m.a - c) * mix(.24, .55, lum), d) : mix(c, c * mix(.45, .74, lum), -d);
      float b = exp(-pow((vL.y - uScan) * 16., 2.)), k = exp(-pow((vL.y - uScan) * 70., 2.));
      o = vec4(mix(c, vec3(.97, .95, .93) * m.a, b * .28 + k * .6), m.a); }`;

  const programm = (gl, v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([a, q]) => { const s = gl.createShader(a); gl.shaderSource(s, q); gl.compileShader(s); gl.attachShader(p, s); });
    ["aP", "aL", "aG"].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "Shader");
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace("[0]", "")] = gl.getUniformLocation(p, a); }
    return { p, u };
  };

  /* ---- Ein Teil am Haken ----
     Es hat beliebig viele Seiten. Jede halbe Drehung zeigt die naechste, vor und zurueck. */
  const ALT = 48, SPAET = 34; // so viele Schritte haengt der Saum hinterher
  class Teil {
    constructor(el, buehne, i) {
      Object.assign(this, { weg: true, el, b: buehne, ph: i * 1.7 + 0.6, x: 0, tx: 0, vx: 0, w: 0, om: 0, g: 0, go: 0, tg: 0, l: 0, lv: 0, grund: 0, falte: 0, scan: -1, wach: 0, hx: 0, hy: 0, br: 1, ho: 1, skal: 1, seiten: [], ende: 0 });
      this.hw = new Float32Array(ALT); this.hg = new Float32Array(ALT); this.hp = 0;
      this.u = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.basis = new Float32Array(N * 2);
      this.pos = new Float32Array(N * 3); this.licht = new Float32Array(N * 2); this.ruhe = new Float32Array(N * 2);
      const P = (e) => this.punkt(e), los = () => { this.zug = null; el.classList.remove("zu"); };
      el.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button) return; if (this.greif(P(e))) el.setPointerCapture(e.pointerId); });
      el.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") this.streif(e, P(e)); });
      ["pointerup", "lostpointercapture"].forEach((n) => el.addEventListener(n, los));
      /* Finger: zieht am Stoff, waehrend die Seite ganz normal weiterscrollt */
      el.addEventListener("touchstart", (e) => this.greif(P(e.touches[0])), { passive: true });
      el.addEventListener("touchmove", (e) => { if (this.zug) [this.zug.x, this.zug.y] = P(e.touches[0]); }, { passive: true });
      ["touchend", "touchcancel"].forEach((n) => el.addEventListener(n, los, { passive: true }));
    }
    mess() {
      const s = this.el.querySelector("svg"); if (!s) return;
      const r = s.getBoundingClientRect(), o = this.b.cv.getBoundingClientRect();
      this.px = r.left + r.width / 2 - o.left; this.py = r.top - o.top; this.br = r.width; this.ho = r.height;
    }
    /* Seite k vorbereiten: svg = Form, rel = Hoehe im Verhaeltnis zum Teil */
    async seite(k, svg, rel) { return (this.seiten[k] = await this.bauen(svg, rel)); }
    async bauen(svg, rel = this.ho / (this.el.offsetHeight || this.ho)) {
      const m = await maske(svg, rel * (this.el.offsetHeight || this.ho)), st = getComputedStyle(svg.isConnected ? svg : this.el.querySelector("svg")), f = (n, d) => farbe(st.getPropertyValue(n) || d);
      const eigen = svg.classList.contains("tl") || svg.classList.contains("tag");
      return this.passt({ t: this.b.textur(m), vb: m.vb, rel, fa: eigen ? f("--f", st.color) : farbe(st.color), fc: f("--c", "#F7F2EE") });
    }
    passt(s) { s.bh = Math.min(s.rel * (this.maxb ? this.ho : this.el.offsetHeight || this.ho), (this.maxb || Math.min(innerWidth * 0.88, this.el.parentElement.clientWidth * 0.92)) * s.vb[1] / s.vb[0]); s.bb = s.bh * s.vb[0] / s.vb[1]; return s; }
    async bereit() { if (!this.br || this.da) return; const s = this.el.querySelector("svg"); if (s) await this.seite(0, s); this.da = true; }
    /* Weiterdrehen: auf der Rueckseite haengt das neue Teil */
    dreh(seite) { this.ende++; this.seiten[this.ende] = seite; this.tg = this.ende * Math.PI; }
    punkt(e) { const r = this.b.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    nah(x, y) {
      let m = 1e9, k = -1;
      for (let i = 0; i < N; i++) { const dx = this.hx + this.pos[i * 3] - x, dy = this.hy + this.pos[i * 3 + 1] - y, d = dx * dx + dy * dy; if (d < m) { m = d; k = i; } }
      return [k, Math.sqrt(m)];
    }
    greif([x, y]) {
      if (!this.da) return false;
      const [k, d] = this.nah(x, y); if (d > 70) return false;
      this.zug = { k: Math.max(k, (SP + 1) * 4), x, y, x0: x }; this.el.classList.add("zu"); this.wach = 1; return true;
    }
    streif(e, [x, y]) {
      if (!this.da) return;
      if (this.zug) { this.zug.x = x; this.zug.y = y; return; }
      const dx = clamp(e.movementX || 0, 50), dy = clamp(e.movementY || 0, 50), [k, d] = this.nah(x, y);
      if (d > 50) return;
      this.stoss(k, dx * 13, dy * 10, -Math.hypot(dx, dy) * 18, 0.2);
      this.om = clamp(this.om - dx * 0.006, 2.6); this.go = clamp(this.go + dx * 0.014 * (this.px > x ? -1 : 1), 3.4); this.wach = 1;
    }
    stoss(k, x, y, z, r) {
      const ci = k % (SP + 1), cj = k / (SP + 1) | 0;
      for (let j = 2; j <= ZE; j++) for (let i = 0; i <= SP; i++) {
        const a = (i - ci) / SP, b = (j - cj) / ZE, w = Math.exp(-(a * a + b * b) / (r * r)), p = (j * (SP + 1) + i) * 3;
        this.v[p] += x * w; this.v[p + 1] += y * w; this.v[p + 2] += z * w;
      }
    }
    schritt(dt, t, vy) {
      this.vx += (62 * (this.tx - this.x) - 12.5 * this.vx) * dt; this.x += this.vx * dt;
      const v = this.vx, zug = this.zug;
      let ziel = clamp(v * 0.00021, 0.4) + clamp(vy * 0.00003, 0.1) * Math.sin(this.ph * 5) + 0.014 * Math.sin(t * 0.7 + this.ph) * this.falte, k = 22, d = 1.5;
      if (zug) {
        const r0 = Math.atan2(this.ruhe[zug.k * 2], this.ruhe[zug.k * 2 + 1]), r1 = Math.atan2(zug.x - this.hx, Math.max(40, zug.y - this.hy));
        ziel = clamp(r0 - r1, 1.1) * 0.85; k = 110; d = 13;
      }
      this.om += (k * (ziel - this.w) - d * this.om) * dt; this.w += this.om * dt;
      const gz = this.tg + this.grund + clamp(v * 0.00028, 0.75) + clamp(vy * 0.00016, 0.5) + 0.09 * Math.sin(t * 0.43 + this.ph * 2) * this.falte + (zug ? clamp((zug.x - zug.x0) * 0.004, 0.8) : 0), weit = Math.abs(gz - this.g) > 1 || this.hart;
      this.go += ((weit ? 40 : 17) * (gz - this.g) - (weit ? 7.6 : 3) * this.go) * dt; this.g += this.go * dt;
      this.lv += (-120 * (this.l - clamp(vy * 0.00012, 0.07)) - 8 * this.lv) * dt; this.l += this.lv * dt;
      this.hp = (this.hp + 1) % ALT; this.hw[this.hp] = this.w; this.hg[this.hp] = this.g;
      this.falte += (1 - this.falte) * dt * 1.1;
      if (this.wach || zug) this.membran(dt, zug);
    }
    /* Auslenkung als gedaempfte Welle auf dem Netz, oben fest am Buegel */
    membran(dt, zug) {
      const { u, v } = this, Z = (SP + 1) * 3; let e = 0;
      if (zug) {
        const gr = this.ho * 0.5, bx = this.basis[zug.k * 2], by = this.basis[zug.k * 2 + 1];
        let dx = zug.x - this.hx - bx, dy = zug.y - this.hy - by; const l = Math.hypot(dx, dy), f = l > 0 ? gr * Math.tanh(l / gr) / l : 0; dx *= f; dy *= f;
        const ci = zug.k % (SP + 1), cj = zug.k / (SP + 1) | 0;
        for (let j = 2; j <= ZE; j++) for (let i = 0; i <= SP; i++) {
          const a = (i - ci) / SP * this.br / this.ho, b = (j - cj) / ZE, w = Math.exp(-(a * a + b * b) / 0.05) * Math.min(1, j / 8), p = (j * (SP + 1) + i) * 3;
          v[p] += (dx * w - u[p]) * 900 * w * dt; v[p + 1] += (dy * w - u[p + 1]) * 900 * w * dt; v[p + 2] += (l * 0.45 * w - u[p + 2]) * 500 * w * dt;
          if (w > 0.05) { const q = 1 - 24 * w * dt; v[p] *= q; v[p + 1] *= q; v[p + 2] *= q; }
        }
      }
      for (let j = 1; j <= ZE; j++) {
        const s = j / ZE, K = 36 + 800 * (1 - s) ** 5, D = Math.max(0, 1 - (3.4 + 8 * (1 - s)) * dt);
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
    netz() {
      const { pos, licht, ruhe, u } = this, D = SPAET;
      if (this.an) { const q = this.an, p = (Math.round(this.ay * ZE) * (SP + 1) + Math.round((this.ax + 1) / 2 * SP)) * 3; this.hx = q.hx + q.pos[p]; this.hy = q.hy + q.pos[p + 1]; }
      else { this.hx = this.px + this.x; this.hy = this.py; }
      let bb = 0, hh = 0; for (const s of this.seiten) if (s) { bb = Math.max(bb, s.bb); hh = Math.max(hh, s.bh); }
      bb *= (1 + 2 * PAD); hh *= (1 + PAD); this.kb = bb; this.kh = hh; bb *= this.skal; hh *= this.skal;
      /* welche zwei Seiten sind gerade zu sehen */
      let lo = 1e9; for (let i = 0; i <= D; i++) lo = Math.min(lo, this.hg[(this.hp + ALT - i) % ALT]);
      this.k = Math.round(lo / Math.PI);
      let cx = 0, cy = 0; const dy = hh / ZE;
      for (let j = 0; j <= ZE; j++) {
        const s = j / ZE, q = (this.hp + ALT - Math.round(D * s ** 1.25)) % ALT, w = this.hw[q], g = this.hg[q], c = Math.cos(w), n = Math.sin(w), cg = Math.cos(g), sg = Math.sin(g), st = 1 + this.l * s;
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
      this.wirt = wirt; this.opt = opt; this.grundfarbe = opt.grund || [0, 0, 0, 0];
      const cv = this.cv = document.createElement("canvas"); cv.className = "stoff"; cv.setAttribute("aria-hidden", "true");
      const gl = this.gl = cv.getContext("webgl2", { alpha: !opt.grund, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
      if (!gl) throw new Error("kein WebGL");
      this.pr = programm(gl, VS, FS);
      this.ix = gl.createBuffer(); const ix = new Uint16Array(SP * ZE * 6); let k = 0;
      for (let j = 0; j < ZE; j++) for (let i = 0; i < SP; i++) { const a = j * (SP + 1) + i, b = a + 1, c = a + SP + 1, d = c + 1; ix.set([a, c, b, b, c, d], k); k += 6; }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ix); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
      const L = new Float32Array(N * 2); for (let r = 0; r < N; r++) { L[r * 2] = (r % (SP + 1)) / SP * 2 - 1; L[r * 2 + 1] = (r / (SP + 1) | 0) / ZE; }
      this.bl = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bl); gl.bufferData(gl.ARRAY_BUFFER, L, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
      this.bp = gl.createBuffer(); this.bg = gl.createBuffer();
      [[this.bp, 0, 3], [this.bg, 2, 2]].forEach(([b, i, n]) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, N * n * 4, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.aniso = gl.getExtension("EXT_texture_filter_anisotropic"); this.texe = new Map();
      wirt.prepend(cv); this.dpr = Math.min(devicePixelRatio || 1, 2); this.sicht = false; this.teile = []; this.rest = 0;
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.tot = true; cv.remove(); this.teile.forEach((h) => h.el.classList.remove("live")); opt.aus?.(); });
      this.teile = [...wirt.querySelectorAll("[data-hang]")].map((el, i) => new Teil(el, this, i));
      new IntersectionObserver(([e]) => { this.sicht = e.isIntersecting; }, { rootMargin: "12% 0px" }).observe(wirt);
    }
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
      this.teile.forEach((h) => h.mess()); this.opt.mess?.(this); this.teile.forEach((h) => h.seiten.forEach((s) => s && h.passt(s)));
      if (this.geladen) this.teile.forEach((h) => h.bereit());
      this.groesse();
    }
    groesse() { const w = Math.round(this.W * this.dpr), h = Math.round(this.H * this.dpr); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
    async lade() { for (const h of this.teile) { await h.bereit(); await new Promise((r) => setTimeout(r, 0)); } }
    bild(dt, t, vy) {
      if (!this.sicht || this.tot) return;
      this.rest = Math.min(this.rest + dt, 0.05); const n = Math.floor(this.rest * 120); this.rest -= n / 120;
      const gl = this.gl, W = this.W, { p, u } = this.pr;
      gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clearColor(...this.grundfarbe); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(p); gl.uniform2f(u.uGr, W, this.H); gl.uniform1f(u.uT, t); gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1); gl.uniform3f(u.uD, 0.969, 0.949, 0.933); gl.uniform1f(u.uOben, PAD / (1 + 2 * PAD));
      for (const h of this.teile) {
        if (!h.da || !h.br || h.halt) continue;
        if (h.skal < 0.02 || (!h.an && Math.abs(h.px + h.x - W / 2) > W / 2 + h.br && Math.abs(h.x - h.tx) < 1)) { h.weg = true; continue; }
        h.weg = false;
        for (let i = 0; i < n; i++) h.schritt(1 / 120, t, vy);
        h.netz();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bp); gl.bufferData(gl.ARRAY_BUFFER, h.pos, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bg); gl.bufferData(gl.ARRAY_BUFFER, h.licht, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
        const S = (k) => h.seiten[k] || h.seiten[clamp(k, 0, h.seiten.length - 1)], a = S(h.k), b = S(h.k + 1), gerade = h.k % 2 === 0, A = gerade ? a : b, B = gerade ? b : a;
        if (!A || !B) continue;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t);
        const mass = (s) => [h.kb / (s.bb * (1 + 2 * PAD)), h.kh / (s.bh * (1 + PAD))];
        gl.uniform2fv(u.uMA, mass(A)); gl.uniform2fv(u.uMB, mass(B)); gl.uniform3fv(u.uFA, A.fa); gl.uniform3fv(u.uCA, A.fc); gl.uniform3fv(u.uFB, B.fa); gl.uniform3fv(u.uCB, B.fc);
        gl.uniform2f(u.uHaken, h.hx, h.hy); gl.uniform1f(u.uPh, h.ph); gl.uniform1f(u.uSig, 1); gl.uniform1f(u.uScan, h.scan);
        gl.uniform1f(u.uFalte, h.falte * (0.7 + Math.min(Math.abs(h.om) * 0.4 + Math.abs(h.go) * 0.14 + Math.abs(vy) * 0.00022, 0.9)));
        gl.drawElements(gl.TRIANGLES, SP * ZE * 6, gl.UNSIGNED_SHORT, 0);
        if (!h.live) { h.live = true; h.el.classList.add("live"); }
      }
    }
  }
  return { Buehne, clamp, farbe };
})();
