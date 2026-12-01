import mysql from 'mysql2/promise';

const host = process.env.DB_HOST || '127.0.0.1';
const isLoopback = ['127.0.0.1', 'localhost', '::1'].includes(host);

export const pool = mysql.createPool({
  host,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'mlb_stats_central',
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true'
    && process.env.NODE_ENV !== 'production'
    && isLoopback,
  dateStrings: ['DATE'],
});
