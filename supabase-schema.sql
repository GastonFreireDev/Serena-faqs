-- ============================================================
-- CHANTI BROWS FAQ CHAT — Esquema de base de datos en Supabase
-- Ejecutar en el SQL Editor de tu proyecto Supabase
-- (Puede ser el mismo proyecto que usa chanti-brows-tasks)
-- ============================================================

create table if not exists public.faqs (
  id uuid default gen_random_uuid() primary key,
  category text,
  question text not null,
  answer text not null,
  source text not null default 'seed' check (source in ('seed', 'user_submitted')),
  created_at timestamptz default now()
);

create index if not exists faqs_source_idx on public.faqs (source);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.faqs enable row level security;

-- Cualquiera puede leer las FAQs (el chat es público, sin login).
create policy "anyone reads faqs" on public.faqs
  for select using (true);

-- Cualquiera puede cargar una respuesta nueva cuando el chat no encuentra la suya,
-- pero solo puede insertar como 'user_submitted' (nunca puede marcarse como 'seed').
create policy "anyone submits user answers" on public.faqs
  for insert with check (source = 'user_submitted');

-- No hay política de update/delete para el rol anónimo:
-- editar o borrar FAQs solo se puede hacer desde el dashboard de Supabase.
