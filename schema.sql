create extension if not exists pgcrypto;
create table if not exists productos(
 id uuid primary key default gen_random_uuid(),
 nombre text not null,
 costo_compra numeric(10,2) not null default 0,
 porcentaje_ganancia numeric(6,2) not null default 0,
 precio_publico numeric(10,2) not null default 0,
 stock integer,
 created_at timestamptz default now());
create table if not exists ventas(
 id uuid primary key default gen_random_uuid(),
 producto_id uuid references productos(id) on delete set null,
 producto_nombre text not null,
 cantidad integer not null default 1,
 precio_unitario numeric(10,2) not null,
 total numeric(10,2) not null,
 metodo_pago text not null default 'Efectivo',
 vendedor text,
 ticket_id uuid,
 created_at timestamptz default now());
create table if not exists inversiones(
 id uuid primary key default gen_random_uuid(),
 concepto text not null,
 cantidad numeric(10,2) not null default 1,
 costo_total numeric(10,2) not null,
 fecha date not null default current_date,
 socio text,
 created_at timestamptz default now());
alter table productos enable row level security;
alter table ventas enable row level security;
alter table inversiones enable row level security;
create policy "anon_all_productos" on productos for all to anon using (true) with check (true);
create policy "anon_all_ventas" on ventas for all to anon using (true) with check (true);
create policy "anon_all_inversiones" on inversiones for all to anon using (true) with check (true);
create or replace function descontar_stock(p_id uuid, p_qty int) returns void language sql as $$
 update productos set stock = greatest(stock - p_qty, 0) where id = p_id and stock is not null;
$$;
grant execute on function descontar_stock(uuid, int) to anon;
alter publication supabase_realtime add table productos, ventas, inversiones;
