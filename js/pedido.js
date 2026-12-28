/* ============================================================
   PEDIDO: carrito, pasos de compra y mensaje de WhatsApp
   Todo se guarda en el navegador (localStorage). Sin base de datos.
   ============================================================ */
const Pedido = (() => {
  const $ = s => document.querySelector(s);
  const panel = $('#panel'), cuerpo = $('#panel-cuerpo'), pie = $('#panel-pie');
  const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado */ } };

  const plato = id => PLATOS.find(p => p.id === id);
  let carrito = leer('bonsai.carrito', {});                       // { idPlato: cantidad }
  for (const id in carrito) if (!plato(id) || !(carrito[id] > 0)) delete carrito[id];
  let datos = { modo: 'domicilio', cuando: 'ya', pago: 'Efectivo', ...leer('bonsai.datos', {}), nota: '', hora: '', ubicacion: null };
  let historial = leer('bonsai.historial', []);
  let paso = 0;                                                   // 0 pedido, 1 entrega, 2 confirmar, 3 enviado

  const dinero = n => '$' + n.toFixed(2).replace('.', ',');
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lineas = (c = carrito) => Object.entries(c).map(([id, n]) => ({ ...plato(id), n })).filter(l => l.nombre);
  const total = (c = carrito) => lineas(c).reduce((s, l) => s + (l.precio || 0) * l.n, 0);
  const unidades = () => Object.values(carrito).reduce((a, b) => a + b, 0);
  const porConfirmar = (c = carrito) => lineas(c).some(l => l.precio == null);

  /* ---------- horario ---------- */
  function estado() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Guayaquil', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    const ahora = `${p.hour}:${p.minute}`, [abre, cierra] = LOCAL.horario[dia];
    if (ahora >= abre && ahora < cierra) return { abierto: true, ahora, dia: 'hoy', texto: `Abierto hasta las ${cierra}` };
    return { abierto: false, ahora, dia: ahora < abre ? 'hoy' : 'mañana', texto: ahora < abre ? `Abre hoy a las ${abre}` : `Abre mañana a las ${LOCAL.horario[(dia + 1) % 7][0]}` };
  }

  const cuandoTexto = () => datos.cuando === 'ya' ? 'Lo antes posible' : `${datos.hora} (${estado().dia})`;

  /* ---------- carrito ---------- */
  function cambiar(id, delta) {
    carrito[id] = (carrito[id] || 0) + delta;
    if (carrito[id] <= 0) delete carrito[id];
    guardar('bonsai.carrito', carrito);
    contadores();
  }
  function contadores() {
    const n = unidades();
    document.querySelectorAll('[data-contador]').forEach(c => {
      c.hidden = !n; c.textContent = n;
      c.classList.remove('salta'); void c.offsetWidth; c.classList.add('salta');
    });
  }

  /* ---------- vistas ---------- */
  const foto = l => l.img ? `<img src="${l.img}" alt="" width="64" height="64">` : `<span class="sin-foto" aria-hidden="true">寿司</span>`;
  const resumen = () => `<div class="total"><span>Total</span><b>${dinero(total())}</b></div>${porConfirmar() ? '<p class="fino">Hay platos con precio por confirmar. El local te da el total final por WhatsApp.</p>' : ''}`;

  function vistaPedido() {
    if (!unidades()) {
      const u = historial[0];
      cuerpo.innerHTML = `<div class="vacio"><h3>Todavía no agregas nada</h3><p>Elige un roll del menú y aparece aquí.</p>
        <button class="btn btn--rojo" data-ir-menu type="button">Ver el menú</button></div>
        ${u ? `<div class="ultimo"><h3>Tu último pedido</h3><p>${lineas(u.carrito).map(l => `${l.n} ${esc(l.nombre)}`).join(', ')}</p><button class="btn btn--linea-negra" data-repetir type="button">Repetir pedido</button></div>` : ''}`;
      pie.innerHTML = '';
      return;
    }
    cuerpo.innerHTML = `<ul class="lineas">${lineas().map(l => `
      <li>${foto(l)}<div><b>${esc(l.nombre)}</b><span>${l.precio == null ? 'Precio por confirmar' : dinero(l.precio * l.n)}</span></div>
        <div class="cantidad"><button type="button" data-menos="${l.id}" aria-label="Quitar un ${esc(l.nombre)}">−</button><output>${l.n}</output><button type="button" data-mas="${l.id}" aria-label="Agregar otro ${esc(l.nombre)}">+</button></div></li>`).join('')}</ul>`;
    pie.innerHTML = resumen() + `<button class="btn btn--rojo" data-paso="1" type="button">Continuar a entrega</button>`;
  }

  const opcion = (campo, valor, titulo, sub = '') => `<label class="opcion"><input type="radio" name="${campo}" value="${valor}" ${datos[campo] === valor ? 'checked' : ''}><span><b>${titulo}</b>${sub && `<small>${sub}</small>`}</span></label>`;

  /* ---------- ubicación actual ---------- */
  const mapa = u => `https://www.google.com/maps?q=${u.lat},${u.lng}`;
  const mapaVista = u => `https://www.openstreetmap.org/export/embed.html?bbox=${u.lng - .0018}%2C${u.lat - .0009}%2C${u.lng + .0018}%2C${u.lat + .0009}&layer=mapnik&marker=${u.lat}%2C${u.lng}`;
  function pintarUbicacion(estadoGps = '', error = '') {
    const caja = cuerpo.querySelector('#ubicacion-gps'); if (!caja) return;
    const u = datos.ubicacion;
    caja.innerHTML = u ? `
      <iframe title="Mapa con tu ubicación" src="${mapaVista(u)}"></iframe>
      <div class="gps__pie"><p><b>Ubicación agregada</b><small>${u.precision > 100 ? `Es aproximada (unos ${u.precision} m). Escribe también tu dirección.` : 'Revisa que el punto esté en tu casa.'}</small></p>
      <button type="button" class="gps__link" id="gps-pedir">Actualizar</button><button type="button" class="gps__link" id="gps-quitar">Quitar</button></div>`
      : `<button type="button" class="btn btn--linea-negra gps__btn" id="gps-pedir" ${estadoGps ? 'disabled' : ''}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>${estadoGps || 'Agregar ubicación actual'}</button>`;
    if (error) caja.insertAdjacentHTML('beforeend', `<small class="error" role="alert">${error}</small>`);
  }
  function pedirUbicacion() {
    if (!navigator.geolocation) return pintarUbicacion('', 'Este navegador no permite compartir ubicación. Escribe tu dirección.');
    datos.ubicacion = null; pintarUbicacion('Buscando tu ubicación…');
    navigator.geolocation.getCurrentPosition(({ coords: c }) => {
      datos.ubicacion = { lat: +c.latitude.toFixed(6), lng: +c.longitude.toFixed(6), precision: Math.round(c.accuracy) };
      const d = cuerpo.querySelector('[name=direccion]');
      if (d) { d.removeAttribute('aria-invalid'); d.parentElement.querySelector('.error')?.remove(); }
      pintarUbicacion();
    }, e => pintarUbicacion('', e.code === 1 ? 'No diste permiso de ubicación. Actívalo en el navegador o escribe tu dirección.' : 'No pudimos encontrar tu ubicación. Intenta de nuevo o escribe tu dirección.'),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  }

  function vistaEntrega() {
    const e = estado();
    if (!e.abierto) datos.cuando = 'hora';
    cuerpo.innerHTML = `<form id="form-entrega" class="entrega" novalidate>
      ${e.abierto ? '' : `<p class="cerrado">El local está cerrado. ${e.texto}. Elige a qué hora lo quieres.</p>`}
      <fieldset><legend>¿Cómo lo recibes?</legend><div class="opciones">${opcion('modo', 'domicilio', 'A domicilio', 'El local confirma el costo de envío')}${opcion('modo', 'retiro', 'Retiro en el local', 'Calle Córdova y Av. Quito')}</div></fieldset>
      <label>Nombre<input name="nombre" autocomplete="name" value="${esc(datos.nombre)}"></label>
      <label>Teléfono<input name="telefono" type="tel" inputmode="tel" autocomplete="tel" value="${esc(datos.telefono)}"></label>
      <div data-solo-domicilio ${datos.modo === 'retiro' ? 'hidden' : ''}>
        <div class="gps" id="ubicacion-gps"></div>
        <label>Dirección<input name="direccion" autocomplete="street-address" value="${esc(datos.direccion)}"></label>
        <label>Referencia (opcional)<input name="referencia" placeholder="Color de casa, piso, punto cercano" value="${esc(datos.referencia)}"></label>
      </div>
      <fieldset><legend>¿Para cuándo?</legend><div class="opciones">${e.abierto ? opcion('cuando', 'ya', 'Lo antes posible') : ''}${opcion('cuando', 'hora', 'A una hora')}</div>
        <label data-solo-hora ${datos.cuando === 'ya' ? 'hidden' : ''}>Hora, entre 12:00 y 21:30<input name="hora" type="time" min="12:00" max="21:30" value="${esc(datos.hora)}"></label></fieldset>
      <fieldset><legend>¿Cómo pagas?</legend><div class="opciones">${['Efectivo', 'Tarjeta', 'Transferencia'].map(p => opcion('pago', p, p)).join('')}</div></fieldset>
      <label>Nota o alergias (opcional)<input name="nota" value="${esc(datos.nota)}"></label>
    </form>`;
    pie.innerHTML = `<button class="btn btn--rojo" type="submit" form="form-entrega">Revisar pedido</button>`;
    pintarUbicacion();
  }

  function vistaConfirmar() {
    cuerpo.innerHTML = `<ul class="repaso">${lineas().map(l => `<li><span>${l.n} × ${esc(l.nombre)}</span><b>${l.precio == null ? 'Por confirmar' : dinero(l.precio * l.n)}</b></li>`).join('')}</ul>
      <dl class="ficha">
        <div><dt>${datos.modo === 'domicilio' ? 'Enviar a' : 'Retira'}</dt><dd>${esc(datos.nombre)}, ${esc(datos.telefono)}${datos.modo === 'domicilio' ? `${datos.direccion ? `<br>${esc(datos.direccion)}` : ''}${datos.ubicacion ? `<br><a href="${mapa(datos.ubicacion)}" target="_blank" rel="noopener">Ver ubicación en el mapa</a>` : ''}${datos.referencia ? `<br>${esc(datos.referencia)}` : ''}` : ''}</dd></div>
        <div><dt>Hora</dt><dd>${esc(cuandoTexto())}</dd></div>
        <div><dt>Pago</dt><dd>${esc(datos.pago)}</dd></div>
        ${datos.nota ? `<div><dt>Nota</dt><dd>${esc(datos.nota)}</dd></div>` : ''}
      </dl>`;
    pie.innerHTML = resumen() + `<p class="fino">${datos.modo === 'domicilio' ? 'El envío no está incluido. ' : ''}El local confirma precio y disponibilidad en el chat.</p><button class="btn btn--rojo" id="enviar" type="button">Enviar pedido por WhatsApp</button>`;
  }

  function vistaEnviado() {
    const u = historial[0];
    cuerpo.innerHTML = `<div class="listo"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><path d="m25 41 11 11 20-23"/></svg>
      <h3>Pulsa enviar en WhatsApp</h3><p>Tu pedido ya está escrito en el chat. Cuando lo envíes, el local te confirma el total y la hora.</p></div>`;
    pie.innerHTML = `<a class="btn btn--linea-negra" target="_blank" rel="noopener" href="${u.url}">Abrir WhatsApp otra vez</a><button class="btn btn--rojo" id="terminar" type="button">Listo</button>`;
  }

  function pintar() {
    [vistaPedido, vistaEntrega, vistaConfirmar, vistaEnviado][paso]();
    $('#panel-titulo').textContent = ['Tu pedido', 'Entrega', 'Confirmar', 'Falta un paso'][paso];
    $('#panel-atras').hidden = paso === 0 || paso === 3;
    $('#pasos').hidden = paso === 3 || (paso === 0 && !unidades());
    [...$('#pasos').children].forEach((li, i) => { li.classList.toggle('hecho', i < paso); i === paso ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); });
    cuerpo.scrollTop = 0;
  }
  const ir = n => { paso = n; pintar(); };

  /* ---------- WhatsApp ---------- */
  const enlace = texto => `https://wa.me/${LOCAL.whatsapp}?text=${encodeURIComponent(texto)}`;
  function mensaje() {
    return ['Hola, quiero hacer este pedido:', '',
      ...lineas().map(l => `• ${l.n} x ${l.nombre}: ${l.precio == null ? 'precio por confirmar' : dinero(l.precio * l.n)}`), '',
      `*Total: ${dinero(total())}*${porConfirmar() ? ' (más los platos por confirmar)' : ''}`, '',
      `Entrega: ${datos.modo === 'domicilio' ? 'A domicilio' : 'Retiro en el local'}`,
      ...(datos.modo === 'domicilio' ? [...(datos.direccion?.trim() ? [`Dirección: ${datos.direccion}`] : []), ...(datos.ubicacion ? [`Ubicación: ${mapa(datos.ubicacion)}`] : []), ...(datos.referencia ? [`Referencia: ${datos.referencia}`] : [])] : []),
      `Hora: ${cuandoTexto()}`, `Pago: ${datos.pago}`,
      `Nombre: ${datos.nombre}`, `Teléfono: ${datos.telefono}`, ...(datos.nota ? [`Nota: ${datos.nota}`] : [])].join('\n');
  }

  /* ---------- validación ---------- */
  function validar(form) {
    form.querySelectorAll('.error').forEach(e => e.remove());
    const malos = [];
    const falta = (campo, txt) => {
      const i = form.elements[campo]; i.setAttribute('aria-invalid', 'true');
      i.insertAdjacentHTML('afterend', `<small class="error">${txt}</small>`); malos.push(i);
    };
    [...form.elements].forEach(i => i.removeAttribute('aria-invalid'));
    if (!datos.nombre?.trim()) falta('nombre', 'Escribe tu nombre');
    if ((datos.telefono || '').replace(/\D/g, '').length < 9) falta('telefono', 'Escribe un teléfono de al menos 9 dígitos');
    if (datos.modo === 'domicilio' && !datos.direccion?.trim() && !datos.ubicacion) falta('direccion', 'Escribe tu dirección o agrega tu ubicación actual');
    if (datos.cuando === 'hora' && !(datos.hora >= '12:00' && datos.hora <= '21:30')) falta('hora', 'Elige una hora entre 12:00 y 21:30');
    else if (datos.cuando === 'hora' && estado().dia === 'hoy' && datos.hora <= estado().ahora) falta('hora', 'Esa hora ya pasó. Elige una más tarde');
    malos[0]?.focus();
    return !malos.length;
  }

  /* ---------- eventos ---------- */
  panel.addEventListener('click', e => {
    if (e.target === panel) return panel.close();
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mas || b.dataset.menos) {
      const id = b.dataset.mas || b.dataset.menos, tipo = b.dataset.mas ? 'mas' : 'menos';
      cambiar(id, b.dataset.mas ? 1 : -1); pintar();
      (cuerpo.querySelector(`[data-${tipo}="${id}"]`) || cuerpo.querySelector('button'))?.focus();
    }
    if (b.dataset.paso) ir(+b.dataset.paso);
    if ('irMenu' in b.dataset) { panel.close(); document.querySelector('#menu').scrollIntoView(); }
    if ('repetir' in b.dataset) { carrito = { ...historial[0].carrito }; cambiar('_', 0); pintar(); }
    if (b.id === 'gps-pedir') pedirUbicacion();
    if (b.id === 'gps-quitar') { datos.ubicacion = null; pintarUbicacion(); }
    if (b.id === 'panel-cerrar') panel.close();
    if (b.id === 'panel-atras') ir(paso - 1);
    if (b.id === 'enviar') {
      const url = enlace(mensaje());
      historial = [{ fecha: Date.now(), carrito: { ...carrito }, url }, ...historial].slice(0, 5);
      guardar('bonsai.historial', historial);
      window.open(url, '_blank', 'noopener');
      ir(3);
    }
    if (b.id === 'terminar') { carrito = {}; cambiar('_', 0); paso = 0; panel.close(); }
  });
  panel.addEventListener('input', e => {
    const { name, value } = e.target; if (!name) return;
    datos[name] = value;
    const { nota, hora, ubicacion, ...persistentes } = datos; guardar('bonsai.datos', persistentes);
    if (name === 'modo') cuerpo.querySelector('[data-solo-domicilio]').hidden = value === 'retiro';
    if (name === 'cuando') cuerpo.querySelector('[data-solo-hora]').hidden = value === 'ya';
  });
  panel.addEventListener('submit', e => { e.preventDefault(); if (validar(e.target)) ir(2); });

  function abrir() { if (paso === 3) paso = 0; pintar(); panel.showModal(); }
  contadores();
  return { abrir, cambiar, estado, enlace, dinero };
})();
