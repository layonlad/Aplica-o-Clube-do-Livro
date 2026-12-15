CREATE FUNCTION reject_deleted_account_write() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE account uuid;
BEGIN
 IF TG_OP='UPDATE' AND ((to_jsonb(NEW)->>'deleted_at') IS NOT NULL OR (to_jsonb(NEW)->>'state') IN ('deleted','purged')) THEN RETURN NEW; END IF;
 account := (to_jsonb(NEW)->>TG_ARGV[0])::uuid;
 IF account IS NOT NULL THEN
  PERFORM 1 FROM users WHERE id=account AND deleted_at IS NULL FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Account deleted' USING ERRCODE='28000'; END IF;
 END IF;
 RETURN NEW;
END $$;
DO $guards$
DECLARE item text; parts text[];
BEGIN
 FOREACH item IN ARRAY ARRAY[
 'social_posts:author_user_id','post_comments:author_user_id','forum_topics:author_user_id',
 'forum_replies:author_user_id','media_objects:owner_user_id','private_book_files:owner_user_id',
 'photo_uploads:owner_user_id','personal_workspaces:user_id','club_reading_states:user_id',
 'profiles:user_id','push_subscriptions:user_id','club_albums:created_by','club_events:created_by',
 'club_book_files:uploaded_by','post_likes:user_id','comment_likes:user_id','post_poll_votes:user_id',
 'follows:follower_id','follow_requests:requester_id','chat_messages:author_id','chat_reactions:user_id'
 ] LOOP
  parts := string_to_array(item,':');
  EXECUTE format('CREATE TRIGGER account_write_guard BEFORE INSERT OR UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION reject_deleted_account_write(%L)',parts[1],parts[2]);
 END LOOP;
END $guards$;
CREATE FUNCTION reject_deleted_auth_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext(NEW.firebase_uid));
 IF EXISTS(SELECT 1 FROM deleted_auth_identities WHERE uid_hash=encode(sha256(convert_to(NEW.firebase_uid,'UTF8')),'hex')) THEN
  RAISE EXCEPTION 'Account deleted' USING ERRCODE='28000';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER deleted_identity_guard BEFORE INSERT OR UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION reject_deleted_auth_identity();
