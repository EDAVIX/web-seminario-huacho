/* Recorrido con fotos: cada imagen se proyecta sobre un relieve 3D y la cámara avanza dentro de ella.
   Para cambiar una foto basta con reemplazar su archivo .webp (y la versión -m para celular). */
(function () {
  "use strict";
  function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }

  const A = 16 / 9, min = Math.min, max = Math.max;
  /* profundidad (en metros aproximados) de cada punto u,v de la foto */
  const blob = (u, v, a, b, c, d, s) => { const e = (x, p, q) => { const t = min(1, max(0, (x - p) / (q - p))); return t * t * (3 - 2 * t); }; return e(u, a - s, a + s) * (1 - e(u, b - s, b + s)) * e(v, c - s, c + s) * (1 - e(v, d - s, d + s)); };
  const to = (d, z, k) => d + (z - d) * k;
  const Z = {
    fachada: (u, v) => min(60, v > .665 ? 3.4 / (v - .665) : 60),
    puerta: (u, v) => min(20 - 10 * min(1, u / .73), v > .7 ? 1.75 / (v - .7) : 99),
    capilla: (u, v) => { const x = u - .7, y = v - .58; return min(12, x < 0 ? 1.85 / max(-x, .01) : 2.5 / max(x, .01), y > 0 ? 2.5 / max(y, .01) : 5 / max(-y, .01)); },
    humana: (u, v) => { const d = min(16, v > .36 ? 3.4 / (v - .36) : 16); return to(d, 9.5, blob(u, v, .06, .42, .5, .95, .09)); },
    oracion: (u, v) => { let d = min(7.5, v > .5 ? 2.3 / (v - .5) : 9, u > .7 ? 7.5 * .28 / max(u - .42, .01) : 9); return to(d, min(d, 4.9), blob(u, v, .575, .67, .42, .97, .025)); },
    biblioteca: (u, v) => { let d = min(8, v > .45 ? 2.3 / (v - .45) : 9, u > .88 ? 8 * .4 / (u - .48) : 9, u < .1 ? 8 * .4 / (.5 - u) : 9); return to(d, min(d, 5), blob(u, v, .37, .5, .43, .95, .03)); },
    pueblo: (u, v) => { const h = 1 / (1 + Math.exp(-(u - .465) / .012)); let d = to(45, 7, h); d = min(d, v > .56 ? 1.75 / (v - .56) : 99); return to(d, min(d, 6), blob(u, v, .54, .84, .34, .92, .07)); },
    altar: (u, v) => { const x = u - .6, y = v - .55; let d = min(9, x < 0 ? 2.1 / max(-x, .01) : 3.4 / max(x, .01), y > 0 ? 2.6 / max(y, .01) : 9); return to(d, min(d, 7.6), blob(u, v, .53, .79, .55, .77, .03)); },
    jardin: (u, v) => { let d = min(50, v > .555 ? 2 / (v - .555) : 50); return to(d, min(d, 7), max(blob(u, v, -.2, .12, .38, 1.2, .05), blob(u, v, .86, 1.2, .36, 1.2, .05))); }
  };
  /* f: apertura vertical; meta: punto hacia el que avanza la cámara; t: tramo de avance; foco: centro en pantallas angostas */
  const ESC = {
    fachada: { foto: "01-fachada", z: Z.fachada, f: 38, meta: [.597, .655], t: [0, .34], foco: .58 },
    puerta: { foto: "02-puerta", z: Z.puerta, f: 38, meta: [.732, .72], t: [0, .66], foco: .73 },
    capilla: { foto: "03-capilla-entrada", z: Z.capilla, f: 46, meta: [.7, .55], t: [0, .42], foco: .68 },
    humana: { foto: "04-humana", z: Z.humana, f: 40, meta: [.3, .56], t: [0, .15], foco: .27 },
    espiritual: { foto: "05-espiritual", z: Z.oracion, f: 34, meta: [.68, .5], t: [0, .16], foco: .7 },
    intelectual: { foto: "06-intelectual", z: Z.biblioteca, f: 38, meta: [.36, .5], t: [0, .16], foco: .33 },
    pastoral: { foto: "07-pastoral", z: Z.pueblo, f: 34, meta: [.66, .42], t: [0, .12], foco: .68 },
    patronos: { foto: "08-altar", z: Z.altar, f: 38, meta: [.66, .5], t: [0, .26], foco: .66 }
  };

  window.Recorrido = function (cv, opt) {
    const T = window.THREE, low = opt.low;
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
    R.setPixelRatio(min(devicePixelRatio || 1, low ? 1.75 : 2)); R.autoClear = false;
    let w = 1, h = 1; const v3 = new T.Vector3();

    /* fotos en relieve */
    const nx = low ? 112 : 176, ny = low ? 63 : 99, E = {};
    Object.keys(ESC).forEach(k => { const e = ESC[k], g = new T.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, uv = g.attributes.uv, tan = Math.tan(e.f * Math.PI / 360);
      const at = (u, v) => { const d = e.z(u, v); return [(u - .5) * 2 * tan * A * d, (.5 - v) * 2 * tan * d, -d]; };
      for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(uv.getX(i), 1 - uv.getY(i)));
      const m = new T.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false, side: T.DoubleSide }), s = new T.Scene(), o = new T.Mesh(g, m); o.frustumCulled = false; s.add(o);
      E[k] = { e, m, s, cam: new T.PerspectiveCamera(e.f, A, .05, 300), meta: at(...e.meta), estado: 0 }; });
    function pedir(k) { const o = E[k]; if (!o || o.estado) return; o.estado = 1;
      opt.cargar(o.e.foto, img => { const t = new T.Texture(img); t.colorSpace = T.SRGBColorSpace; t.anisotropy = min(8, R.capabilities.getMaxAnisotropy()); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; o.m.map = t; o.m.needsUpdate = true; R.initTexture(t); o.estado = 2; }, () => { o.estado = 0; }); }

    /* medalla: dos caras fotográficas con relieve (assets/img/10-medalla*.webp, izquierda = Carmen, derecha = San José) */
    const MS = new T.Scene(), mc = new T.PerspectiveCamera(30, 1, .1, 60); mc.position.z = 10;
    const env = new T.Scene(); env.background = new T.Color(0x2b1c12);
    /* x, y, z, ancho, alto, fondo, color, fuerza: ventana lateral, luz cálida del altar, relleno frontal y piso */
    [[-7, 3, 4, .3, 5, 4, 0xfff1dc, 7], [7, 0, 3, .3, 4, 3, 0xffb469, 4], [0, 8, 3, 7, .3, 4, 0xffe6bf, 5], [0, 1, 9, 9, 6, .3, 0xd9b48a, .9], [0, -6, 0, 12, .3, 12, 0x5b3320, 1]].forEach(q => { const m = new T.Mesh(new T.BoxGeometry(q[3], q[4], q[5]), new T.MeshBasicMaterial({ color: q[6] })); m.position.set(q[0], q[1], q[2]); m.material.color.multiplyScalar(q[7]); env.add(m); });
    const envMap = new T.PMREMGenerator(R).fromScene(env, .03).texture;
    const medal = new T.Group(), GR = .062, RL = .05; let mEstado = 0, mVer = 0; MS.add(medal);
    const sombra = (() => { const [c, g] = canvas(128, 128), k = g.createRadialGradient(64, 64, 20, 64, 64, 64); k.addColorStop(0, "#0a0402"); k.addColorStop(1, "#0a040200"); g.fillStyle = k; g.fillRect(0, 0, 128, 128);
      const m = new T.Mesh(new T.PlaneGeometry(3.3, 3.3), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = -1; MS.add(m); return m; })();
    function armar([color, relieve, altura]) {
      const tex = (img, srgb) => { const t = new T.Texture(img); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = min(8, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true; R.initTexture(t); return t; };
      const map = tex(color, true), normalMap = tex(relieve), [, g] = canvas(512, 256); g.drawImage(altura, 0, 0, 512, 256); const px = g.getImageData(0, 0, 512, 256).data;
      const cara = new T.MeshStandardMaterial({ map, normalMap, normalScale: new T.Vector2(.62, .62), metalness: .8, roughness: .4, envMap, envMapIntensity: 1.25, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .42 });
      const alto = (u, v) => { const x = min(511, u * 512) | 0, y = min(255, v * 256) | 0; return px[(y * 512 + x) * 4] / 255 * 2.5 - .5; };
      [0, 1].forEach(i => { const geo = new T.RingGeometry(0, 1, low ? 96 : 160, low ? 48 : 84), p = geo.attributes.position, uv = geo.attributes.uv;
        for (let n = 0; n < p.count; n++) { const x = p.getX(n), y = p.getY(n), r = Math.hypot(x, y), u = (x * .997 + 1) / 4 + i * .5, v = (1 - y * .997) / 2, b = min(1, max(0, (r - .955) / .045)); p.setZ(n, GR + RL * (alto(u, v) * (1 - b) + .55 * b)); uv.setXY(n, u, 1 - v); }
        const m = new T.Mesh(geo, cara); if (i) m.rotation.y = Math.PI; medal.add(m); });
      const metal = new T.MeshStandardMaterial({ color: 0x94794a, metalness: 1, roughness: .44, envMap, envMapIntensity: 1.3 });
      const e = GR + RL * .55, perfil = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12; perfil.push(new T.Vector2(1 + Math.cos(a) * .022, Math.sin(a) * e)); }
      const add = (geo, x, y) => { const m = new T.Mesh(geo, metal); m.position.set(0, y, 0); medal.add(m); return m; };
      add(new T.LatheGeometry(perfil, low ? 96 : 180), 0, 0).rotation.x = Math.PI / 2;
      /* asa fija y argolla que cuelga atravesada */
      add(new T.TorusGeometry(.066, .03, 14, 36), 0, 1.072).rotation.y = Math.PI / 2;
      add(new T.TorusGeometry(.15, .021, 14, 64), 0, 1.232);
      mEstado = 2;
    }
    function pedirMedalla() { if (mEstado) return; mEstado = 1; const n = ["", "-relieve", "-altura"];
      Promise.all(n.map(x => new Promise((ok, mal) => opt.cargar("10-medalla" + x, ok, mal)))).then(armar).catch(() => { mEstado = 0; }); }
    const L = new T.DirectionalLight(0xffe6c4, 1.5); L.position.set(-3, 4, 6); MS.add(L); const L2 = new T.PointLight(0xffb060, 30, 30, 1.8); L2.position.set(3.4, -1, 4); MS.add(L2);

    /* polvo en la luz */
    let dust = null; if (!opt.reduced) { const n = low ? 60 : 150, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([(Math.random() - .5) * 12, (Math.random() - .5) * 6, Math.random() * 6 - 2], i * 3);
      const [c, g] = canvas(64, 64), k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, "#fff"); k.addColorStop(1, "#fff0"); g.fillStyle = k; g.fillRect(0, 0, 64, 64);
      const G = new T.BufferGeometry(); G.setAttribute("position", new T.BufferAttribute(a, 3)); dust = new T.Points(G, new T.PointsMaterial({ map: new T.CanvasTexture(c), color: 0xffdfae, size: .045, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); MS.add(dust); }

    const ray = new T.Raycaster(), v2 = new T.Vector2();
    return {
      ESC, pedir, pedirMedalla, listo: k => E[k].estado === 2,
      resize(a, b) { w = a; h = b; R.setSize(w, h, false); mc.aspect = w / h; mc.updateProjectionMatrix(); },
      /* capas: [{k, p (0..1), a (opacidad), luz}] de atrás hacia adelante */
      render(st) {
        R.setRenderTarget(null); R.clear();
        st.capas.forEach(q => { const o = E[q.k]; if (o.estado !== 2 || q.a <= 0) return;
          const e = o.e, c = o.cam, t = e.t[0] + (e.t[1] - e.t[0]) * q.p, mw = max(w, h * A) * 1.05, mh = mw / A;
          const span = -o.meta[2]; c.position.set(o.meta[0] * t + st.px * span * .007, o.meta[1] * t - st.py * span * .004, o.meta[2] * t);
          /* mismo encuadre que .poster en styles.css: si cambia uno, cambiar el otro */
          c.setViewOffset(mw, mh, min(mw - w * 1.025, max(w * .025, mw * e.foco - w / 2)), (mh - h) / 2, w, h); c.updateProjectionMatrix();
          o.m.opacity = q.a; o.m.color.setScalar(q.luz || 1); R.clearDepth(); R.render(o.s, c); });
        const mob = w < 761, hh = Math.tan(15 * Math.PI / 180) * 10, hw = hh * w / h, s = st.medalla;
        /* pequeña y en la esquina inferior derecha; en celular, a la derecha, sobre el muro libre. u = unidades por píxel */
        const u = 2 * hh / h, rp = mob ? (h < 300 ? 28 : 38) : (h < 500 ? 36 : min(96, max(58, h * .105))), r = rp * u, mx = mob ? w - 14 - rp : w - (h < 500 ? 22 : h < 620 ? 112 : 40) - rp, my = mob ? h * (h < 300 ? .6 : .42) : h - (h < 500 ? 16 : 30) - rp;
        mVer += ((mEstado === 2 && s > .01 ? 1 : 0) - mVer) * .08; medal.visible = mEstado === 2 && s > .01; sombra.visible = medal.visible; const op = s * s * (3 - 2 * s) * mVer; medal.traverse(o => { if (o.material) { const tr = op < .995; if (o.material.transparent !== tr) { o.material.transparent = tr; o.material.needsUpdate = true; } o.material.opacity = op; if (o.material.userData.env === undefined) o.material.userData.env = o.material.envMapIntensity || 1; o.material.envMapIntensity = o.material.userData.env * (mob ? 1.6 : 1); } });
        medal.scale.setScalar(max(.001, r * (.9 + .1 * s))); medal.position.set(0, -(1 - s) * r * .3 + (opt.reduced ? 0 : Math.sin(st.time * 1.1) * .012), 0); medal.rotation.set(st.tiltX || 0, st.spin + (opt.reduced || st.quieta ? 0 : Math.sin(st.time * .7) * .16), 0);
        sombra.position.set(medal.position.x + r * .1, medal.position.y - r * .12, -.9); sombra.scale.setScalar(r * (.35 + .65 * Math.abs(Math.cos(medal.rotation.y)))); sombra.scale.y = r; sombra.material.opacity = .5 * op;
        if (dust) { dust.material.opacity = st.polvo * .7; dust.visible = st.polvo > .02; dust.position.set(Math.sin(st.time * .09) * .4 + st.px * .15, Math.sin(st.time * .12) * .4 - st.py * .1, 0); }
        if (dust && dust.visible) { const v = medal.visible; medal.visible = sombra.visible = false; mc.clearViewOffset(); R.clearDepth(); R.render(MS, mc); medal.visible = sombra.visible = v; }
        /* se dibuja como si estuviera al centro y se desplaza el encuadre: así no se deforma en la esquina */
        if (medal.visible) { const d = dust && dust.visible; if (dust) dust.visible = false; mc.setViewOffset(w, h, w / 2 - mx, h / 2 - my, w, h); R.clearDepth(); R.render(MS, mc); if (dust) dust.visible = d; }
      },
      toca(x, y) { if (!medal.visible) return false; v2.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(v2, mc); return ray.intersectObject(medal, true).length > 0; }
    };
  };
})();
