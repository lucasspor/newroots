import pg from "pg";
// Local wall time for datetime-local inputs, independent of server timezone.
pg.types.setTypeParser(1114, (value) => value.replace(" ", "T").slice(0, 16));
if (!process.env.DATABASE_URL) throw Error("Configure DATABASE_URL");
export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
});
db.on("error", (err) => console.error("PostgreSQL", err.code));
export async function transaction(work) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
