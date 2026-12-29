-- Private attachments and pending posts for the school board.
-- Only authenticated users whose verified email is @dshs.kr can use these tables.

create table public.board_posts (
  id uuid primary key default gen_random_uuid(),
  board text not null check (board in ('contest', 'exam', 'info')),
  author_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending_review'
    check (status in ('pending_review', 'approved', 'rejected')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index board_posts_board_status_created_idx
  on public.board_posts (board, status, created_at desc);

create table public.board_post_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.board_posts (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  bucket_id text not null default 'school-board-attachments'
    check (bucket_id = 'school-board-attachments'),
  object_path text not null unique,
  file_name text not null,
  content_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 20971520),
  created_at timestamptz not null default now()
);

create index board_post_attachments_post_idx
  on public.board_post_attachments (post_id, created_at);

alter table public.board_posts enable row level security;
alter table public.board_post_attachments enable row level security;

revoke all on public.board_posts from anon, public;
revoke all on public.board_post_attachments from anon, public;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.board_posts to authenticated;
grant select, insert, delete on public.board_post_attachments to authenticated;

create policy "school_board_posts_read_approved_or_own"
  on public.board_posts for select to authenticated
  using (
    lower(split_part(coalesce((select auth.jwt() ->> 'email'), ''), '@', 2)) = 'dshs.kr'
    and (status = 'approved' or author_id = (select auth.uid()))
  );

create policy "school_board_posts_insert_own_pending"
  on public.board_posts for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and status = 'pending_review'
    and lower(split_part(coalesce((select auth.jwt() ->> 'email'), ''), '@', 2)) = 'dshs.kr'
  );

create policy "school_board_posts_update_own_pending"
  on public.board_posts for update to authenticated
  using (
    author_id = (select auth.uid())
    and status = 'pending_review'
    and lower(split_part(coalesce((select auth.jwt() ->> 'email'), ''), '@', 2)) = 'dshs.kr'
  )
  with check (
    author_id = (select auth.uid())
    and status = 'pending_review'
    and lower(split_part(coalesce((select auth.jwt() ->> 'email'), ''), '@', 2)) = 'dshs.kr'
  );

create policy "school_board_posts_delete_own_pending"
  on public.board_posts for delete to authenticated
  using (author_id = (select auth.uid()) and status = 'pending_review');

create policy "school_board_attachments_read_approved_or_own"
  on public.board_post_attachments for select to authenticated
  using (
    lower(split_part(coalesce((select auth.jwt() ->> 'email'), ''), '@', 2)) = 'dshs.kr'
    and exists (
      select 1
      from public.board_posts p
      where p.id = board_post_attachments.post_id
        and (p.status = 'approved' or p.author_id = (select auth.uid()))
    )
  );

create policy "school_board_attachments_insert_own_pending"
  on public.board_post_attachments for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and bucket_id = 'school-board-attachments'
    and (storage.foldername(object_path))[1] = (select auth.uid())::text
    and (storage.foldername(object_path))[2] = post_id::text
    and lower(split_part(coalesce((select auth.jwt() ->> 'email'), ''), '@', 2)) = 'dshs.kr'
    and exists (
      select 1
      from public.board_posts p
      where p.id = board_post_attachments.post_id
        and p.author_id = (select auth.uid())
        and p.status = 'pending_review'
    )
  );

create policy "school_board_attachments_delete_own"
  on public.board_post_attachments for delete to authenticated
  using (owner_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'school-board-attachments',
  'school-board-attachments',
  false,
  20971520,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do update
set name = excluded.name,
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "school_board_storage_upload_own_pending"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'school-board-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and lower(split_part(coalesce((select auth.jwt() ->> 'email'), ''), '@', 2)) = 'dshs.kr'
    and exists (
      select 1
      from public.board_posts p
      where p.id::text = (storage.foldername(name))[2]
        and p.author_id = (select auth.uid())
        and p.status = 'pending_review'
    )
  );

create policy "school_board_storage_read_approved_or_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'school-board-attachments'
    and lower(split_part(coalesce((select auth.jwt() ->> 'email'), ''), '@', 2)) = 'dshs.kr'
    and exists (
      select 1
      from public.board_posts p
      where p.id::text = (storage.foldername(name))[2]
        and (p.status = 'approved' or p.author_id = (select auth.uid()))
    )
  );

create policy "school_board_storage_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'school-board-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.board_posts p
      where p.id::text = (storage.foldername(name))[2]
        and p.author_id = (select auth.uid())
    )
  );
