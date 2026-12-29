import pg from "pg";

export async function prepareRole(env) {
  if (!/^[a-f0-9]{64}$/.test(env.RUNTIME_PASSWORD))
    throw Error("Chave inválida");
  const admin = new pg.Client({ connectionString: env.DATABASE_URL });
  await admin.connect();
  try {
    await admin.query("BEGIN");
    const { rows } = await admin.query(
      "SELECT 1 FROM pg_roles WHERE rolname='newroots_app'",
    );
    if (!rows.length) await admin.query("CREATE ROLE newroots_app LOGIN");
    await admin.query(
      "ALTER ROLE newroots_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '" +
        env.RUNTIME_PASSWORD +
        "'",
    );
    await admin.query("GRANT USAGE ON SCHEMA public TO newroots_app");
    await admin.query(
      "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO newroots_app",
    );
    await admin.query("REVOKE ALL ON migrations FROM newroots_app");
    await admin.query(
      "GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO newroots_app",
    );
    await admin.query("COMMIT");
  } finally {
    await admin.end();
  }
  await auditRole(env);
}
export async function auditRole(env) {
  const url = new URL(env.DATABASE_URL);
  url.username = "newroots_app";
  url.password = env.RUNTIME_PASSWORD;
  const app = new pg.Client({ connectionString: url.href });
  await app.connect();
  try {
    const {
      rows: [role],
    } =
      await app.query(`SELECT rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls
 OR has_table_privilege(current_user,'migrations','UPDATE')
 OR has_schema_privilege(current_user,'public','CREATE')
 OR EXISTS(SELECT 1 FROM pg_auth_members WHERE member=pg_roles.oid)
 AS unsafe FROM pg_roles WHERE rolname=current_user`);
    if (!role || role.unsafe) throw Error("Permissões da API");
    await app.query("SELECT id FROM users LIMIT 0");
  } finally {
    await app.end();
  }
}
