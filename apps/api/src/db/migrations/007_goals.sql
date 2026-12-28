CREATE TABLE goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users ON DELETE CASCADE,
  group_id uuid REFERENCES groups ON DELETE CASCADE,
  metric text NOT NULL CHECK (metric IN ('applications','responses','interviews','approvals')),
  target integer CHECK (target BETWEEN 1 AND 10000),
  best integer NOT NULL DEFAULT 0,
  earned_at timestamptz,
  CHECK (num_nonnulls(user_id,group_id)=1),
  UNIQUE NULLS NOT DISTINCT (user_id,group_id,metric)
);

CREATE INDEX goals_group ON goals(group_id) WHERE group_id IS NOT NULL;

CREATE FUNCTION goal_count(person uuid, team uuid, kind text)
RETURNS integer LANGUAGE sql STABLE AS $$
  SELECT count(*)::integer FROM applications
  WHERE ("ownerId"=person OR "groupId"=team)
    AND CASE kind
      WHEN 'applications' THEN true
      WHEN 'responses' THEN "responseState"='sim'
      WHEN 'interviews' THEN "interviewDate" IS NOT NULL OR status='Entrevista marcada'
      WHEN 'approvals' THEN status='Aprovado'
    END
$$;

-- Keep the highest earned milestone even if a job is later removed.
CREATE FUNCTION unlock_goals(person uuid, team uuid, kind text DEFAULT NULL) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM id FROM goals WHERE (user_id=person OR group_id=team)
    AND (kind IS NULL OR metric=kind) AND target>best ORDER BY id FOR UPDATE;
  UPDATE goals SET best=target, earned_at=clock_timestamp()
    WHERE (user_id=person OR group_id=team) AND (kind IS NULL OR metric=kind) AND target>best
      AND goal_count(user_id,group_id,metric)>=target;
END;
$$;

CREATE FUNCTION evaluate_job_goals() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM unlock_goals(NEW."ownerId",NEW."groupId");
  RETURN NEW;
END;
$$;
CREATE TRIGGER job_goals AFTER INSERT OR UPDATE OF "groupId","responseState","interviewDate",status
ON applications FOR EACH ROW EXECUTE FUNCTION evaluate_job_goals();
