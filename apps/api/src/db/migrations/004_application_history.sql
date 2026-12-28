CREATE TABLE application_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_id uuid NOT NULL REFERENCES applications ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('created', 'baseline', 'changed')),
  previous_status text,
  status text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK ((event_type = 'changed') = (previous_status IS NOT NULL)),
  CHECK (previous_status IS DISTINCT FROM status)
);

CREATE INDEX history_by_application ON application_history (application_id, id DESC);

CREATE FUNCTION record_application_status() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO application_history (application_id, event_type, status, recorded_at)
    VALUES (NEW.id, 'created', NEW.status, NEW."createdAt");
  ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO application_history (application_id, event_type, previous_status, status)
    VALUES (NEW.id, 'changed', OLD.status, NEW.status);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER application_status_history
AFTER INSERT OR UPDATE OF status ON applications
FOR EACH ROW EXECUTE FUNCTION record_application_status();

-- O instante da última mudança de etapa antes da migração é desconhecido.
INSERT INTO application_history (application_id, event_type, status)
SELECT id, 'baseline', status FROM applications;
