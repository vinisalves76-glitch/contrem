begin;

-- New foreign keys briefly need a lock on academy_members. Give way to regular Academy traffic.
set local lock_timeout = '2s';
set local statement_timeout = '15s';

create table academy_private.social_entries (
  id uuid primary key,
  author_id uuid references public.academy_members(id) on delete set null,
  kind text not null check (kind in ('post', 'topic')),
  course_id text,
  course_name text,
  title text,
  category text,
  body text not null,
  photo_alt text,
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  check (char_length(body) between 1 and 2000),
  check (photo_alt is null or char_length(photo_alt) <= 140),
  check (case when kind = 'post'
    then course_id is null and course_name is null and title is null and category is null and not resolved
    else title is not null and char_length(title) between 1 and 110 and photo_alt is null
      and case when course_id is null then course_name is null and category is not null
        else course_name is not null and category is null end
  end)
);

create table academy_private.social_replies (
  id uuid primary key,
  entry_id uuid not null references academy_private.social_entries(id) on delete cascade,
  author_id uuid references public.academy_members(id) on delete set null,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table academy_private.social_likes (
  entry_id uuid not null references academy_private.social_entries(id) on delete cascade,
  member_id uuid not null references public.academy_members(id) on delete cascade,
  primary key (entry_id, member_id)
);

-- Keep small JPEGs out of the feed query and remove them in the same transaction as the post.
create table academy_private.social_photos (
  entry_id uuid primary key references academy_private.social_entries(id) on delete cascade,
  jpeg bytea not null check (octet_length(jpeg) between 5 and 262144)
);

create index social_entries_by_scope on academy_private.social_entries (kind, course_id, created_at desc, id desc);
create index social_entries_by_kind on academy_private.social_entries (kind, created_at desc, id desc);
create index social_entries_by_author on academy_private.social_entries (author_id);
create index social_replies_by_entry on academy_private.social_replies (entry_id, created_at desc, id desc);
create index social_replies_by_author on academy_private.social_replies (author_id);
create index social_likes_by_member on academy_private.social_likes (member_id);

alter table academy_private.social_entries enable row level security;
alter table academy_private.social_replies enable row level security;
alter table academy_private.social_likes enable row level security;
alter table academy_private.social_photos enable row level security;

revoke all on table academy_private.social_entries, academy_private.social_replies,
  academy_private.social_likes, academy_private.social_photos from public, anon, authenticated;

-- Match the granted, published standalone courses in academy_my_catalog without projecting lesson data.
create function academy_private.social_course_name(p_member uuid, p_course text)
returns text language sql stable set search_path = '' as $$
  select left(coalesce(nullif(course->>'name', ''), 'Curso'), 180)
  from public.academy_course_access a
  join public.academy_catalog c on c.id = 'main'
  cross join lateral jsonb_array_elements(c.courses) as items(course)
  where a.member_id = p_member and a.course_id = p_course
    and course->>'id' = a.course_id and course->>'status' = 'published'
  limit 1
$$;

create function academy_private.social_search_text(p_text text)
returns text language sql immutable strict set search_path = '' as $$
  select translate(lower(p_text), 'áàãâäéèêëíìîïóòõôöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')
$$;

create function academy_private.social_entry_json(p_entry academy_private.social_entries, p_member uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_entry.id, 'title', p_entry.title, 'category', p_entry.category, 'text', p_entry.body,
    'courseName', p_entry.course_name, 'resolved', p_entry.resolved, 'createdAt', p_entry.created_at,
    'author', jsonb_build_object('name', coalesce(
      (select nullif(m.display_name, '') from public.academy_members m where m.id = p_entry.author_id), 'Aluno')),
    'owned', coalesce(p_entry.author_id = p_member, false),
    'hasPhoto', p_entry.photo_alt is not null, 'alt', p_entry.photo_alt,
    'replyCount', (select count(*) from academy_private.social_replies r where r.entry_id = p_entry.id),
    'likes', (select count(*) from academy_private.social_likes l where l.entry_id = p_entry.id),
    'liked', exists(select 1 from academy_private.social_likes l
      where l.entry_id = p_entry.id and l.member_id = p_member)
  )
$$;

create function academy_private.social_request(p_action text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  member public.academy_members%rowtype;
  entry academy_private.social_entries%rowtype;
  entry_kind text;
  entry_key uuid;
  reply_key uuid;
  course_key text;
  course_label text;
  category_name text;
  message_text text;
  title_text text;
  photo_text text;
  photo_bytes bytea;
  photo_alt_text text;
  search_text text;
  cursor_time timestamptz;
  cursor_id uuid;
  flag boolean;
  moderation boolean;
  result jsonb;
  categories constant text[] := array['Motores diesel', 'Hidráulica', 'Elétrica', 'Manutenção e segurança', 'Assuntos gerais'];
begin
  select * into member from public.academy_members m where m.user_id = auth.uid() and m.active;
  if not found then
    raise exception 'Sua conta precisa ter acesso ativo à CONTREM Academia.' using errcode = '42501';
  end if;

  if jsonb_typeof(p_payload) is distinct from 'object'
    or coalesce(p_action, '') not in ('list', 'detail', 'photo', 'create', 'reply', 'like', 'resolve', 'remove') then
    raise exception 'Operação inválida.' using errcode = '22023';
  end if;

  moderation := p_action = 'remove' or coalesce(p_payload->'moderation' = 'true'::jsonb, false);
  if moderation then
    if not academy_private.is_admin() or p_action not in ('list', 'detail', 'photo', 'remove') then
      raise exception 'Somente o ADM Master pode moderar.' using errcode = '42501';
    end if;
  elsif member.role <> 'student' then
    raise exception 'Área disponível para alunos ativos.' using errcode = '42501';
  end if;

  if p_action in ('list', 'detail') and p_payload ? 'cursor' then
    cursor_id := (p_payload #>> '{cursor,id}')::uuid;
    cursor_time := (p_payload #>> '{cursor,createdAt}')::timestamptz;
    if cursor_id is null or cursor_time is null or not isfinite(cursor_time) then
      raise exception 'Página inválida.' using errcode = '22023';
    end if;
  end if;

  if p_action in ('list', 'create') then
    entry_kind := p_payload->>'kind';
    course_key := nullif(p_payload->>'courseId', '');
    category_name := nullif(p_payload->>'category', '');
    if coalesce(entry_kind, '') not in ('post', 'topic')
      or (course_key is not null and (moderation or entry_kind <> 'topic' or char_length(course_key) > 160))
      or (category_name is not null and not (category_name = any(categories))) then
      raise exception 'Fórum ou categoria inválida.' using errcode = '22023';
    end if;
    if course_key is not null then
      course_label := academy_private.social_course_name(member.id, course_key);
      if course_label is null then
        raise exception 'Este fórum exige matrícula ativa em um curso publicado.' using errcode = '42501';
      end if;
    end if;
  end if;

  if p_action = 'list' then
    search_text := academy_private.social_search_text(btrim(coalesce(p_payload->>'query', '')));
    if char_length(search_text) > 110 then
      raise exception 'Use até 110 caracteres na busca.' using errcode = '22023';
    end if;

    with page as materialized (
      select e as item, e.created_at, e.id
      from academy_private.social_entries e
      where e.kind = entry_kind
        and (moderation or (course_key is null and e.course_id is null) or e.course_id = course_key)
        and (category_name is null or e.category = category_name)
        and (cursor_id is null or (e.created_at, e.id) < (cursor_time, cursor_id))
        and (search_text = '' or strpos(academy_private.social_search_text(
          coalesce(e.title, '') || ' ' || e.body || ' ' || coalesce(e.category, '') || ' ' || coalesce(e.course_name, '')
        ), search_text) > 0)
      order by e.created_at desc, e.id desc
      limit 21
    )
    select jsonb_build_object(
      'items', (select coalesce(jsonb_agg(academy_private.social_entry_json(item, member.id)
        order by created_at desc, id desc), '[]'::jsonb)
        from (select * from page order by created_at desc, id desc limit 20) shown),
      'hasMore', (select count(*) > 20 from page)
    ) into result;
    return result;
  end if;

  entry_key := (p_payload->>'id')::uuid;
  if entry_key is null then
    raise exception 'Selecione um tópico ou uma publicação.' using errcode = '22023';
  end if;

  if p_action = 'create' then
    message_text := btrim(coalesce(p_payload->>'text', ''), E' \t\r\n');
    title_text := nullif(btrim(coalesce(p_payload->>'title', ''), E' \t\r\n'), '');
    photo_text := p_payload->>'photo';
    if message_text = '' or char_length(message_text) > (case when entry_kind = 'post' then 1600 else 2000 end) then
      raise exception 'Verifique o tamanho da sua mensagem.' using errcode = '22023';
    end if;
    if entry_kind = 'topic' and (title_text is null or char_length(title_text) > 110
      or (course_key is null) <> (category_name is not null) or photo_text is not null) then
      raise exception 'Informe o título e a categoria, quando houver.' using errcode = '22023';
    end if;
    if entry_kind = 'post' and (title_text is not null or category_name is not null) then
      raise exception 'Publicação inválida.' using errcode = '22023';
    end if;

    if photo_text is not null then
      if char_length(photo_text) > 349528 or photo_text !~ '^[A-Za-z0-9+/]+={0,2}$' then
        raise exception 'A foto precisa estar em JPEG com até 256 KB.' using errcode = '22023';
      end if;
      photo_bytes := decode(photo_text, 'base64');
      if octet_length(photo_bytes) not between 5 and 262144
        or substring(photo_bytes from 1 for 3) <> decode('ffd8ff', 'hex')
        or substring(photo_bytes from octet_length(photo_bytes)-1 for 2) <> decode('ffd9', 'hex') then
        raise exception 'A foto precisa estar em JPEG com até 256 KB.' using errcode = '22023';
      end if;
      photo_alt_text := left(btrim(coalesce(p_payload->>'alt', '')), 140);
    end if;

    insert into academy_private.social_entries (id, author_id, kind, course_id, course_name, title, category, body, photo_alt)
    values (entry_key, member.id, entry_kind, course_key, course_label, title_text, category_name, message_text, photo_alt_text)
    on conflict (id) do nothing;
    if found then
      if photo_bytes is not null then
        insert into academy_private.social_photos (entry_id, jpeg) values (entry_key, photo_bytes);
      end if;
    elsif not exists(select 1 from academy_private.social_entries e
      where e.id = entry_key and e.author_id = member.id and e.kind = entry_kind
        and e.course_id is not distinct from course_key and e.title is not distinct from title_text
        and e.category is not distinct from category_name and e.body = message_text
        and e.photo_alt is not distinct from photo_alt_text
        and (select p.jpeg from academy_private.social_photos p where p.entry_id = e.id) is not distinct from photo_bytes) then
      raise exception 'O conteúdo já foi alterado. Recarregue a área e tente novamente.' using errcode = '22023';
    end if;
    return jsonb_build_object('id', entry_key);
  end if;

  select * into entry from academy_private.social_entries e where e.id = entry_key;
  if not found then
    if p_action = 'remove' then
      return jsonb_build_object('removed', true);
    end if;
    raise exception 'Este conteúdo não está mais disponível.' using errcode = 'P0002';
  end if;
  if not moderation and entry.course_id is not null
      and academy_private.social_course_name(member.id, entry.course_id) is null then
    raise exception 'Este conteúdo não está mais disponível.' using errcode = 'P0002';
  end if;

  case p_action
    when 'detail' then
      with page as materialized (
        select r.id, r.body, r.created_at, r.author_id
        from academy_private.social_replies r
        where r.entry_id = entry_key and (cursor_id is null or (r.created_at, r.id) < (cursor_time, cursor_id))
        order by r.created_at desc, r.id desc
        limit 31
      )
      select jsonb_build_object(
        'entry', academy_private.social_entry_json(entry, member.id),
        'items', (select coalesce(jsonb_agg(jsonb_build_object(
            'id', r.id, 'text', r.body, 'createdAt', r.created_at,
            'author', jsonb_build_object('name', coalesce(nullif(m.display_name, ''), 'Aluno'))
          ) order by r.created_at desc, r.id desc), '[]'::jsonb)
          from (select * from page order by created_at desc, id desc limit 30) r
          left join public.academy_members m on m.id = r.author_id),
        'hasMore', (select count(*) > 30 from page)
      ) into result;
      return result;
    when 'photo' then
      return jsonb_build_object('photo', (
        select replace(encode(p.jpeg, 'base64'), E'\n', '') from academy_private.social_photos p where p.entry_id = entry_key
      ));
    when 'reply' then
      reply_key := (p_payload->>'replyId')::uuid;
      message_text := btrim(coalesce(p_payload->>'text', ''), E' \t\r\n');
      if reply_key is null or char_length(message_text) not between 1 and 1000 then
        raise exception 'Escreva uma mensagem de até 1.000 caracteres.' using errcode = '22023';
      end if;
      insert into academy_private.social_replies (id, entry_id, author_id, body)
      values (reply_key, entry_key, member.id, message_text)
      on conflict (id) do nothing;
      if not found and not exists(select 1 from academy_private.social_replies r
        where r.id = reply_key and r.entry_id = entry_key and r.author_id = member.id and r.body = message_text) then
        raise exception 'A mensagem já foi alterada. Recarregue a área e tente novamente.' using errcode = '22023';
      end if;
      return jsonb_build_object('id', reply_key);
    when 'like' then
      if entry.kind <> 'post' or jsonb_typeof(p_payload->'liked') is distinct from 'boolean' then
        raise exception 'Curtida inválida.' using errcode = '22023';
      end if;
      flag := (p_payload->>'liked')::boolean;
      if flag then
        insert into academy_private.social_likes (entry_id, member_id) values (entry_key, member.id)
        on conflict do nothing;
      else
        delete from academy_private.social_likes l where l.entry_id = entry_key and l.member_id = member.id;
      end if;
      return jsonb_build_object('liked', flag, 'likes',
        (select count(*) from academy_private.social_likes l where l.entry_id = entry_key));
    when 'resolve' then
      if entry.kind <> 'topic' or entry.author_id is distinct from member.id then
        raise exception 'Somente o autor pode resolver ou reabrir o tópico.' using errcode = '42501';
      end if;
      if jsonb_typeof(p_payload->'resolved') is distinct from 'boolean' then
        raise exception 'Situação do tópico inválida.' using errcode = '22023';
      end if;
      flag := (p_payload->>'resolved')::boolean;
      update academy_private.social_entries set resolved = flag where id = entry_key;
      return jsonb_build_object('resolved', flag);
    when 'remove' then
      reply_key := (p_payload->>'replyId')::uuid;
      if reply_key is not null then
        delete from academy_private.social_replies r where r.entry_id = entry_key and r.id = reply_key;
      else
        delete from academy_private.social_entries e where e.id = entry_key;
      end if;
      return jsonb_build_object('removed', true);
  end case;
end
$$;

-- Only the invoker wrapper is exposed through the Data API. The private function checks the session per request.
create function public.academy_social(p_action text, p_payload jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path = '' as $$
  select academy_private.social_request(p_action, p_payload)
$$;

revoke all on function academy_private.social_course_name(uuid, text), academy_private.social_search_text(text),
  academy_private.social_entry_json(academy_private.social_entries, uuid),
  academy_private.social_request(text, jsonb), public.academy_social(text, jsonb)
  from public, anon, authenticated;
grant execute on function academy_private.social_request(text, jsonb), public.academy_social(text, jsonb)
  to authenticated;

commit;
