-- ============================================================
-- Caçapava Resolve — banco compartilhado (Supabase)
-- Rode este arquivo inteiro em: SQL Editor > New query > Run
-- Pode rodar mais de uma vez sem erro.
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- Tabela principal ----------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null default 'outros',
  neighborhood text not null default '',
  address text not null default '',
  status text not null default 'aberto',
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  supports int not null default 0,
  comments jsonb not null default '[]'::jsonb,
  media jsonb not null default '[]'::jsonb,
  author text not null default 'Morador',
  anonymous boolean not null default false,
  device_id text not null default '',
  secretaria text not null default '',
  encaminhado_para text not null default '',
  encaminhado_em bigint,
  official_reply text not null default '',
  admin_note text not null default '',
  updated_at bigint not null default 0
);

create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_status_idx on public.posts (status);

-- Um apoio por aparelho por reclamação (evita contagem duplicada).
create table if not exists public.post_supports (
  post_id uuid not null references public.posts(id) on delete cascade,
  device_id text not null,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  primary key (post_id, device_id)
);

alter table public.post_supports enable row level security;
revoke all on public.post_supports from anon, authenticated;

-- Nada de acesso direto à tabela: só pelas funções abaixo.
alter table public.posts enable row level security;
revoke all on public.posts from anon, authenticated;

-- ============================================================
-- ÁREA PÚBLICA (app dos moradores)
-- ============================================================

-- Lista pública. Marca "mine" comparando o aparelho.
create or replace function public.cr_list(p_device text default '')
returns jsonb
language sql
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'title', p.title,
        'description', p.description,
        'category', p.category,
        'neighborhood', p.neighborhood,
        'address', p.address,
        'status', p.status,
        'createdAt', p.created_at,
        'supports', p.supports,
        'comments', p.comments,
        'media', p.media,
        'author', p.author,
        'mine', (p.device_id = coalesce(p_device, '')),
        'liked', exists (
          select 1 from public.post_supports s
          where s.post_id = p.id and s.device_id = coalesce(p_device, '')
        ),
        'secretaria', p.secretaria,
        'encaminhadoPara', p.encaminhado_para,
        'encaminhadoEm', p.encaminhado_em,
        'officialReply', p.official_reply
      )
      order by p.created_at desc
    ),
    '[]'::jsonb
  )
  from public.posts p;
$$;

-- Cria reclamação.
create or replace function public.cr_create(p jsonb, p_device text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_title text := left(coalesce(p->>'title', ''), 160);
  v_desc text := left(coalesce(p->>'description', ''), 4000);
  v_media jsonb := coalesce(p->'media', '[]'::jsonb);
begin
  if char_length(v_title) < 6 then
    raise exception 'O título precisa ter pelo menos 6 caracteres.';
  end if;
  if char_length(v_desc) < 15 then
    raise exception 'A descrição precisa ter pelo menos 15 caracteres.';
  end if;
  if jsonb_typeof(v_media) <> 'array' or jsonb_array_length(v_media) > 4 then
    raise exception 'Envie no máximo 4 fotos ou vídeos.';
  end if;

  insert into public.posts (
    title, description, category, neighborhood, address,
    status, supports, comments, media, author, anonymous, device_id, updated_at
  ) values (
    v_title,
    v_desc,
    left(coalesce(p->>'category', 'outros'), 40),
    left(coalesce(p->>'neighborhood', ''), 80),
    left(coalesce(p->>'address', ''), 200),
    'aberto',
    0,
    '[]'::jsonb,
    v_media,
    left(coalesce(nullif(p->>'author', ''), 'Morador'), 60),
    coalesce((p->>'anonymous')::boolean, false),
    left(coalesce(p_device, ''), 60),
    (extract(epoch from now()) * 1000)::bigint
  )
  returning id into v_id;

  return jsonb_build_object('id', v_id);
end;
$$;

-- Comentário de morador.
create or replace function public.cr_comment(p_id uuid, p_author text, p_text text, p_device text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_text text := left(trim(coalesce(p_text, '')), 280);
  v_count int;
begin
  if char_length(v_text) < 1 then
    raise exception 'Escreva um comentário.';
  end if;

  select coalesce(jsonb_array_length(comments), 0) into v_count
  from public.posts where id = p_id;

  if v_count is null then
    raise exception 'Reclamação não encontrada.';
  end if;
  if v_count >= 500 then
    raise exception 'Esta reclamação já tem muitos comentários.';
  end if;

  update public.posts
  set comments = comments || jsonb_build_array(
        jsonb_build_object(
          'id', gen_random_uuid()::text,
          'author', left(coalesce(nullif(trim(p_author), ''), 'Morador'), 40),
          'text', v_text,
          'createdAt', (extract(epoch from now()) * 1000)::bigint,
          'official', false
        )
      ),
      updated_at = (extract(epoch from now()) * 1000)::bigint
  where id = p_id;
end;
$$;

-- Apoio: alterna (apoiar/remover) por aparelho e devolve o total real.
drop function if exists public.cr_support(uuid, int);
create or replace function public.cr_support(p_id uuid, p_device text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device text := left(coalesce(p_device, ''), 60);
  v_total int;
  v_liked boolean;
begin
  if v_device = '' then
    raise exception 'Aparelho não identificado.';
  end if;

  if exists (select 1 from public.post_supports where post_id = p_id and device_id = v_device) then
    delete from public.post_supports where post_id = p_id and device_id = v_device;
    update public.posts
      set supports = greatest(0, supports - 1),
          updated_at = (extract(epoch from now()) * 1000)::bigint
      where id = p_id
      returning supports into v_total;
    v_liked := false;
  else
    insert into public.post_supports (post_id, device_id)
    values (p_id, v_device)
    on conflict do nothing;
    update public.posts
      set supports = supports + 1,
          updated_at = (extract(epoch from now()) * 1000)::bigint
      where id = p_id
      returning supports into v_total;
    v_liked := true;
  end if;

  return jsonb_build_object('supports', coalesce(v_total, 0), 'liked', v_liked);
end;
$$;

-- Autor muda o status da própria reclamação.
create or replace function public.cr_own_status(p_id uuid, p_status text, p_device text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_status not in ('aberto', 'analise', 'resolvido') then
    raise exception 'Status inválido.';
  end if;

  update public.posts
  set status = p_status, updated_at = (extract(epoch from now()) * 1000)::bigint
  where id = p_id and device_id = coalesce(p_device, '');

  if not found then
    raise exception 'Você só pode alterar as reclamações feitas neste aparelho.';
  end if;
end;
$$;

-- Autor exclui a própria reclamação.
create or replace function public.cr_own_delete(p_id uuid, p_device text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.posts
  where id = p_id and device_id = coalesce(p_device, '');

  if not found then
    raise exception 'Você só pode excluir as reclamações feitas neste aparelho.';
  end if;
end;
$$;

-- ============================================================
-- ÁREA DE GESTÃO (painel admin, exige login)
-- ============================================================

create or replace function public.cr_is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.role() = 'authenticated', false);
$$;

create or replace function public.cr_admin_list()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if not public.cr_is_admin() then
    raise exception 'Acesso restrito à equipe de gestão.';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'title', p.title,
        'description', p.description,
        'category', p.category,
        'neighborhood', p.neighborhood,
        'address', p.address,
        'status', p.status,
        'createdAt', p.created_at,
        'supports', p.supports,
        'comments', p.comments,
        'media', p.media,
        'author', p.author,
        'anonymous', p.anonymous,
        'secretaria', p.secretaria,
        'encaminhadoPara', p.encaminhado_para,
        'encaminhadoEm', p.encaminhado_em,
        'officialReply', p.official_reply,
        'adminNote', p.admin_note
      )
      order by p.created_at desc
    ),
    '[]'::jsonb
  ) into v_result
  from public.posts p;

  return v_result;
end;
$$;

-- Atualiza status, secretaria, encaminhamento e anotação interna.
create or replace function public.cr_admin_update(
  p_id uuid,
  p_status text default null,
  p_secretaria text default null,
  p_encaminhado text default null,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.cr_is_admin() then
    raise exception 'Acesso restrito à equipe de gestão.';
  end if;
  if p_status is not null and p_status not in ('aberto', 'analise', 'resolvido') then
    raise exception 'Status inválido.';
  end if;

  update public.posts
  set status = coalesce(p_status, status),
      secretaria = coalesce(p_secretaria, secretaria),
      encaminhado_para = coalesce(p_encaminhado, encaminhado_para),
      encaminhado_em = case
        when p_encaminhado is not null and length(trim(p_encaminhado)) > 0
          then (extract(epoch from now()) * 1000)::bigint
        else encaminhado_em
      end,
      admin_note = coalesce(p_note, admin_note),
      updated_at = (extract(epoch from now()) * 1000)::bigint
  where id = p_id;
end;
$$;

-- Resposta oficial (aparece destacada na reclamação).
create or replace function public.cr_admin_reply(p_id uuid, p_text text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_text text := left(trim(coalesce(p_text, '')), 1200);
begin
  if not public.cr_is_admin() then
    raise exception 'Acesso restrito à equipe de gestão.';
  end if;
  if char_length(v_text) < 2 then
    raise exception 'Escreva a resposta oficial.';
  end if;

  update public.posts
  set comments = comments || jsonb_build_array(
        jsonb_build_object(
          'id', gen_random_uuid()::text,
          'author', 'Caçapava Resolve',
          'text', v_text,
          'createdAt', (extract(epoch from now()) * 1000)::bigint,
          'official', true
        )
      ),
      official_reply = v_text,
      updated_at = (extract(epoch from now()) * 1000)::bigint
  where id = p_id;
end;
$$;

create or replace function public.cr_admin_delete(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.cr_is_admin() then
    raise exception 'Acesso restrito à equipe de gestão.';
  end if;
  delete from public.posts where id = p_id;
end;
$$;

-- ============================================================
-- Permissões
-- ============================================================

grant execute on function public.cr_list(text) to anon, authenticated;
grant execute on function public.cr_create(jsonb, text) to anon, authenticated;
grant execute on function public.cr_comment(uuid, text, text, text) to anon, authenticated;
grant execute on function public.cr_support(uuid, text) to anon, authenticated;
grant execute on function public.cr_own_status(uuid, text, text) to anon, authenticated;
grant execute on function public.cr_own_delete(uuid, text) to anon, authenticated;

grant execute on function public.cr_is_admin() to authenticated;
grant execute on function public.cr_admin_list() to authenticated;
grant execute on function public.cr_admin_update(uuid, text, text, text, text) to authenticated;
grant execute on function public.cr_admin_reply(uuid, text) to authenticated;
grant execute on function public.cr_admin_delete(uuid) to authenticated;

-- ============================================================
-- Fotos e vídeos (Storage)
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'midias', 'midias', true, 52428800,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/quicktime','video/webm']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 52428800;

drop policy if exists "midias leitura publica" on storage.objects;
create policy "midias leitura publica"
  on storage.objects for select
  using (bucket_id = 'midias');

drop policy if exists "midias envio publico" on storage.objects;
create policy "midias envio publico"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'midias' and (storage.foldername(name))[1] is not null);
