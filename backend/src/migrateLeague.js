import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

try {
  const sql = await readFile(new URL('../../database/my_league.sql', import.meta.url), 'utf8');
  for (const statement of sql.split(';').map(part => part.trim()).filter(Boolean)) {
    await pool.query(statement);
  }
  console.log('My League tables are ready.');
} finally {
  await pool.end();
}
