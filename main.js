(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const root = document.documentElement, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("js");
  const safe = (f, n) => { try { f(); } catch (e) { console.warn("[" + n + "]", e); } };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = x => x * x * (3 - 2 * x);

  safe(function menu() {
    const top = $("#top"), b = $("#menu"), set = o => { top.classList.toggle("open", o); b.setAttribute("aria-expanded", o); b.textContent = o ? "Cerrar" : "Menú"; };
    b.addEventListener("click", () => set(!top.classList.contains("open")));
    $$("#nav a").forEach(a => a.addEventListener("click", () => set(false)));
    addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
    const j = $("#journey"), f = () => top.classList.toggle("solid", j.getBoundingClientRect().bottom < 80 || root.classList.contains("nogl"));
    addEventListener("scroll", f, { passive: true }); f();
  }, "menu");

  safe(function stairs() {
    const pista = $(".pista"), s = $(".stairs"), li = $$("li", s), cur = li.map(() => -1);
    const fija = matchMedia("(min-width:1000px) and (min-height:600px)"), pila = matchMedia("(max-width:760px)");
    let last = 0, id = 0;
    /* cada peldaño empieza cuando el anterior ya terminó de subir */
    function meta(i) {
      const vh = innerHeight, r = s.getBoundingClientRect();
      if (pila.matches) return clamp((vh * .97 - (r.top + li[i].offsetTop - li[0].offsetTop)) / (vh * .26), 0, 1);
      const x = fija.matches ? .5 - pista.getBoundingClientRect().top / vh : (vh * .85 - r.top) / vh * 2.6;
      return clamp((x - i * .42) / .4, 0, 1);
    }
    function frame(now) {
      const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; let sigue = false;
      li.forEach((l, i) => {
        const m = meta(i), v = cur[i] < 0 || reduced ? m : cur[i] + (m - cur[i]) * (1 - Math.exp(-dt * 9)), n = Math.abs(m - v) < .001 ? m : v;
        if (n !== m) sigue = true;
        if (n !== cur[i]) { cur[i] = n; l.style.setProperty("--p", smooth(n).toFixed(4)); }
      });
      id = sigue ? requestAnimationFrame(frame) : 0; if (!id) last = 0;
    }
    const go = () => { if (!id) id = requestAnimationFrame(frame); };
    addEventListener("scroll", go, { passive: true }); addEventListener("resize", go); addEventListener("load", go); go();
  }, "etapas");

  safe(function velas() {
    const caja = $("#velario"), rack = $("#rack"), count = $("#count");
    /* por vela, en % de la escena: cera (x, y, ancho, alto) y llama (x, y). Se generan con herramientas/velas.py */
    const V = [
      [17.438,21.176,6.125,20.294,18.517,10.147],
      [29.313,16.176,6.125,25.294,30.385,5.441],
      [41.188,20.294,6.125,21.176,42.382,9.412],
      [52.75,16.471,6.125,25.0,53.729,5.882],
      [64.562,18.088,6.125,23.382,65.801,7.353],
      [76.375,21.324,6.125,20.147,77.446,10.441],
      [12.937,41.912,6.625,36.912,14.202,30.882],
      [26.375,40.441,6.625,38.382,27.706,28.971],
      [39.938,45.0,6.625,33.824,41.25,33.529],
      [53.312,43.971,6.625,34.853,54.585,32.353],
      [66.938,40.147,6.625,38.676,68.275,28.529],
      [80.312,41.765,6.625,37.059,81.687,30.588]
    ], LW = 4.0, LH = 13.529, N = V.length;
    const orden = V.map((v, i) => i).sort((a, b) => V[a][0] - V[b][0]), pc = x => x + "%";
    let lit = []; try { lit = JSON.parse(localStorage.getItem("velas") || "[]"); if (!Array.isArray(lit)) lit = []; } catch (e) { lit = []; }
    lit = lit.filter(i => Number.isInteger(i) && i >= 0 && i < N);
    const say = () => { count.textContent = !lit.length ? "Toca una vela para encenderla." : lit.length === N ? "Todas encendidas. Gracias por rezar por las vocaciones." : lit.length === 1 ? "Has encendido una vela. Gracias por tu oración." : "Has encendido " + lit.length + " velas. Gracias por tu oración."; };
    const el = (tag, cls, css) => { const e = document.createElement(tag); e.className = cls; Object.assign(e.style, css); rack.appendChild(e); return e; };
    const pintar = [];
    V.forEach((v, i) => {
      const [x, y, w, h, fx, fy] = v, frente = i >= N / 2, z = frente ? 3 : 2;
      const cera = el("span", "cera", { left: pc(x), top: pc(y), width: pc(w), height: pc(h), zIndex: z, backgroundSize: pc(1e4 / w) + " " + pc(1e4 / h), backgroundPosition: pc(x / (100 - w) * 100) + " " + pc(y / (100 - h) * 100) });
      const halo = el("span", "halo", { left: pc(fx + LW / 2), top: pc(fy + LH * .6), zIndex: 5 });
      const llama = el("span", "llama", { left: pc(fx), top: pc(fy), width: pc(LW), height: pc(LH), zIndex: 6 });
      const n = document.createElement("i"); n.style.backgroundPosition = pc(i / (N - 1) * 100) + " 0"; llama.appendChild(n);
      llama.style.setProperty("--a", -(i * .71) % 3 + "s"); llama.style.setProperty("--t", 2.3 + (i * 7 % 5) * .27 + "s");
      pintar[i] = on => [cera, halo, llama].forEach(e => e.classList.toggle("on", on));
    });
    const luz = () => rack.style.setProperty("--luz", (lit.length / N).toFixed(3));
    orden.forEach((i, n) => {
      const [x, y, w, h, fx, fy] = V[i], b = el("button", "vela", { left: pc(x - 1.6), top: pc(fy), width: pc(w + 3.2), height: pc(y + h - fy), zIndex: i >= N / 2 ? 9 : 8 });
      b.type = "button"; b.setAttribute("aria-label", "Vela " + (n + 1)); b.setAttribute("aria-pressed", lit.includes(i));
      b.addEventListener("click", () => { const on = !lit.includes(i); lit = on ? lit.concat(i) : lit.filter(q => q !== i); b.setAttribute("aria-pressed", on); pintar[i](on); luz(); try { localStorage.setItem("velas", JSON.stringify(lit)); } catch (e) {} say(); });
      pintar[i](lit.includes(i));
    });
    luz(); if (lit.length) say();
    const cargar = () => caja.classList.add("cerca");
    if (!("IntersectionObserver" in window)) return cargar();
    const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { cargar(); io.disconnect(); } }, { rootMargin: "1200px 0px" }); io.observe(caja);
  }, "velas");

  /* jardín en 180°: la panorámica se proyecta en curva y se mira solo a izquierda y derecha */
  safe(function vista() {
    const v = $("#vista"), cv = $("canvas", v), izq = $(".izq", v), der = $(".der", v), AR = 6558 / 1512, CENTRO = 2688 / 1512;
    const fija = () => { v.classList.remove("gl"); $("img", v).src = (window.FOTOS || {})["09-jardin"] || "assets/img/09-jardin.webp"; };
    const gl = cv.getContext("webgl2", { antialias: false }) || cv.getContext("webgl", { antialias: false });
    if (!gl) return fija();
    const A = .5, listo = { t: false }; let vw = 1, vh = 1, ancho = 1, alto = 1, c = AR / 2, meta = c, id = 0, last = 0, visto = false, usada = false, drag = null, t0 = 0;
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision highp float;varying vec2 q;uniform sampler2D t;uniform vec4 w;uniform float A;void main(){float a=atan(q.x*tan(A));float y=q.y*mix(1.,cos(a),.5);gl_FragColor=texture2D(t,vec2((w.x+a/A*w.y*.5)/w.w,.5-y*w.z*.5));}"));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return fija();
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const lp = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    const uw = gl.getUniformLocation(pr, "w"); gl.uniform1f(gl.getUniformLocation(pr, "A"), A);

    /* medidas en alturas de foto: la ventana nunca muestra más que la foto central */
    const tope = x => clamp(x, ancho / 2, AR - ancho / 2);
    function medir() {
      const d = Math.min(devicePixelRatio || 1, 2); vw = v.clientWidth; vh = v.clientHeight; cv.width = Math.round(vw * d); cv.height = Math.round(vh * d); gl.viewport(0, 0, cv.width, cv.height);
      ancho = Math.min(CENTRO, vw / vh * .96); alto = ancho * vh / vw; c = tope(c); meta = tope(meta); pinta();
    }
    function pinta() {
      if (!listo.t) return;
      gl.uniform4f(uw, c, ancho, alto, AR); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const m = AR / 2 - ancho / 2, r = m > 0 ? (c - AR / 2) / m : 0; v.style.setProperty("--giro", (r * 66).toFixed(2) + "deg"); izq.disabled = r < -.995; der.disabled = r > .995;
    }
    function frame(now) {
      const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
      const paseo = !usada && !reduced && visto && listo.t; if (paseo) { t0 += dt; meta = AR / 2 - Math.sin(t0 * .32) * (AR - ancho) / 2 * .55; }
      c += (meta - c) * (1 - Math.exp(-dt * (drag ? 22 : 5))); if (Math.abs(meta - c) < .0004) c = meta;
      pinta(); id = visto && (paseo || c !== meta) ? requestAnimationFrame(frame) : 0; if (!id) last = 0;
    }
    const go = () => { if (!id && visto) id = requestAnimationFrame(frame); };
    const usar = () => { if (!usada) { usada = true; meta = c; v.classList.add("usada"); } };
    const girar = s => { usar(); meta = tope(meta + s * ancho * .45); go(); };
    izq.addEventListener("click", () => girar(-1)); der.addEventListener("click", () => girar(1));
    v.addEventListener("keydown", e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); girar(e.key === "ArrowLeft" ? -.5 : .5); } });
    v.addEventListener("dragstart", e => e.preventDefault());
    v.addEventListener("pointerdown", e => { if (!listo.t || e.button || e.target.closest("button")) return; usar(); drag = { x: e.clientX, c: meta, v: 0, px: e.clientX, pt: e.timeStamp }; v.setPointerCapture(e.pointerId); v.classList.add("mueve"); });
    v.addEventListener("pointermove", e => { if (!drag) return; const dt = Math.max(1, e.timeStamp - drag.pt); drag.v = drag.v * .6 + (e.clientX - drag.px) / dt * .4; drag.px = e.clientX; drag.pt = e.timeStamp; meta = tope(drag.c - (e.clientX - drag.x) / vw * ancho); go(); });
    const fin = e => { if (!drag) return; if (e.type === "pointerup" && e.timeStamp - drag.pt < 80) meta = tope(meta - drag.v * 260 / vw * ancho); drag = null; v.classList.remove("mueve"); go(); };
    v.addEventListener("pointerup", fin); v.addEventListener("pointercancel", fin);
    v.addEventListener("wheel", e => { if (!listo.t || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); usar(); meta = tope(meta + e.deltaX / vw * ancho); go(); }, { passive: false });
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); listo.t = false; fija(); });

    function textura(img) {
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE); let f = img;
      if (img.naturalWidth > max) { f = document.createElement("canvas"); f.width = max; f.height = Math.round(max / AR); f.getContext("2d").drawImage(img, 0, 0, f.width, f.height); }
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const dos = window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext; if (dos) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, dos ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      listo.t = true; medir(); v.classList.add("gl"); go();
    }
    addEventListener("resize", medir); medir();
    if (!("IntersectionObserver" in window)) { visto = true; return setTimeout(() => cargar("09-panorama", textura, fija)); }
    const cerca = new IntersectionObserver(e => { if (e[0].isIntersecting) { cerca.disconnect(); cargar("09-panorama", textura, fija); } }, { rootMargin: "2200px 0px" }); cerca.observe(v);
    new IntersectionObserver(e => { visto = e[e.length - 1].isIntersecting; go(); }, { threshold: .25 }).observe(v);
  }, "vista");

  /* llegada: ventanas que se encienden, datos que aparecen y ruta dentro del mapa */
  safe(function llegada() {
    const z = $("#llegada"), luces = $("#luces"), astros = $(".astros", z), casa = $(".casa", z);
    /* tramos de ventanas en % de la foto: x, y, ancho, alto, orden; la puerta se enciende al final */
    [[23.5, 60, 4.9, 16, 3], [28.4, 60, 8.3, 16, 0], [36.7, 60, 8.4, 16, 5], [45.1, 60, 8.5, 16, 2], [53.6, 60, 3.5, 16, 7], [57.1, 60, 5.4, 16, 10], [62.5, 60, 8.4, 16, 4], [70.9, 60, 7.5, 16, 1], [78.4, 60, 7.6, 16, 6], [43, 35, 8, 25, 8], [51, 35, 16, 25, 9]].forEach(([x, y, w, h, o]) => {
      const i = document.createElement("i"); i.style.cssText = "left:" + x + "%;top:" + y + "%;width:" + w + "%;height:" + h + "%;background-size:" + 1e4 / w + "% " + 1e4 / h + "%;background-position:" + x / (100 - w) * 100 + "% " + y / (100 - h) * 100 + "%;transition-delay:" + (o * .17 + (o === 10 ? .3 : 0)).toFixed(2) + "s"; luces.appendChild(i); });
    /* solo arriba y en los márgenes, para no caer sobre los textos */
    for (let n = 0; n < 90; n++) { const x = n * 37.7 % 100, y = Math.pow(n * 61.3 % 100 / 100, 1.5) * 100; if (y > 9 && x > 5 && x < 95) continue; const s = document.createElement("i"), g = n % 7 ? 2 : 3; s.style.cssText = "left:" + x.toFixed(1) + "%;top:" + y.toFixed(1) + "%;width:" + g + "px;height:" + g + "px;animation-duration:" + (2.4 + n % 5 * .8) + "s;animation-delay:-" + (n * .63 % 5).toFixed(2) + "s"; astros.appendChild(s); }

    const sube = () => { const r = z.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) casa.style.setProperty("--sube", reduced ? 1 : clamp((innerHeight - r.top) / r.height, 0, 1).toFixed(4)); };
    addEventListener("scroll", sube, { passive: true }); addEventListener("resize", sube); sube();
    if ("IntersectionObserver" in window) {
      z.classList.add("espera");
      const a = new IntersectionObserver(e => { if (e[0].isIntersecting) { z.classList.remove("espera"); a.disconnect(); } }, { threshold: .15 }); a.observe($(".datos", z));
      /* se encienden cuando se ve la fachada y se apagan al alejarse, para que siempre se pueda volver a ver */
      new IntersectionObserver(e => { const q = e[e.length - 1]; if (q.isIntersecting) z.classList.add("noche"); else if (q.boundingClientRect.top > 0) z.classList.remove("noche"); }, { rootMargin: "0px 0px -6% 0px" }).observe(luces.children[5]);
    } else z.classList.add("noche");

    const copiar = $("#copiar"), dir = $(".datos span", z).textContent; let ct = 0;
    copiar.addEventListener("click", () => {
      const ok = () => { copiar.textContent = "Copiada"; clearTimeout(ct); ct = setTimeout(() => { copiar.textContent = "Copiar"; }, 2200); };
      const a = () => { const t = document.createElement("textarea"); t.value = dir; t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); const r = document.execCommand("copy"); t.remove(); copiar.focus(); if (r) ok(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(dir).then(ok, a); else a();
    });

    const mapa = $("#mapa"), abrir = $("#abrir"), D = "-11.091859,-77.579016", lugar = $("iframe", mapa).src, ficha = abrir.href, bs = $$("#desde button");
    bs.forEach(b => b.addEventListener("click", () => {
      if (b.getAttribute("aria-pressed") === "true") return;
      const o = b.dataset.o, v = $("iframe", mapa), f = v.cloneNode(); bs.forEach(q => q.setAttribute("aria-pressed", q === b));
      f.src = o ? "https://www.google.com/maps?saddr=" + encodeURIComponent(o) + "&daddr=" + D + "&hl=es&output=embed" : lugar; f.loading = "eager"; f.title = o ? "Ruta en Google Maps desde " + b.textContent + " hasta el seminario" : v.title;
      mapa.classList.add("carga"); const fin = () => mapa.classList.remove("carga"); f.addEventListener("load", fin); setTimeout(fin, 6000); v.replaceWith(f);
      abrir.href = o ? "https://www.google.com/maps/dir/?api=1&origin=" + encodeURIComponent(o) + "&destination=" + D : ficha; $("span", abrir).textContent = o ? "Abrir la ruta desde " + b.textContent : "Abrir en Google Maps";
    }));
  }, "llegada");

  function sinGL(e) { console.warn("[3D]", e); root.classList.add("nogl"); $("#top").classList.add("solid"); }

  /* fotos: archivos .webp en la web; copia incrustada si se abre con doble clic */
  const local = location.protocol === "file:";
  function cargar(nombre, ok, mal) {
    const chica = innerWidth < 761, img = new Image(); img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => ok(img));
    img.onerror = mal;
    const F = window.FOTOS || {};
    if (F[nombre]) img.src = F[nombre];
    else if (local) { const s = document.createElement("script"); s.src = "local/" + nombre + ".js"; s.onload = () => { img.src = window.FOTOS[nombre]; }; s.onerror = mal; document.head.appendChild(s); }
    else img.src = "assets/img/" + nombre + (chica ? "-m" : "") + ".webp?v=20261237";
  }

  function escena() {
    const J = $("#journey"), stage = $(".stage"), cv = $("#scene"), shade = $("#shade"), flash = $("#flash"), plan = $("#plan"), dot = $("#dot");
    if (!window.THREE || !window.Recorrido) throw new Error("sin librería 3D");
    const steps = $$(".step"), low = innerWidth < 761 || (navigator.hardwareConcurrency || 8) <= 4;
    const C = window.Recorrido(cv, { low, reduced, cargar });
    let tramos = [], jTop = 0, jH = 1, vh = 1, vw = 1;

    function measure() {
      vw = cv.clientWidth; vh = stage.clientHeight; C.resize(vw, cv.clientHeight);
      jTop = J.getBoundingClientRect().top + scrollY; jH = J.offsetHeight; tramos = [];
      steps.forEach((s, i) => { const t = s.offsetTop, f = t + s.offsetHeight, side = s.dataset.side === "left" ? -1 : 1;
        if (s.id === "portada") { const m = t + (s.offsetHeight - vh) * .62; tramos.push({ k: "fachada", a: t - vh, b: m, x: 0, y: m + vh * .2, side, i }, { k: "puerta", a: m - vh * .2, b: f - vh * .45, x: m - vh * .2, y: f - vh * .1, side, i }); }
        else tramos.push({ k: s.id === "casa" ? "capilla" : s.id, a: t - vh * .85, b: t - vh * .4, x: t - vh * .85, y: i === steps.length - 1 ? jH - vh : f - vh * .4, side, i }); });
    }
    const paso = (x, a, b) => smooth(clamp((x - a) / (b - a), 0, 1));

    /* plano de la capilla */
    const go = id => { const s = document.getElementById(id); scrollTo({ top: jTop + s.offsetTop + (id === "portada" ? 0 : (s.offsetHeight - vh) * .45), behavior: reduced ? "auto" : "smooth" }); };
    const names = { portada: "Entrada", casa: "La casa", humana: "Humana", espiritual: "Espiritual", intelectual: "Intelectual", pastoral: "Pastoral", patronos: "Patronos" };
    const py = i => 236 - i * 33;
    steps.forEach((s, i) => { const a = document.createElement("a"); a.href = "#" + s.id; a.style.top = py(i) + "px"; a.setAttribute("aria-label", names[s.id]); const q = document.createElement("span"); q.textContent = names[s.id]; a.appendChild(q); plan.appendChild(a); });
    document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute("href").slice(1); if (steps.some(s => s.id === id)) { e.preventDefault(); go(id); history.replaceState(null, "", "#" + id); } });

    /* medalla */
    let spin = -.35, target = -.35, vel = 0, tilt = 0, drag = null, face = -1; const faces = $$("#faces>div");
    $("#flip").addEventListener("click", () => { target = Math.round((target + .35) / Math.PI) * Math.PI + Math.PI - .35; });
    J.addEventListener("pointerdown", e => { if (e.target.closest("a,button")) return; if (C.toca(e.clientX, e.clientY - stage.getBoundingClientRect().top)) { drag = { x: e.clientX, y: e.clientY, s: target }; J.style.cursor = "grabbing"; if (e.pointerType === "mouse") e.preventDefault(); } });
    addEventListener("pointermove", e => { if (drag) { target = drag.s + (e.clientX - drag.x) * .012; tilt = clamp((e.clientY - drag.y) * .004, -.5, .5); } });
    const end = () => { if (drag) { drag = null; J.style.cursor = ""; target = Math.round((target + .35) / Math.PI) * Math.PI - .35; } }; addEventListener("pointerup", end); addEventListener("pointercancel", end);

    /* paralaje del puntero */
    let mx = 0, my = 0, sx = 0, sy = 0;
    if (matchMedia("(hover:hover)").matches) J.addEventListener("pointermove", e => { mx = e.clientX / vw * 2 - 1; my = e.clientY / vh * 2 - 1; if (!drag) J.style.cursor = C.toca(e.clientX, e.clientY - stage.getBoundingClientRect().top) ? "grab" : ""; }, { passive: true });

    let cur = null, last = 0, t = 0;
    const orden = tramos => tramos.map(q => q.k);
    function frame(now) {
      requestAnimationFrame(frame);
      const y = scrollY - jTop, vis = y < jH && y > -vh; plan.classList.toggle("off", y > jH - vh * 1.05);
      if (!vis || document.hidden) { last = 0; return; }
      const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; t += dt;
      cur = cur === null ? y : cur + (y - cur) * (reduced ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(cur - y) > vh * 6) cur = y;
      /* capas visibles: cada escena entra con un fundido sobre la anterior */
      const capas = []; let act = 0;
      tramos.forEach((q, n) => { const s = tramos[n + 1], in0 = n ? paso(cur, q.x, q.k === "puerta" ? q.x + vh * .4 : q.b) : 1, sale = s ? (s.k === "puerta" ? s.x + vh * .4 : s.b) : 1e9;
        if (in0 > 0) act = in0 > .5 ? n : act;
        if (in0 > 0 && cur < sale + 2) { const p = clamp((cur - q.x) / (q.y - q.x), 0, 1); capas.push({ k: q.k, p: n ? p : clamp(cur / q.y, 0, 1), a: in0, luz: q.k === "puerta" && s ? 1 + 1.1 * paso(cur, s.x - vh * .1, s.b) : q.k === "capilla" ? 1 + .9 * (1 - paso(cur, q.x, q.b + vh * .35)) : 1 }); } });
      const ks = orden(tramos); C.pedir(ks[act]); if (C.listo(ks[act])) { [act + 1, act + 2, act - 1].forEach(n => ks[n] && C.pedir(ks[n])); if (act >= ks.length - 3) C.pedirMedalla(); }
      const q0 = tramos[act], side = tramos.reduce((v, q, n) => n ? v + (q.side - v) * paso(cur, q.x, q.k === "puerta" ? q.x + 1 : q.b) : q.side, 0);
      const e = 1 - Math.exp(-dt * 4); sx += ((reduced ? 0 : mx) - sx) * e; sy += ((reduced ? 0 : my) - sy) * e;
      spin += (target - spin) * (1 - Math.exp(-dt * 5)); if (!drag) tilt *= Math.exp(-dt * 5);
      const f = Math.cos(spin) >= 0 ? 0 : 1; if (f !== face) { face = f; faces.forEach((d, i) => d.classList.toggle("on", i === f)); }
      shade.style.setProperty("--l", clamp((1 - side) / 2, 0, 1)); shade.style.setProperty("--r", clamp((1 + side) / 2, 0, 1));
      flash.style.opacity = clamp((y - (jH - vh * 1.1)) / (vh * .4), 0, 1) ** 2;
      const n = steps.findIndex((q, i) => i === steps.length - 1 || y < steps[i + 1].offsetTop), q = steps[n]; dot.setAttribute("cy", py(clamp(n + clamp((y - q.offsetTop) / q.offsetHeight, 0, 1) * (n < steps.length - 1 ? 1 : 0), 0, 6)));
      const ult = steps[steps.length - 1], bajo = ["capilla", "espiritual", "patronos"].includes(q0.k) ? 1 : 0; polvo += (bajo - polvo) * e;
      C.render({ capas, px: sx, py: sy, time: t, spin, tiltX: tilt, quieta: !!drag, polvo, medalla: paso(cur, ult.offsetTop - vh * .25, ult.offsetTop + vh * .15) });
      if (C.listo("fachada") && !stage.classList.contains("ready")) stage.classList.add("ready");
    }
    let polvo = 0;
    measure(); addEventListener("resize", measure); addEventListener("load", measure);
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); sinGL("contexto perdido"); });
    requestAnimationFrame(frame);

    const links = $$("#nav a"); addEventListener("scroll", () => { let on = ""; ["casa", "humana", "patronos", "etapas", "vocacion", "visita"].forEach(id => { if (document.getElementById(id).getBoundingClientRect().top < innerHeight * .5) on = id; }); links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + on)); }, { passive: true });
  }
  try { escena(); } catch (e) { sinGL(e); }
})();
