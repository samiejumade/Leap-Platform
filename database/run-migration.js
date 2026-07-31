/**
 * Run the modules/chapters migration for Leap Platform
 */
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const client = new Client({
  host:     process.env.DATABASE_HOST     || 'localhost',
  port:     parseInt(process.env.DATABASE_PORT || '5432'),
  database: process.env.DATABASE_NAME     || 'metalearn',
  user:     process.env.DATABASE_USER     || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres',
});

async function run() {
  await client.connect();
  console.log('Connected to PostgreSQL');

  const sql = fs.readFileSync(path.join(__dirname, 'migrate-modules.sql'), 'utf8');
  
  // Split by semicolon but keep $$ blocks intact
  await client.query(sql);
  console.log('Migration completed successfully!');
  
  // Verify
  const r1 = await client.query('SELECT COUNT(*) as n FROM modules');
  const r2 = await client.query('SELECT COUNT(*) as n FROM chapters');
  console.log(`\nModules created: ${r1.rows[0].n}`);
  console.log(`Chapters created: ${r2.rows[0].n}`);
  
  await client.end();
}

run().catch(err => {
  console.error('Migration failed:', err.message);
  client.end();
  process.exit(1);
});
