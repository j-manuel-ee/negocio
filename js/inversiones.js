const sd = i => i.socio || 'Sin asignar';
const sumInv = a => a.reduce((t, i) => t + (+i.costo_total || 0), 0);

// Recuperación: las ventas acumuladas se reparten según la participación de cada socio en la inversión total.
function calcSocios() {
  const tot = sumInv(S.inversiones), vend = S.ventas.reduce((a, v) => a + (+v.total || 0), 0);
  const nombres = [...new Set([...SOCIOS, ...S.inversiones.map(sd)])];
  const filas = nombres.map(n => {
    const inv = sumInv(S.inversiones.filter(i => sd(i) === n)), part = tot > 0 ? inv / tot : 0, asig = vend * part;
    return { nombre: n, inv, part, asig, rec: Math.min(inv, asig), pct: inv > 0 ? Math.min(100, asig / inv * 100) : 0,
      falta: Math.max(inv - asig, 0), gan: Math.max(asig - inv, 0), listo: inv > 0 && Math.round((asig - inv) * 100) >= 0 };
  });
  return { tot, vend, neta: vend - tot, filas };
}
function tarjetaSocio(f) {
  if (f.inv <= 0) return `<div class="card p-2 mb-2"><b>${esc(f.nombre)}</b><small class="text-muted">Sin inversión registrada</small></div>`;
  const badgeRec = f.listo ? '<span class="badge bg-success">✅ Inversión recuperada</span>' : `<span class="badge bg-warning text-dark">Le faltan ${money(f.falta)}</span>`;
  return `<div class="card p-2 mb-2"><div class="d-flex justify-content-between align-items-center"><b>${esc(f.nombre)}</b>${badgeRec}</div>
   <small class="text-muted">Invirtió ${money(f.inv)} · participación ${(f.part * 100).toFixed(1)}%</small>
   <div class="progress my-2" style="height:20px"><div class="progress-bar ${f.listo ? 'bg-success' : 'bg-primary'}" style="width:${f.pct.toFixed(1)}%">${f.pct.toFixed(1)}%</div></div>
   <div class="d-flex justify-content-between small"><span>Recuperado: <b>${money(f.rec)}</b></span><span>Por recuperar: <b>${money(f.falta)}</b></span></div>
   <div class="mt-1">Ganancia neta: <b class="${f.listo ? 'text-success' : 'text-muted'}">${money(f.gan)}</b></div></div>`;
}
async function guardarInversion(e) {
  e.preventDefault(); const btn = e.submitter; if (btn) btn.disabled = true;
  const r = await db.from('inversiones').insert({ concepto: $('#iConcepto').value.trim(), cantidad: +$('#iCant').value, costo_total: +$('#iCosto').value, fecha: $('#iFecha').value, socio: $('#iSocio').value });
  if (btn) btn.disabled = false;
  if (r.error) return toast(r.error.message, 'danger');
  $('#formInv').reset(); $('#iFecha').value = fkey(new Date()); $('#iSocio').value = S.socio;
  toast('Inversión registrada', 'success'); await refrescar();
}
async function borrarInv(id) {
  if (!confirm('¿Eliminar esta inversión?')) return;
  const r = await db.from('inversiones').delete().eq('id', id);
  if (r.error) return toast(r.error.message, 'danger'); await refrescar();
}
function renderInversiones() {
  const r = rangos(), s = d => suma(S.inversiones, fInv, i => i.costo_total, d), c = calcSocios();
  $('#resumenGlobal').innerHTML = card('Total invertido', money(c.tot)) + card('Total vendido', money(c.vend))
    + `<div class="col-4"><div class="card p-2 text-center"><small>Ganancia neta global</small><b class="${c.neta >= 0 ? 'text-success' : 'text-danger'}">${money(c.neta)}</b></div></div>`;
  $('#cardsSocios').innerHTML = c.filas.map(tarjetaSocio).join('');
  $('#cardsInv').innerHTML = card('Hoy', money(s(r.hoy))) + card('Semana', money(s(r.semana))) + card('Mes', money(s(r.mes)))
    + `<div class="col-12"><div class="card p-2 text-center"><small>Total histórico</small><b>${money(c.tot)}</b></div></div>`;
  const bal = suma(S.ventas, fVenta, v => v.total, r.mes) - s(r.mes), b = $('#balance');
  b.textContent = money(bal); b.className = 'fs-4 ' + (bal >= 0 ? 'text-success' : 'text-danger');
  $('#histInv').innerHTML = S.inversiones.map(i => `<div class="list-group-item"><div><b>${esc(i.concepto)}</b> ×${i.cantidad}<br><small class="text-muted">${esc(i.fecha)}</small> <span class="badge bg-secondary">${esc(sd(i))}</span></div>
   <div class="text-end"><b>${money(i.costo_total)}</b><br><button class="btn btn-sm btn-outline-danger" onclick="borrarInv('${i.id}')">🗑️</button></div></div>`).join('')
    || '<div class="text-muted p-2">Sin inversiones registradas.</div>';
}
function initInversiones() {
  $('#iSocio').innerHTML = SOCIOS.map(s => `<option>${esc(s)}</option>`).join(''); $('#iSocio').value = S.socio;
  $('#iFecha').value = fkey(new Date()); $('#formInv').onsubmit = guardarInversion;
  $('#csvInv').onclick = () => csv('inversiones.csv', [['Fecha', 'Concepto', 'Cantidad', 'Costo total', 'Socio']]
    .concat(S.inversiones.map(i => [i.fecha, i.concepto, i.cantidad, i.costo_total, sd(i)])));
}