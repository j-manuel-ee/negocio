const badge = p => p.stock == null ? '' : p.stock <= 0 ? '<span class="badge bg-danger">Sin stock</span>'
  : p.stock <= 5 ? `<span class="badge bg-warning text-dark">Quedan ${p.stock}</span>` : `<span class="badge bg-light text-dark border">${p.stock} pzas</span>`;
function sugerido() {
  const c = parseFloat($('#pCosto').value), g = parseFloat($('#pPct').value);
  return isNaN(c) || isNaN(g) ? null : c * (1 + g / 100);
}
function calcSug() { const s = sugerido(); $('#pSug').textContent = s == null ? '—' : money(s); }
function aplicarSug(redondear) {
  let s = sugerido(); if (s == null) s = parseFloat($('#pPrecio').value); if (isNaN(s)) return;
  $('#pPrecio').value = (redondear ? Math.round(s) : Math.round(s * 100) / 100).toFixed(2);
}
function limpiarProd() { $('#formProd').reset(); $('#pId').value = ''; $('#pCancel').hidden = true; calcSug(); }
async function guardarProducto(e) {
  e.preventDefault();
  const btn = e.submitter, id = $('#pId').value, st = $('#pStock').value;
  const d = { nombre: $('#pNombre').value.trim(), costo_compra: +$('#pCosto').value || 0, porcentaje_ganancia: +$('#pPct').value || 0,
    precio_publico: +$('#pPrecio').value || 0, stock: st === '' ? null : parseInt(st) };
  if (!d.nombre) return;
  if (btn) btn.disabled = true;
  const r = id ? await db.from('productos').update(d).eq('id', id) : await db.from('productos').insert(d);
  if (btn) btn.disabled = false;
  if (r.error) return toast(r.error.message, 'danger');
  limpiarProd(); toast('Producto guardado', 'success'); await refrescar();
}
function editarProd(id) {
  const p = S.productos.find(x => x.id === id); if (!p) return;
  $('#pId').value = p.id; $('#pNombre').value = p.nombre; $('#pCosto').value = p.costo_compra; $('#pPct').value = p.porcentaje_ganancia;
  $('#pPrecio').value = p.precio_publico; $('#pStock').value = p.stock ?? ''; $('#pCancel').hidden = false; calcSug(); scrollTo(0, 0);
}
async function borrarProd(id) {
  if (!confirm('¿Eliminar este producto?')) return;
  const r = await db.from('productos').delete().eq('id', id);
  if (r.error) return toast(r.error.message, 'danger'); await refrescar();
}
function renderProductos() {
  const q = $('#buscaPrecios').value.trim().toLowerCase();
  const l = S.productos.filter(p => p.nombre.toLowerCase().includes(q));
  $('#listaPrecios').innerHTML = l.map(p => `<div class="list-group-item"><div><b>${esc(p.nombre)}</b> ${badge(p)}<br><small class="text-muted">Costo ${money(p.costo_compra)} · ${p.porcentaje_ganancia}%</small></div>
   <div class="text-end"><b>${money(p.precio_publico)}</b><br><button class="btn btn-sm btn-outline-primary" onclick="editarProd('${p.id}')">✏️</button> <button class="btn btn-sm btn-outline-danger" onclick="borrarProd('${p.id}')">🗑️</button></div></div>`).join('')
    || '<div class="text-muted p-2">Sin productos. Agrega el primero arriba.</div>';
}
function initProductos() {
  ['#pCosto', '#pPct'].forEach(s => $(s).oninput = calcSug);
  $('#btnAplicar').onclick = () => aplicarSug(false);
  $('#btnRedondear').onclick = () => aplicarSug(true);
  $('#formProd').onsubmit = guardarProducto; $('#pCancel').onclick = limpiarProd;
  $('#buscaPrecios').oninput = renderProductos;
}
