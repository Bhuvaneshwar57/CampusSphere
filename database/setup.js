const fs = require('fs');
const path = require('path');
const mysql = require('../backend/node_modules/mysql2/promise');
const bcrypt = require('../backend/node_modules/bcryptjs');
require('../backend/node_modules/dotenv').config({ path: path.resolve(__dirname, '../backend/.env') });

async function setupDatabase() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'campussphere';

  console.log(`Connecting to MySQL at ${host}:${port} as ${user}...`);
  const connection = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: true
  });

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await connection.query(schemaSql);
    console.log(`Schema applied cleanly to database '${dbName}'.`);

    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
    await connection.query(seedSql);
    console.log('Seed data inserted.');

    // Ensure all seeded demo accounts have a verified bcrypt hash for "Campus@123"
    const demoHash = await bcrypt.hash('Campus@123', 10);
    await connection.query(`USE \`${dbName}\`; UPDATE users SET password_hash = ? WHERE id <= 12`, [demoHash]);
    console.log('Verified bcrypt password hashes for all 12 demo accounts (Password: Campus@123).');

    const [rows] = await connection.query(
      `SELECT u.id, r.name AS role, u.username, u.email, u.full_name
       FROM \`${dbName}\`.users u
       JOIN \`${dbName}\`.roles r ON r.id = u.role_id
       ORDER BY u.id`
    );
    console.table(rows);
  } finally {
    await connection.end();
  }
}

setupDatabase().catch((err) => {
  console.error('Database setup failed:', err.message);
  process.exit(1);
});
