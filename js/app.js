/* ============================================================
   PÁGINA: menú, filtros, buscador, reservas y avisos
   ============================================================ */
(() => {
  const $ = s => document.querySelector(s);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const sinTildes = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let categoria = 'todo', texto = '';

  /* ---------- menú ---------- */
  const tarjeta = p => `<article class="plato" style="view-transition-name:p-${p.id}">
      <div class="plato__foto">${p.img ? `<img src="${p.img}" alt="${p.nombre}" loading="lazy" width="200" height="200">` : `<span class="sin-foto" aria-hidden="true">寿司</span>`}
        <button class="plato__mas" type="button" data-agregar="${p.id}" aria-label="Agregar ${p.nombre}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>
      <h3>${p.nombre}</h3>${p.nota ? `<em>${p.nota}</em>` : ''}${p.desc ? `<p>${p.desc}</p>` : ''}
      <strong>${p.precio == null ? 'Consultar' : Pedido.dinero(p.precio)}</strong></article>`;

  function pintarMenu() {
    const q = sinTildes(texto.trim());
    const lista = PLATOS.filter(p => (q || categoria === 'todo' || p.cat === categoria) && (!q || sinTildes(`${p.nombre} ${p.desc || ''}`).includes(q)));
    $('#platos').innerHTML = lista.length ? lista.map(tarjeta).join('') : `<p class="sin-resultados">No encontramos ese plato. Prueba con “dragón” o “combo”.</p>`;
    document.querySelectorAll('#categorias button').forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.cat === categoria));
  }
  const conTransicion = fn => document.startViewTransition && !quieto.matches ? document.startViewTransition(fn) : fn();

  $('#categorias').innerHTML = CATEGORIAS.map(c => `<button type="button" data-cat="${c.id}">${c.nombre}</button>`).join('');
  $('#categorias').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    categoria = b.dataset.cat; texto = $('#buscar').value = '';
    conTransicion(pintarMenu);
  });
  $('#buscar').addEventListener('input', e => { texto = e.target.value; pintarMenu(); });
  pintarMenu();

  /* ---------- agregar al pedido ---------- */
  let reloj;
  function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('ver'), 2200); }

  function volar(boton) {
    const img = boton.closest('.plato')?.querySelector('.plato__foto img');
    const destino = [...document.querySelectorAll('[data-abrir-pedido]')].find(b => b.offsetParent || b.getClientRects().length);
    if (!img || !destino || quieto.matches) return;
    const a = img.getBoundingClientRect(), b = destino.getBoundingClientRect(), c = img.cloneNode();
    c.className = 'volador'; Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    document.body.append(c);
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    c.animate([{ transform: 'none' }, { transform: `translate(${dx * .45}px,${dy * .45 - 90}px) scale(.6) rotate(140deg)`, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(.08) rotate(320deg)` }],
      { duration: 700, easing: 'cubic-bezier(.5,0,.3,1)' }).finished.finally(() => c.remove());
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-agregar]');
    if (b) { Pedido.cambiar(b.dataset.agregar, 1); volar(b); avisar(`${PLATOS.find(p => p.id === b.dataset.agregar).nombre} agregado`); }
    if (e.target.closest('[data-abrir-pedido]')) Pedido.abrir();
  });

  /* ---------- abierto / cerrado ---------- */
  const pintarEstado = () => { const s = Pedido.estado(); document.querySelectorAll('[data-estado]').forEach(n => { n.textContent = s.texto; n.classList.toggle('abierto', s.abierto); }); };
  pintarEstado(); setInterval(pintarEstado, 60000);

  /* ---------- reservas ---------- */
  const f = $('#form-reserva');
  const fechaEn = dias => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(new Date(Date.now() + dias * 864e5));
  f.fecha.min = f.fecha.value = fechaEn(Pedido.estado().ahora >= f.hora.value ? 1 : 0);
  if (Pedido.estado().ahora < f.hora.max) f.fecha.min = fechaEn(0);
  const revisarHora = () => f.hora.setCustomValidity(f.fecha.value === fechaEn(0) && f.hora.value <= Pedido.estado().ahora ? 'Esa hora ya pasó. Elige una más tarde u otro día.' : '');
  f.addEventListener('input', revisarHora);
  f.addEventListener('submit', e => {
    e.preventDefault();
    const fecha = new Date(f.fecha.value + 'T12:00').toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
    window.open(Pedido.enlace(['Hola, quiero reservar una mesa.', '', `Nombre: ${f.nombre.value}`, `Personas: ${f.personas.value}`, `Fecha: ${fecha}`, `Hora: ${f.hora.value}`, ...(f.nota.value ? [`Comentario: ${f.nota.value}`] : [])].join('\n')), '_blank', 'noopener');
    avisar('Pulsa enviar en WhatsApp para pedir la reserva');
  });
})();
