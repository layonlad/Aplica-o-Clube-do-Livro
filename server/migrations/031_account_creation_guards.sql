-- Requests authenticated just before erasure cannot recreate owned objects.
DO $guards$
DECLARE item text; parts text[];
BEGIN
 FOREACH item IN ARRAY ARRAY[
 'clubs:owner_user_id','invites:created_by','reports:reporter_id','chat_reports:reporter',
 'club_join_requests:user_id','event_attendees:user_id','album_media:added_by',
 'album_participant_tags:proposed_by','saved_posts:user_id','forum_topic_likes:user_id',
 'literary_follows:user_id','legal_acceptances:user_id','notification_settings:user_id',
 'external_reading_progress:user_id','imported_reading_annotations:user_id','reading_export_attempts:user_id'
 ] LOOP
  parts := string_to_array(item,':');
  EXECUTE format('CREATE TRIGGER account_creation_guard BEFORE INSERT ON %I FOR EACH ROW EXECUTE FUNCTION reject_deleted_account_write(%L)',parts[1],parts[2]);
 END LOOP;
END $guards$;
