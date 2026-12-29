drop policy if exists "school_board_attachments_delete_own"
  on public.board_post_attachments;

create policy "school_board_attachments_delete_own_pending"
  on public.board_post_attachments for delete to authenticated
  using (
    owner_id = (select auth.uid())
    and exists (
      select 1
      from public.board_posts p
      where p.id = board_post_attachments.post_id
        and p.author_id = (select auth.uid())
        and p.status = 'pending_review'
    )
  );

drop policy if exists "school_board_storage_delete_own"
  on storage.objects;

create policy "school_board_storage_delete_own_pending"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'school-board-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.board_posts p
      where p.id::text = (storage.foldername(name))[2]
        and p.author_id = (select auth.uid())
        and p.status = 'pending_review'
    )
  );
