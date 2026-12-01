let iniciado = false, tmr = null; const pend = new Set();
async function cargar(t) {
  const q = db.from(t).select('*').order(t === 'productos' ? 'nombre' : 'created_at', { ascending: t === 'productos' }).limit(5000);
  const { data, error } = await q; if (error) { toast('Error cargando ' + t + ': ' + error.message, 'danger'); return; } S[t] = data;
}
const cargarTodo = () => Promise.all(['productos', 'ventas', 'inversiones'].map(cargar));
function renderTodo() { renderProductos(); renderVentas(); renderInversiones(); renderEstadisticas(); }
async function refrescar() { await cargarTodo(); renderTodo(); }
function suscribir() {
  const ch = db.channel('negocio');
  const msg = { productos: 'Catálogo actualizado', ventas: 'Venta registrada', inversiones: 'Inversión actualizada' };
  ['productos', 'ventas', 'inversiones'].forEach(t => ['INSERT', 'UPDATE', 'DELETE'].forEach(ev =>
    ch.on('postgres_changes', { event: ev, schema: 'public', table: t }, p => {
      if (!(t === 'productos' && ev === 'UPDATE') && !(t === 'ventas' && ev === 'INSERT' && p.new.vendedor === S.socio)) pend.add(msg[t] + (ev === 'DELETE' ? ' (eliminado)' : ''));
      clearTimeout(tmr); tmr = setTimeout(async () => { await refrescar(); if (pend.size) toast([...pend].join(' · '), 'secondary'); pend.clear(); }, 400);
    })));
  ch.subscribe(st => { if (st === 'CHANNEL_ERROR') toast('Sin conexión en tiempo real', 'warning'); });
}
function tab(n) {
  document.querySelectorAll('.tab').forEach(s => s.hidden = s.id !== 'tab-' + n);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === n));
  if (n === 'estadisticas') { renderEstadisticas(); Object.values(CH).forEach(c => c.resize()); } scrollTo(0, 0);
}
async function entrar() {
  $('#lock').hidden = true; $('#app').hidden = false; if (iniciado) return; iniciado = true;
  initProductos(); initVentas(); initEstadisticas(); initInversiones(); await refrescar(); suscribir();
}
function init() {
  const opts = SOCIOS.map(s => `<option>${esc(s)}</option>`).join('');
  ['#socio', '#socioLock'].forEach(id => {
    $(id).innerHTML = opts; $(id).value = S.socio;
    $(id).onchange = e => { S.socio = e.target.value; localStorage.setItem('socio', S.socio); $('#socio').value = $('#socioLock').value = S.socio; };
  });
  $('#pin').oninput = e => {
    if (e.target.value.length < 4) return;
    if (e.target.value === APP_PIN) { sessionStorage.setItem('ok', '1'); $('#pinErr').textContent = ''; entrar(); }
    else { $('#pinErr').textContent = 'PIN incorrecto'; e.target.value = ''; }
  };
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => tab(b.dataset.tab));
  if (sessionStorage.getItem('ok') === '1') entrar();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
document.addEventListener('DOMContentLoaded', init);
