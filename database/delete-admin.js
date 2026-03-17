const { Client } = require('pg');

async function main() {
  const c = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'postgres',
    database: 'metalearn',
  });

  await c.connect();
  const r = await c.query("DELETE FROM users WHERE email = 'admin@metalearn.io'");
  console.log('Deleted', r.rowCount, 'admin rows');
  await c.end();
}

main().catch((e) => { console.error(e.message); process.exit(1); });
