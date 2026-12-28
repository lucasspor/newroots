ALTER TABLE members ADD COLUMN is_admin boolean NOT NULL DEFAULT false;

CREATE TABLE group_activity (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  group_id uuid NOT NULL REFERENCES groups ON DELETE CASCADE,
  actor_id uuid REFERENCES users ON DELETE SET NULL,
  target_id uuid REFERENCES users ON DELETE SET NULL,
  application_id uuid REFERENCES applications ON DELETE CASCADE,
  event text NOT NULL,
  detail text,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX activity_by_group ON group_activity(group_id, id DESC);
CREATE INDEX activity_by_application ON group_activity(application_id);

-- Only retain job events while the application is shared with this group.
CREATE FUNCTION log_shared_job() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD."groupId" IS DISTINCT FROM NEW."groupId" THEN
    DELETE FROM group_activity WHERE application_id=NEW.id;
  END IF;
  IF NEW."groupId" IS NULL THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' OR OLD."groupId" IS DISTINCT FROM NEW."groupId" THEN
    INSERT INTO group_activity (group_id,actor_id,application_id,event)
    VALUES (NEW."groupId",NEW."ownerId",NEW.id,'shared');
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO group_activity (group_id,actor_id,application_id,event,detail)
    VALUES (NEW."groupId",NEW."ownerId",NEW.id,'status',NEW.status);
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER group_job_event AFTER INSERT OR UPDATE OF "groupId",status ON applications
FOR EACH ROW EXECUTE FUNCTION log_shared_job();
