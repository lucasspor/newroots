CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES applications ON DELETE CASCADE,
  group_id uuid,
  activity_id bigint REFERENCES group_activity ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  FOREIGN KEY(group_id,recipient) REFERENCES members(group_id,user_id) ON DELETE CASCADE,
  CHECK ((group_id IS NULL) = (activity_id IS NULL)),
  UNIQUE(recipient,job_id)
);
CREATE INDEX notification_job ON notifications(job_id);

CREATE FUNCTION notify_shared_job() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO notifications(recipient,job_id,group_id,activity_id)
  SELECT m.user_id,NEW.application_id,m.group_id,NEW.id
  FROM members m JOIN users u ON u.id=m.user_id
  WHERE m.group_id=NEW.group_id AND m.user_id<>NEW.actor_id AND u.notifications;
  RETURN NEW;
END;
$$;
CREATE TRIGGER share_alert AFTER INSERT ON group_activity
FOR EACH ROW WHEN (NEW.event='shared') EXECUTE FUNCTION notify_shared_job();

CREATE FUNCTION schedule_interview() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='UPDATE' AND NEW."interviewDate" IS NOT DISTINCT FROM OLD."interviewDate"
    AND (NEW.status IN ('Desisti','Reprovado','Aprovado')) =
        (OLD.status IN ('Desisti','Reprovado','Aprovado')) THEN RETURN NEW; END IF;
  DELETE FROM notifications WHERE job_id=NEW.id AND group_id IS NULL;
  IF NEW."interviewDate" IS NOT NULL AND NEW.status NOT IN ('Desisti','Reprovado','Aprovado') THEN
    INSERT INTO notifications(recipient,job_id) VALUES(NEW."ownerId",NEW.id);
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER interview_alert AFTER INSERT OR UPDATE OF "interviewDate",status ON applications
FOR EACH ROW EXECUTE FUNCTION schedule_interview();
INSERT INTO notifications(recipient,job_id)
SELECT "ownerId",id FROM applications WHERE "interviewDate" IS NOT NULL
  AND status NOT IN ('Desisti','Reprovado','Aprovado');
