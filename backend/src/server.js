import { createApp } from './app.js';
import { pool } from './db.js';
import { createRepositories } from './repositories.js';
import session from 'express-session';
import MySQLSession from 'express-mysql-session';

const port = Number(process.env.PORT || 8080);

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is missing from .env');
}

const MySQLStore = MySQLSession(session);

const sessionStore = new MySQLStore({
  createDatabaseTable: true,
  clearExpired: true,
  expiration: 24 * 60 * 60 * 1000,
}, pool);

await sessionStore.onReady();

const sessionMiddleware = session({
  name: 'mlb.sid',
  secret: process.env.SESSION_SECRET,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  },
});

const app = createApp(
    createRepositories(pool),
    sessionMiddleware
);

app.listen(port, () => {
  console.log(`MLB Stats Central listening on http://localhost:${port}`);
});
