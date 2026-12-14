DO $install$
BEGIN
 EXECUTE format('ALTER FUNCTION reject_deleted_account_write() SET search_path=%I,pg_temp',current_schema());
 EXECUTE format('ALTER FUNCTION reject_deleted_auth_identity() SET search_path=%I,pg_temp',current_schema());
 EXECUTE format('ALTER FUNCTION scrub_account_json(jsonb,text) SET search_path=%I,pg_temp',current_schema());
END $install$;
REVOKE ALL ON FUNCTION reject_deleted_account_write(),reject_deleted_auth_identity() FROM PUBLIC;
