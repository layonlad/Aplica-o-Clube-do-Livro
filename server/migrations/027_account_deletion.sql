CREATE FUNCTION scrub_account_json(value jsonb, who text) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE result jsonb;
BEGIN
 IF jsonb_typeof(value)='object' THEN
  IF EXISTS(SELECT 1 FROM jsonb_each_text(value) fields WHERE fields.key IN ('by','authorId','authorUserId','createdBy','userId','addedBy') AND fields.value=who) THEN RETURN 'null'; END IF;
  SELECT COALESCE(jsonb_object_agg(key,scrub_account_json(item,who)),'{}') INTO result FROM jsonb_each(value) entries(key,item) WHERE key<>who;
  RETURN result;
 ELSIF jsonb_typeof(value)='array' THEN
  SELECT COALESCE(jsonb_agg(clean ORDER BY ordinal) FILTER(WHERE clean<>'null'::jsonb),'[]') INTO result
  FROM (SELECT scrub_account_json(item,who) clean,ordinal FROM jsonb_array_elements(value) WITH ORDINALITY entries(item,ordinal)) cleaned;
  RETURN result;
 ELSIF value=to_jsonb(who) THEN RETURN 'null';
 END IF;
 RETURN value;
END $$;
REVOKE ALL ON FUNCTION scrub_account_json(jsonb,text) FROM PUBLIC;
CREATE TABLE account_deletions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), uid text NOT NULL UNIQUE,
 user_id uuid NOT NULL UNIQUE REFERENCES users(id), object_keys text[] NOT NULL DEFAULT '{}',
 chat_paths text[] NOT NULL DEFAULT '{}', requested_at timestamptz NOT NULL DEFAULT now(),
 retry_after timestamptz NOT NULL DEFAULT now(), replay_until timestamptz NOT NULL DEFAULT now(),
 attempts integer NOT NULL DEFAULT 0, auth_deleted boolean NOT NULL DEFAULT false
);
CREATE TABLE deleted_auth_identities (uid_hash text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE users ADD COLUMN deleted_at timestamptz;
REVOKE ALL ON account_deletions,deleted_auth_identities FROM PUBLIC;

DO $install$ BEGIN EXECUTE format($ddl$
CREATE FUNCTION erase_account(who uuid, firebase text, fingerprint text, transfer_admin boolean DEFAULT true)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=%I,pg_temp AS $fn$
DECLARE job uuid; club uuid; successor uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext(firebase));
 PERFORM 1 FROM users WHERE id=who AND firebase_uid=firebase FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Account unavailable'; END IF;
 SELECT id INTO job FROM account_deletions WHERE user_id=who;
 IF job IS NOT NULL THEN RETURN job; END IF;
 INSERT INTO deleted_auth_identities(uid_hash) VALUES(fingerprint) ON CONFLICT DO NOTHING;
 INSERT INTO account_deletions(uid,user_id,object_keys,chat_paths,replay_until)
 SELECT firebase,who,
 ARRAY(SELECT DISTINCT key FROM (
 SELECT object_key AS key FROM media_objects WHERE owner_user_id=who
 UNION ALL SELECT thumbnail_key FROM media_objects WHERE owner_user_id=who
 UNION ALL SELECT feed_key FROM media_objects WHERE owner_user_id=who
 UNION ALL SELECT object_key FROM private_book_files WHERE owner_user_id=who
 UNION ALL SELECT object_key FROM club_book_files WHERE uploaded_by=who
 UNION ALL SELECT object_key FROM photo_uploads WHERE owner_user_id=who) keys WHERE key IS NOT NULL),
 ARRAY(SELECT 'clubs/'||club_id||'/messages/'||id FROM chat_messages WHERE author_id=who),
 GREATEST(now(),COALESCE((SELECT max(expires_at)+interval '15 minutes' FROM photo_uploads WHERE owner_user_id=who),now()))
 RETURNING id INTO job;
 FOR club IN SELECT id FROM clubs WHERE owner_user_id=who AND deleted_at IS NULL ORDER BY id FOR UPDATE LOOP
  successor := NULL;
  IF transfer_admin THEN
   SELECT user_id INTO successor FROM club_memberships WHERE club_id=club AND user_id<>who AND role='admin' AND status='active' ORDER BY joined_at,user_id LIMIT 1 FOR UPDATE;
  END IF;
  IF successor IS NOT NULL THEN
   UPDATE club_memberships SET role='member' WHERE club_id=club AND user_id=who;
   UPDATE club_memberships SET role='owner' WHERE club_id=club AND user_id=successor;
   UPDATE clubs SET owner_user_id=successor WHERE id=club;
  ELSE
   UPDATE clubs SET deleted_at=now() WHERE id=club;
   UPDATE club_memberships SET status='removed',removed_at=now() WHERE club_id=club;
   UPDATE invites SET revoked_at=COALESCE(revoked_at,now()) WHERE club_id=club;
  END IF;
 END LOOP;
 UPDATE club_memberships SET status='removed',removed_at=COALESCE(removed_at,now()),role='member' WHERE user_id=who;
 UPDATE invites SET revoked_at=COALESCE(revoked_at,now()),email=NULL WHERE created_by=who OR lower(email)=(SELECT lower(email) FROM users WHERE id=who);
 DELETE FROM personal_workspaces WHERE user_id=who;
 UPDATE club_workspaces SET state=scrub_account_json(state,who::text),version=version+1
 WHERE club_id IN(SELECT club_id FROM club_memberships WHERE user_id=who) AND strpos(state::text,who::text)>0;
 UPDATE forum_legacy_checkpoints SET topics=scrub_account_json(topics,who::text)
 WHERE club_id IN(SELECT club_id FROM club_memberships WHERE user_id=who) AND strpos(topics::text,who::text)>0;
 UPDATE event_legacy_checkpoints SET events=scrub_account_json(events,who::text)
 WHERE club_id IN(SELECT club_id FROM club_memberships WHERE user_id=who) AND strpos(events::text,who::text)>0;
 DELETE FROM club_reading_states WHERE user_id=who;
 DELETE FROM profiles WHERE user_id=who;
 DELETE FROM external_reading_progress WHERE user_id=who;
 DELETE FROM imported_reading_annotations WHERE user_id=who;
 DELETE FROM reading_export_attempts WHERE user_id=who;
 DELETE FROM notification_settings WHERE user_id=who;
 DELETE FROM notifications WHERE recipient_id=who OR actor_id=who;
 DELETE FROM push_subscriptions WHERE user_id=who;
 DELETE FROM club_post_notices WHERE actor_id=who;
 DELETE FROM follows WHERE follower_id=who OR followed_id=who;
 DELETE FROM follow_requests WHERE requester_id=who OR target_id=who;
 DELETE FROM user_blocks WHERE blocker_id=who OR blocked_id=who;
 DELETE FROM saved_posts WHERE user_id=who;
 DELETE FROM post_likes WHERE user_id=who;
 DELETE FROM comment_likes WHERE user_id=who;
 DELETE FROM post_poll_votes WHERE user_id=who;
 DELETE FROM forum_topic_likes WHERE user_id=who;
 DELETE FROM post_mentions WHERE user_id=who;
 DELETE FROM comment_mentions WHERE user_id=who;
 DELETE FROM album_participant_tags WHERE user_id=who OR proposed_by=who;
 DELETE FROM chat_members WHERE user_id=who;
 DELETE FROM chat_reactions WHERE user_id=who;
 UPDATE chat_reports SET reason='Registro anonimizado' WHERE reporter=who;
 UPDATE reports SET reason='Registro anonimizado' WHERE reporter_id=who;
 UPDATE moderation_actions SET reason='Registro anonimizado' WHERE actor_id=who;
 UPDATE post_poll_options SET label='Opção removida' WHERE post_id IN(SELECT id FROM social_posts WHERE author_user_id=who);
 DELETE FROM post_tags WHERE post_id IN(SELECT id FROM social_posts WHERE author_user_id=who);
 UPDATE club_join_requests SET message='',status='cancelled',reviewed_at=now() WHERE user_id=who;
 DELETE FROM event_attendees WHERE user_id=who;
 DELETE FROM literary_follows WHERE user_id=who;
 DELETE FROM legal_acceptances WHERE user_id=who;
 UPDATE chat_messages SET deleted=true,pinned=false,chapter='' WHERE author_id=who;
 UPDATE social_posts SET deleted_at=COALESCE(deleted_at,now()),body='Publicação removida',quote='',source='',book_title='',book_author='',request_hash=NULL,version=version+1 WHERE author_user_id=who;
 UPDATE post_comments SET deleted_at=COALESCE(deleted_at,now()),body='Comentário removido',request_hash=NULL,version=version+1 WHERE author_user_id=who;
 UPDATE forum_topics SET deleted_at=COALESCE(deleted_at,now()),title='Conversa removida',body='Conversa removida',version=version+1 WHERE author_user_id=who;
 UPDATE forum_replies SET deleted_at=COALESCE(deleted_at,now()),body='Resposta removida',version=version+1 WHERE author_user_id=who;
 UPDATE club_events SET deleted_at=COALESCE(deleted_at,now()),title='Encontro removido',description='',location='',legacy_photos='[]',version=version+1 WHERE created_by=who;
 UPDATE club_albums SET deleted_at=COALESCE(deleted_at,now()),title='Álbum removido',description='',version=version+1 WHERE created_by=who;
 UPDATE album_media SET caption='' WHERE added_by=who;
 UPDATE media_objects SET state='deleted',deleted_at=COALESCE(deleted_at,now()),purge_after=now() WHERE owner_user_id=who AND state<>'purged';
 UPDATE private_book_files SET filename='arquivo.epub',state='deleted',deleted_at=COALESCE(deleted_at,now()),purge_after=now() WHERE owner_user_id=who AND state<>'purged';
 UPDATE club_book_files SET filename='arquivo.epub',source='Removido',license='Removido',state='deleted',deleted_at=COALESCE(deleted_at,now()),purge_after=now() WHERE uploaded_by=who AND state<>'purged';
 UPDATE photo_uploads SET state='cancelled' WHERE owner_user_id=who AND state<>'purged';
 UPDATE users SET firebase_uid='deleted:'||who,email='',name='Conta excluída',deleted_at=now(),updated_at=now() WHERE id=who;
 INSERT INTO audit_logs(actor_user_id,action,entity_id) VALUES(who,'account.deleted',job);
 RETURN job;
END $fn$;
$ddl$,current_schema()); END $install$;
REVOKE ALL ON FUNCTION erase_account(uuid,text,text,boolean) FROM PUBLIC;
