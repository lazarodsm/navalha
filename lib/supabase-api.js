import postgres from "postgres";
import { api } from "./api.js";

// The API supplies fixed SQL templates. Request values always travel separately.
function statement(source, values = []) {
  let index = 0;
  const ignoreConflict = source.startsWith("INSERT OR IGNORE ");
  const sql = source.replace(/^INSERT OR IGNORE /, "INSERT ")
    .replace(/\b(user|photoKey|photoPreset|barberName)\b/g, '"$1"')
    .replace(/ IS \?/g, " IS NOT DISTINCT FROM ?")
    .replace(/\?/g, () => "$" + ++index)
    + (ignoreConflict ? " ON CONFLICT DO NOTHING" : "");
  return { sql, values };
}

export async function supabaseApi(request, env) {
  const connection = env.HYPERDRIVE?.connectionString ?? env.SUPABASE_DB_URL;
  if (!connection) {
    return Response.json({error:"Conexão com o Supabase pendente."}, {status:503});
  }
  const client = postgres(connection, {ssl:env.HYPERDRIVE ? false : "require", prepare:false, max:1, fetch_types:false});
  async function execute(statements) {
    return client.begin(async tx => {
      await tx`SET LOCAL search_path = navalha, pg_catalog`;
      if (statements.some(s => !s.sql.startsWith("SELECT "))) {
        // Serialize availability checks and writes across concurrent bookings.
        await tx`SELECT pg_advisory_xact_lock(70550912)`;
      }
      const results = [];
      for (const {sql, values} of statements) {
        const rows = await tx.unsafe(sql, values);
        results.push({results:rows, meta:{changes:rows.count}});
      }
      return results;
    });
  }
  function prepare(source, values) {
    const query = statement(source, values);
    const run = async () => (await execute([query]))[0];
    return {...query, bind:(...args) => prepare(source,args), run, all:run,
      first:async () => (await run()).results[0] ?? null};
  }
  const bucket = {
    async put(key, bytes, {httpMetadata}) {
      await client`INSERT INTO navalha.files (key, content, mime) VALUES (${key}, ${bytes}, ${httpMetadata.contentType})`;
    },
    async get(key) {
      const [row] = await client`SELECT content, mime FROM navalha.files WHERE key = ${key}`;
      return row && {body:row.content, httpMetadata:{contentType:row.mime}};
    },
    async delete(key) {
      await client`DELETE FROM navalha.files WHERE key = ${key}`;
    }
  };
  try {
    return await api(request, {DB:{prepare,batch:execute}, BUCKET:bucket});
  } finally {
    await client.end();
  }
}

