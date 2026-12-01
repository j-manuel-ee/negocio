const CH = {};
function dibujar(id, tipo, labels, datasets, extra = {}) {
  if (CH[id]) { CH[id].data.labels = labels; CH[id].data.datasets = datasets; CH[id].update(); return; }
  CH[id] = new Chart($('#' + id), { type: tipo, data: { labels, datasets }, options: Object.assign({ responsive: true, maintainAspectRatio: false }, extra) });
}
function renderEstadisticas() {
  if (typeof Chart === 'undefined') return;
  const hoy = rangos().hoy, mes = $('#rangoDias').value === 'mes', dias = [];
  if (mes) { for (let d = new Date(hoy.getFullYear(), hoy.getMonth(), 1); d <= hoy; d.setDate(d.getDate() + 1)) dias.push(new Date(d)); }
  else for (let i = 6; i >= 0; i--) dias.push(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - i));
  const porDia = {}; S.ventas.forEach(v => { const k = fkey(fVenta(v)); porDia[k] = (porDia[k] || 0) + +v.total; });
  dibujar('chDias', 'bar', dias.map(d => pad(d.getDate()) + '/' + pad(d.getMonth() + 1)), [{ label: 'Ventas ($)', data: dias.map(d => porDia[fkey(d)] || 0), backgroundColor: '#198754' }]);
  const top = {}; S.ventas.forEach(v => { const t = top[v.producto_nombre] ||= { cant: 0, ing: 0 }; t.cant += v.cantidad; t.ing += +v.total; });
  const rank = Object.entries(top).sort((a, b) => b[1].cant - a[1].cant).slice(0, 8);
  dibujar('chTop', 'bar', rank.map(r => r[0]), [{ label: 'Unidades vendidas', data: rank.map(r => r[1].cant), backgroundColor: '#0d6efd' }], { indexAxis: 'y' });
  $('#topTabla').innerHTML = rank.map((r, i) => `<div class="d-flex justify-content-between border-bottom py-1"><span>${i + 1}. ${esc(r[0])} (${r[1].cant} pzas)</span><b>${money(r[1].ing)}</b></div>`).join('') || '<div class="text-muted">Sin ventas todavía.</div>';
  const n = new Date(), meses = [];
  for (let i = 5; i >= 0; i--) meses.push(new Date(n.getFullYear(), n.getMonth() - i, 1));
  const mk = d => d.getFullYear() + '-' + pad(d.getMonth() + 1);
  const vm = {}, im = {};
  S.ventas.forEach(v => { const k = mk(fVenta(v)); vm[k] = (vm[k] || 0) + +v.total; });
  S.inversiones.forEach(i => { const k = mk(fInv(i)); im[k] = (im[k] || 0) + +i.costo_total; });
  dibujar('chFlujo', 'bar', meses.map(d => d.toLocaleString('es-MX', { month: 'short' })), [
    { label: 'Ventas', data: meses.map(d => vm[mk(d)] || 0), backgroundColor: '#198754' },
    { label: 'Inversiones', data: meses.map(d => im[mk(d)] || 0), backgroundColor: '#dc3545' }]);
}
function initEstadisticas() { $('#rangoDias').onchange = renderEstadisticas; }
