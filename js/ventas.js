let cobrando = false;
const metodo = () => document.querySelector('input[name=metodo]:checked').value;
const totalTicket = () => S.ticket.reduce((a, t) => a + t.precio * t.cant, 0);
function addTicket(id) {
  const p = S.productos.find(x => x.id === id); if (!p) return;
  const t = S.ticket.find(x => x.id === id);
  if (t) t.cant++; else S.ticket.push({ id, nombre: p.nombre, precio: +p.precio_publico, cant: 1 });
  const c = S.ticket.find(x => x.id === id).cant;
  if (p.stock != null && c > p.stock) toast(`Stock insuficiente de ${p.nombre} (${p.stock})`, 'warning');
  $('#resultado').innerHTML = ''; renderTicket();
}
function cambiarCant(id, d) {
  const t = S.ticket.find(x => x.id === id); if (!t) return;
  t.cant += d; if (t.cant <= 0) S.ticket = S.ticket.filter(x => x.id !== id); renderTicket();
}
function quitarItem(id) { S.ticket = S.ticket.filter(x => x.id !== id); renderTicket(); }
function renderTicket() {
  $('#ticket').innerHTML = S.ticket.map(t => `<div class="d-flex justify-content-between align-items-center border-bottom py-1"><div class="flex-fill"><b>${esc(t.nombre)}</b><br><small>${money(t.precio)} c/u</small></div>
   <div class="qty d-flex align-items-center gap-1"><button class="btn btn-outline-secondary" onclick="cambiarCant('${t.id}',-1)">−</button><b>${t.cant}</b><button class="btn btn-outline-secondary" onclick="cambiarCant('${t.id}',1)">+</button><button class="btn btn-outline-danger" onclick="quitarItem('${t.id}')">✕</button></div></div>`).join('')
    || '<div class="text-muted">Agrega productos para armar la venta.</div>';
  $('#total').textContent = money(totalTicket()); calcCambio();
}
function calcCambio() {
  const ef = metodo() === 'Efectivo'; $('#boxEf').hidden = !ef;
  const tot = totalTicket(), rec = parseFloat($('#recibido').value) || 0, el = $('#cambio'), c = rec - tot;
  el.className = 'fs-4 fw-bold text-center mt-1 ' + (c < 0 ? 'text-danger' : 'text-success');
  el.textContent = !ef || !S.ticket.length ? '' : c < 0 ? `Faltan ${money(-c)}` : `Cambio a devolver: ${money(c)}`;
  $('#btnCobrar').disabled = cobrando || !S.ticket.length;
}
async function cobrar() {
  if (cobrando || !S.ticket.length) return;
  const tot = totalTicket(), ef = metodo() === 'Efectivo', rec = parseFloat($('#recibido').value) || 0;
  if (ef && rec < tot) return toast('Falta dinero recibido', 'danger');
  cobrando = true; $('#btnCobrar').disabled = true;
  try {
    const tid = crypto.randomUUID(), m = metodo();
    const rows = S.ticket.map(t => ({ producto_id: t.id, producto_nombre: t.nombre, cantidad: t.cant, precio_unitario: t.precio, total: t.precio * t.cant, metodo_pago: m, vendedor: S.socio, ticket_id: tid }));
    const r = await db.from('ventas').insert(rows); if (r.error) throw r.error;
    for (const t of S.ticket) await db.rpc('descontar_stock', { p_id: t.id, p_qty: t.cant });
    const cambio = ef ? rec - tot : 0;
    S.ticket = []; $('#recibido').value = '';
    $('#resultado').innerHTML = `<div class="alert alert-success mt-2 mb-0 text-center">✅ Venta guardada (${money(tot)})${ef ? `<br><b class="fs-4">Cambio: ${money(cambio)}</b>` : ''}</div>`;
    await refrescar();
  } catch (e) { toast('Error al guardar: ' + (e.message || e), 'danger'); }
  finally { cobrando = false; renderTicket(); }
}
async function borrarVenta(id) {
  if (!confirm('¿Eliminar esta venta?')) return;
  const r = await db.from('ventas').delete().eq('id', id);
  if (r.error) return toast(r.error.message, 'danger'); await refrescar();
}
function renderVentas() {
  const q = $('#buscaVenta').value.trim().toLowerCase();
  $('#listaVenta').innerHTML = S.productos.filter(p => p.nombre.toLowerCase().includes(q)).slice(0, 8).map(p =>
    `<button class="list-group-item list-group-item-action" onclick="addTicket('${p.id}')"><span>${esc(p.nombre)} ${badge(p)}</span><b>${money(p.precio_publico)}</b></button>`).join('')
    || '<div class="list-group-item text-muted">Sin resultados</div>';
  const r = rangos(), s = d => money(suma(S.ventas, fVenta, v => v.total, d));
  $('#cardsVentas').innerHTML = card('Hoy', s(r.hoy)) + card('Semana', s(r.semana)) + card('Mes', s(r.mes));
  $('#histVentas').innerHTML = S.ventas.slice(0, 15).map(v => `<div class="list-group-item"><div><b>${esc(v.producto_nombre)}</b> ×${v.cantidad}<br><small class="text-muted">${fVenta(v).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })} · ${esc(v.metodo_pago)} · ${esc(v.vendedor)}</small></div>
   <div class="text-end"><b>${money(v.total)}</b><br><button class="btn btn-sm btn-outline-danger" onclick="borrarVenta('${v.id}')">🗑️</button></div></div>`).join('')
    || '<div class="text-muted p-2">Aún no hay ventas.</div>';
}
function exportarVentas() {
  csv('ventas.csv', [['Fecha', 'Producto', 'Cantidad', 'Precio unitario', 'Total', 'Método de pago', 'Vendedor']]
    .concat(S.ventas.map(v => [fVenta(v).toLocaleString('es-MX'), v.producto_nombre, v.cantidad, v.precio_unitario, v.total, v.metodo_pago, v.vendedor])));
}
function initVentas() {
  $('#buscaVenta').oninput = renderVentas; $('#recibido').oninput = calcCambio;
  document.querySelectorAll('input[name=metodo]').forEach(r => r.onchange = calcCambio);
  $('#btnCobrar').onclick = cobrar; $('#csvVentas').onclick = exportarVentas; renderTicket();
}
