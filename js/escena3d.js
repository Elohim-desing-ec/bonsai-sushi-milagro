/* ============================================================
   ESCENA 3D: palitos sosteniendo un Roraima Roll.
   Al bajar, los palitos sueltan el roll y se separa por capas.
   Se puede girar arrastrando. Usa Three.js (js/vendor).
   ============================================================ */
(() => {
  const escena = document.querySelector('.escena'), canvas = document.getElementById('canvas3d');
  const etiquetas = [...document.querySelectorAll('#etiquetas li')];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch { escena.classList.add('sin3d'); return; }           // sin WebGL: se muestra una foto

  const T = THREE, { lerp, clamp, smoothstep, degToRad: rad } = T.MathUtils;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const mundo = new T.Scene(), camara = new T.PerspectiveCamera(32, 1, .1, 60);
  camara.position.set(0, .7, 9); camara.lookAt(0, 0, 0);
  const pm = new T.PMREMGenerator(renderer);
  mundo.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; mundo.environmentIntensity = .45;
  const sol = new T.DirectionalLight('#fff1dd', 2.6); sol.position.set(-3, 5, 6); mundo.add(sol);
  const contra = new T.DirectionalLight('#ff4a3a', 2.2); contra.position.set(5, 2, -4); mundo.add(contra);

  let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const entre = (a, b) => a + azar() * (b - a);
  const mat = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: .5, ...o });

  const giro = new T.Group(), conjunto = new T.Group(); giro.add(conjunto); mundo.add(giro);
  const capa = () => { const g = new T.Group(); conjunto.add(g); return g; };
  const tubo = (r1, r2, h) => new T.LatheGeometry([[r1, -h], [r2, -h], [r2, h], [r1, h], [r1, -h]].map(p => new T.Vector2(...p)), 72).rotateX(Math.PI / 2);

  /* ---- arroz ---- */
  const arroz = capa();
  arroz.add(new T.Mesh(tubo(.75, .97, .5), mat('#efeae0', { roughness: .8, side: T.DoubleSide })));
  const N = 1700, granos = new T.InstancedMesh(new T.CapsuleGeometry(.036, .085, 3, 7), mat('#fffaf0', { roughness: .38, clearcoat: .35, clearcoatRoughness: .4 }), N);
  const o = new T.Object3D(), tinte = new T.Color();
  for (let i = 0; i < N; i++) {
    const a = azar() * Math.PI * 2;
    if (i < 1050) { const r = entre(.965, 1.0); o.position.set(Math.cos(a) * r, Math.sin(a) * r, entre(-.52, .52)); o.rotation.set(entre(-.25, .25), entre(-.25, .25), 0); o.rotateZ(a); o.rotateX(azar() * Math.PI); }
    else { const r = Math.sqrt(entre(.6, .97)); o.position.set(Math.cos(a) * r, Math.sin(a) * r, (i % 2 ? 1 : -1) * entre(.5, .54)); o.rotation.set(entre(-.3, .3), entre(-.3, .3), azar() * Math.PI); }
    o.scale.setScalar(entre(.85, 1.12)); o.updateMatrix(); granos.setMatrixAt(i, o.matrix);
    granos.setColorAt(i, tinte.setHSL(.11, .25, entre(.86, .97)));
  }
  arroz.add(granos);

  /* ---- nori ---- */
  const nori = capa();
  nori.add(new T.Mesh(tubo(.71, .75, .53), mat('#0d1a10', { roughness: .55, side: T.DoubleSide })));
  const fondo = new T.Mesh(new T.CylinderGeometry(.71, .71, .9, 48).rotateX(Math.PI / 2), mat('#17200f', { roughness: .9 })); nori.add(fondo);

  /* ---- rellenos ---- */
  const surimi = capa();
  const piel = mat('#e2401f', { roughness: .4, clearcoat: .4 }), carne = mat('#fff3ec', { roughness: .55 });
  [[-.36, .24, .29], [-.02, .47, .2]].forEach(([x, y, r]) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, 1.1, 40).rotateX(Math.PI / 2), [piel, carne, carne]); m.position.set(x, y, 0); surimi.add(m); });
  const queso = capa();
  const cubo = new T.Mesh(new T.RoundedBoxGeometry(.5, .5, 1.1, 5, .1), mat('#fffdf4', { roughness: .3, clearcoat: .5 })); cubo.position.set(.33, .2, 0); cubo.rotation.z = .25; queso.add(cubo);
  const aguacate = capa(), elipse = new T.Shape(); elipse.absellipse(0, 0, .56, .27, 0, Math.PI * 2);
  const pulpa = mat('#d3dc78', { roughness: .45, clearcoat: .3 }), borde = mat('#6f9c33', { roughness: .45, clearcoat: .4 });
  const trozo = new T.Mesh(new T.ExtrudeGeometry(elipse, { depth: 1.04, bevelSize: .03, bevelThickness: .03, curveSegments: 32 }), [pulpa, borde]); trozo.position.set(0, -.33, -.52); aguacate.add(trozo);

  /* ---- cubierta de aguacate ---- */
  const cubierta = capa();
  for (let i = 0; i < 6; i++) {
    const s = new T.Shape(), a = rad(28 + entre(-5, 5)), b = rad(152 + entre(-5, 5));
    s.absarc(0, 0, 1.12, a, b, false); s.absarc(0, 0, 1.035, b, a, true);
    const g = new T.ExtrudeGeometry(s, { depth: .15, bevelSize: .018, bevelThickness: .02, bevelSegments: 3, curveSegments: 40 });
    const m = new T.Mesh(g, [pulpa, i % 2 ? borde : mat('#86ac45', { roughness: .42, clearcoat: .4 })]);
    m.position.z = -.56 + i * .185; m.rotation.x = .1; cubierta.add(m);
  }

  /* ---- masago ---- */
  const masago = capa(), M = 420;
  const huevas = new T.InstancedMesh(new T.SphereGeometry(.043, 12, 9), new T.MeshPhysicalMaterial({ color: '#ff7a1a', roughness: .12, clearcoat: 1, emissive: '#d13c00', emissiveIntensity: .35 }), M);
  for (let i = 0; i < M; i++) {
    const u = (azar() + azar() + azar() - 1.5) / 1.5, v = (azar() + azar() - 1), a = Math.PI / 2 + u * .62, alto = 1.16 + .16 * azar() * (1 - Math.min(1, Math.abs(u) * 1.1 + Math.abs(v) * .4));
    o.position.set(Math.cos(a) * alto, Math.sin(a) * alto, v * .5); o.rotation.set(0, 0, 0); o.scale.setScalar(entre(.8, 1.15)); o.updateMatrix(); huevas.setMatrixAt(i, o.matrix);
    huevas.setColorAt(i, tinte.setHSL(entre(.035, .08), 1, entre(.5, .62)));
  }
  masago.add(huevas);

  /* ---- palitos ---- */
  const lam = document.createElement('canvas'); lam.width = 256; lam.height = 1024; const x = lam.getContext('2d');
  x.fillStyle = '#5a2415'; x.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${azar() > .5 ? '20,5,2' : '165,80,45'},${entre(.08, .35)})`; x.lineWidth = entre(.5, 3); x.beginPath(); const px = azar() * 256; x.moveTo(px, 0); x.bezierCurveTo(px + entre(-14, 14), 340, px + entre(-14, 14), 680, px, 1024); x.stroke(); }
  const veta = new T.CanvasTexture(lam); veta.colorSpace = T.SRGBColorSpace;
  const madera = new T.MeshPhysicalMaterial({ map: veta, roughness: .35, clearcoat: .8, clearcoatRoughness: .2 }), oro = new T.MeshStandardMaterial({ color: '#e7b04a', metalness: 1, roughness: .25 });
  const L = 9, dir = new T.Vector3(0, .5, -.87).normalize();
  const palitos = [-1, 1].map(l => {
    const g = new T.Group(); g.add(new T.Mesh(new T.CylinderGeometry(.125, .055, L, 28).translate(0, L / 2, 0), madera));
    [2.9, 3.06, 3.22].forEach(y => { const b = new T.Mesh(new T.CylinderGeometry(1, 1, .07, 28), oro), r = lerp(.055, .125, y / L) + .006; b.scale.set(r, 1, r); b.position.y = y; g.add(b); });
    g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-l * .055, dir.y, dir.z).normalize());
    conjunto.add(g); return { g, l };
  });

  /* ---- tamaño ---- */
  let ancho = 1, alto = 1, vertical = false, W = 8, H = 5.2;
  const tPortada = document.querySelector('.portada__texto'), tDespiece = document.querySelector('.despiece__texto');
  const cab = document.querySelector('.cabecera'), barra = document.querySelector('.barra');
  const inicio = { x: 0, y: 0, s: 1 }, final = { x: 0, y: 0, s: 1 };
  /* coloca el modelo en el hueco libre que deja el texto (en píxeles) */
  function encajar(destino, [x0, y0, x1, y1], anchoU, altoU, maximo, dx, dy) {
    const u = H / alto, s = Math.max(.2, Math.min(maximo, (x1 - x0) * u / anchoU, (y1 - y0) * u / altoU));
    destino.s = s; destino.x = ((x0 + x1) / 2 - ancho / 2) * u + dx * s; destino.y = (alto / 2 - (y0 + y1) / 2) * u + dy * s;
  }
  function medir() {
    ancho = canvas.parentElement.clientWidth; alto = canvas.parentElement.clientHeight; vertical = ancho / alto < .9;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto; camara.updateProjectionMatrix();
    H = 2 * 9.03 * Math.tan(rad(16)); W = H * camara.aspect;
    const arriba = cab.offsetHeight, abajo = alto - (barra.offsetHeight ? barra.offsetHeight + 24 : 12), bajo = !vertical && alto < 540;
    if (vertical) {
      encajar(inicio, [0, arriba, ancho, tPortada.offsetTop], 3, 3, .95, 0, -.1);
      encajar(final, [0, tDespiece.offsetHeight + 12, ancho, abajo], 5.4, 6.7, .62, -.25, -.5);
    } else {
      encajar(inicio, [tPortada.offsetLeft + tPortada.offsetWidth, arriba, ancho, alto], 3.1, 3.3, 1.22, 0, -.1);
      encajar(final, bajo ? [tDespiece.offsetWidth, arriba, ancho, abajo] : [0, tDespiece.offsetHeight, ancho, abajo], 7.2, 4.6, .85, .54, 0);
    }
  }
  addEventListener('resize', () => { medir(); if (quieto) dibujar(0); }); medir();
  document.fonts?.ready.then(() => { medir(); if (quieto) dibujar(0); });

  /* ---- arrastre y puntero ---- */
  let extra = 0, vel = 0, agarrado = null, px = 0, py = 0;
  canvas.addEventListener('pointerdown', e => { agarrado = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (agarrado !== null) { vel = (e.clientX - agarrado) * .008; extra += vel; agarrado = e.clientX; } });
  ['pointerup', 'pointercancel'].forEach(t => canvas.addEventListener(t, () => agarrado = null));
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; } });

  /* ---- animación ---- */
  const v = new T.Vector3(), anclas = { arroz, nori, surimi, queso, aguacate, masago };
  let e = 0, entrada = quieto ? 1 : 0, sx = 0, sy = 0;
  function dibujar(t) {
    const y = -escena.getBoundingClientRect().top;
    const meta = clamp((y - alto * .5) / (alto * 1.15), 0, 1);
    e = quieto ? (meta > .4 ? 1 : 0) : lerp(e, meta, .12);
    entrada = quieto ? 1 : Math.min(1, entrada + .014); const en = 1 - Math.pow(1 - entrada, 4);
    sx = lerp(sx, px, .06); sy = lerp(sy, py, .06);
    if (agarrado === null) { extra += vel; vel *= .94; extra *= .985; }

    const mover = smoothstep(e, 0, .55), abrir = smoothstep(e, .05, .4), sep = smoothstep(e, .28, .85);
    giro.position.set(lerp(inicio.x, final.x, mover), lerp(inicio.y, final.y, mover) + (quieto ? 0 : Math.sin(t * .0011) * .05), 0);
    giro.scale.setScalar(lerp(inicio.s, final.s, mover) * lerp(.6, 1, en));
    giro.rotation.z = lerp(0, vertical ? -Math.PI / 2 : 0, mover);
    conjunto.rotation.set(lerp(.16, .2, mover) + sy * .25, rad(lerp(-34, -58, mover)) + sx * .5 + extra + (1 - en) * -2.4, 0);

    const pos = (g, z, yy = 0) => g.position.set(0, yy * sep, z * sep);
    pos(arroz, 2.75); pos(nori, 1.35); pos(surimi, .1); pos(queso, -1.15); pos(aguacate, -2.35);
    pos(cubierta, 2.75, .62); pos(masago, 2.75, 1.05);
    fondo.scale.setScalar(Math.max(.001, 1 - sep * 1.6)); fondo.visible = sep < .6;
    palitos.forEach(({ g, l }) => { const cierre = lerp(.5, 0, en) + abrir * .9; g.position.set(l * (1.09 + cierre), -.42, .62).addScaledVector(dir, abrir * abrir * 10); g.visible = abrir < .98; });

    renderer.render(mundo, camara);

    const op = smoothstep(sep, .75, 1);
    etiquetas.forEach(li => {
      const p = li.dataset.parte, g = anclas[p]; g.getWorldPosition(v);
      const s = giro.scale.x, arriba = p === 'masago';
      if (vertical) { v.x += (arriba ? 1.1 : -1.3) * s; if (arriba) v.y -= .95 * s; }
      else { v.y += (arriba ? 1.25 : -1.35) * s; if (arriba) v.x += 1.15 * s; }
      v.project(camara);
      const x = clamp((v.x + 1) / 2 * ancho, li.offsetWidth / 2 + 8, ancho - li.offsetWidth / 2 - 8);
      li.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${((1 - v.y) / 2 * alto).toFixed(1)}px)`; li.style.opacity = op;
    });
  }

  /* solo se anima mientras la escena está en pantalla */
  let id = 0; const bucle = t => { dibujar(t); id = requestAnimationFrame(bucle); };
  if (quieto) { dibujar(0); addEventListener('scroll', () => dibujar(0), { passive: true }); }
  else new IntersectionObserver(([x]) => { cancelAnimationFrame(id); if (x.isIntersecting) id = requestAnimationFrame(bucle); }).observe(escena);
  escena.classList.add('con3d');
})();
