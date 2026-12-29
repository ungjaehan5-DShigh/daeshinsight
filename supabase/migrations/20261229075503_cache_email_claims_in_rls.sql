-- Evaluate the JWT once per statement instead of once per row in RLS checks.
drop policy if exists "school_board_posts_read_approved_or_own" on public.board_posts;
create policy "school_board_posts_read_approved_or_own"
  on public.board_posts for select to authenticated
  using (
    lower(split_part(coalesce((select auth.jwt()) ->> 'email', ''), '@', 2)) = 'dshs.kr'
    and (status = 'approved' or author_id = (select auth.uid()))
  );

drop policy if exists "school_board_posts_insert_own_pending" on public.board_posts;
create policy "school_board_posts_insert_own_pending"
  on public.board_posts for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and status = 'pending_review'
    and lower(split_part(coalesce((select auth.jwt()) ->> 'email', ''), '@', 2)) = 'dshs.kr'
  );

drop policy if exists "school_board_posts_update_own_pending" on public.board_posts;
create policy "school_board_posts_update_own_pending"
  on public.board_posts for update to authenticated
  using (
    author_id = (select auth.uid())
    and status = 'pending_review'
    and lower(split_part(coalesce((select auth.jwt()) ->> 'email', ''), '@', 2)) = 'dshs.kr'
  )
  with check (
    author_id = (select auth.uid())
    and status = 'pending_review'
    and lower(split_part(coalesce((select auth.jwt()) ->> 'email', ''), '@', 2)) = 'dshs.kr'
  );

drop policy if exists "school_board_attachments_read_approved_or_own" on public.board_post_attachments;
create policy "school_board_attachments_read_approved_or_own"
  on public.board_post_attachments for select to authenticated
  using (
    lower(split_part(coalesce((select auth.jwt()) ->> 'email', ''), '@', 2)) = 'dshs.kr'
    and exists (
      select 1
      from public.board_posts p
      where p.id = board_post_attachments.post_id
        and (p.status = 'approved' or p.author_id = (select auth.uid()))
    )
  );

drop policy if exists "school_board_attachments_insert_own_pending" on public.board_post_attachments;
create policy "school_board_attachments_insert_own_pending"
  on public.board_post_attachments for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and bucket_id = 'school-board-attachments'
    and (storage.foldername(object_path))[1] = (select auth.uid())::text
    and (storage.foldername(object_path))[2] = post_id::text
    and lower(split_part(coalesce((select auth.jwt()) ->> 'email', ''), '@', 2)) = 'dshs.kr'
    and exists (
      select 1
      from public.board_posts p
      where p.id = board_post_attachments.post_id
        and p.author_id = (select auth.uid())
        and p.status = 'pending_review'
    )
  );

drop policy if exists "school_board_storage_upload_own_pending" on storage.objects;
create policy "school_board_storage_upload_own_pending"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'school-board-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and lower(split_part(coalesce((select auth.jwt()) ->> 'email', ''), '@', 2)) = 'dshs.kr'
    and exists (
      select 1
      from public.board_posts p
      where p.id::text = (storage.foldername(name))[2]
        and p.author_id = (select auth.uid())
        and p.status = 'pending_review'
    )
  );

drop policy if exists "school_board_storage_read_approved_or_own" on storage.objects;
create policy "school_board_storage_read_approved_or_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'school-board-attachments'
    and lower(split_part(coalesce((select auth.jwt()) ->> 'email', ''), '@', 2)) = 'dshs.kr'
    and exists (
      select 1
      from public.board_posts p
      where p.id::text = (storage.foldername(name))[2]
        and (p.status = 'approved' or p.author_id = (select auth.uid()))
    )
  );
