/**
 * Reset certificates that are marked 'issued' in the database but have no
 * blockchain transaction hash. These were never properly submitted to Besu.
 * After running this script, the admin can re-issue them from the dashboard.
 */
const { Client } = require('pg');

const DB_CONFIG = {
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'metalearn',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
};

async function main() {
  const client = new Client(DB_CONFIG);
  await client.connect();

  try {
    // Find certificates that claim to be issued but have no blockchain proof
    const orphaned = await client.query(
      `SELECT certificate_id, student_id, course_id, enrollment_id, status
       FROM certificates
       WHERE blockchain_tx_hash IS NULL AND status IN ('issued', 'generating')
       ORDER BY created_at DESC`
    );

    console.log(`Found ${orphaned.rowCount} certificates without blockchain transaction hash:`);
    orphaned.rows.forEach(r => 
      console.log(`  - ${r.certificate_id} [${r.status}] student=${r.student_id?.substring(0,8)} course=${r.course_id?.substring(0,8)}`));

    if (orphaned.rowCount === 0) {
      console.log('No orphaned certificates found. Database is clean.');
      return;
    }

    const { rows } = await client.query(
      `UPDATE certificates
       SET status = 'failed', metadata = metadata || '{"resetReason": "no_blockchain_tx"}'::jsonb
       WHERE blockchain_tx_hash IS NULL AND status IN ('issued', 'generating')
       RETURNING certificate_id`
    );
    console.log(`\nReset ${rows.length} certificates to 'failed' status.`);
    console.log('You can now re-issue them from the admin dashboard using the "Re-issue" button.');
  } finally {
    await client.end();
  }
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
