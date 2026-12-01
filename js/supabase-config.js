// === CONFIGURA AQUÍ ===
const SUPABASE_URL = 'https://cfkwiflelwmznhqfbgcq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_xichaL4JxkxZNoKgf7TjnQ_U5F5dnsZ';
const APP_PIN = '1226';
const SOCIOS = ['Manuel', 'Desi', 'Juan'];
// === Estado y utilidades compartidas ===
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const S = { productos: [], ventas: [], inversiones: [], ticket: [], socio: localStorage.getItem('socio') || SOCIOS[0] };
const $ = s => document.querySelector(s);
const money = n => '$' + (+n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const fkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseLocal = s => { const [a, b, c] = s.split('-'); return new Date(+a, b - 1, +c); };
const fVenta = v => new Date(v.created_at);
const fInv = i => parseLocal(i.fecha);
function rangos() {
  const n = new Date(), hoy = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  const semana = new Date(hoy); semana.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
  return { hoy, semana, mes: new Date(n.getFullYear(), n.getMonth(), 1) };
}
const suma = (arr, fecha, val, desde) => arr.filter(x => fecha(x) >= desde).reduce((a, x) => a + (+val(x) || 0), 0);
const card = (t, v) => `<div class="col-4"><div class="card p-2 text-center"><small>${t}</small><b>${v}</b></div></div>`;
function toast(msg, tipo = 'dark') {
  const d = document.createElement('div'); d.className = 'toast-lite bg-' + tipo; d.textContent = msg;
  $('#toasts').appendChild(d); setTimeout(() => d.remove(), 3000);
}
function csv(nombre, filas) {
  const t = filas.map(f => f.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv;charset=utf-8' }));
  a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
