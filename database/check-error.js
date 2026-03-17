const { Client } = require('pg');

async function main() {
  const c = new Client({
    host: 'localhost', port: 5432, user: 'postgres', password: 'postgres', database: 'metalearn',
  });
  await c.connect();
  const r = await c.query("SELECT certificate_id, status, metadata FROM certificates ORDER BY created_at DESC LIMIT 1");
  if (r.rows.length > 0) {
    console.log(JSON.stringify(r.rows[0], null, 2));
  } else {
    console.log("No certificates found.");
  }
  await c.end();
}

main().catch(console.error);
