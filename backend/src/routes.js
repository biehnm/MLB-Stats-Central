import cors from 'cors';
import { Router } from 'express';
import bcrypt from 'bcrypt';
import { createLeagueRouter } from './leagueRoutes.js';

function collectionRoutes(repository) {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await repository.findAll());
  });

  router.get('/:id', async (req, res) => {
    const { id } = req.params;
    const number = Number(id);
    if (!/^[+-]?\d+$/.test(id) || number < -2147483648 || number > 2147483647) {
      res.status(400).json({ error: 'ID must be a valid integer.' });
      return;
    }

    const row = await repository.findById(number);
    if (row === undefined) {
      res.end();
      return;
    }
    res.json(row);
  });

  return router;
}

export function createApiRouter({ players, teams, games, users, league }) {
  const router = Router();
  router.post('/auth/register', async (req, res) => {
    const { username, email, password } = req.body ?? {};

    // Validate required fields.
    if (
        typeof username !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string'
    ) {
      return res.status(400).json({
        error: 'Username, email, and password are required.'
      });
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Validate username.
    if (!/^[a-zA-Z0-9_]{3,50}$/.test(cleanUsername)) {
      return res.status(400).json({
        error: 'Username must be 3-50 characters using letters, numbers, or underscores.'
      });
    }

    // Validate email.
    if (
        cleanEmail.length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      return res.status(400).json({
        error: 'Please enter a valid email address.'
      });
    }

    // Validate password.
    if (
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({
        error: 'Password must be at least 8 characters and no more than 72 bytes.'
      });
    }

    try {
      // Check for an existing account.
      const existingUsername =
          await users.findByUsername(cleanUsername);

      const existingEmail =
          await users.findByEmail(cleanEmail);

      if (existingUsername || existingEmail) {
        return res.status(409).json({
          error: 'Username or email is already registered.'
        });
      }

      // Securely hash the password.
      const passwordHash = await bcrypt.hash(password, 12);

      // Insert the new user into MySQL.
      const userId = await users.create(
          cleanUsername,
          cleanEmail,
          passwordHash
      );

      const user = await users.findById(userId);

      return res.status(201).json({
        message: 'Account created successfully.',
        user
      });

    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          error: 'Username or email is already registered.'
        });
      }

      throw error;
    }
  });

  router.post('/auth/login', async (req, res) => {
    const { username, password } = req.body ?? {};

    if (
        typeof username !== 'string' ||
        typeof password !== 'string' ||
        username.length > 50 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({
        error: 'Valid username and password are required.'
      });
    }

    const user = await users.findByUsername(username.trim());

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        error: 'Invalid username or password.'
      });
    }

    // Regenerate the session after successful authentication.
    await new Promise((resolve, reject) => {
      req.session.regenerate(error => {
        if (error) reject(error);
        else resolve();
      });
    });

    req.session.userId = user.userId;

    await new Promise((resolve, reject) => {
      req.session.save(error => {
        if (error) reject(error);
        else resolve();
      });
    });

    res.json({
      message: 'Login successful.',
      user: {
        userId: user.userId,
        username: user.username,
        email: user.email,
        userRole: user.userRole
      }
    });
  });

  router.post('/auth/logout', (req, res, next) => {
    req.session.destroy(error => {
      if (error) {
        return next(error);
      }

      res.clearCookie('mlb.sid', { path: '/' });

      res.json({
        message: 'Logout successful.'
      });
    });
  });

  router.get('/auth/me', async (req, res) => {
    res.set('Cache-Control', 'no-store');

    if (!req.session.userId) {
      return res.status(401).json({
        error: 'Not logged in.'
      });
    }

    const user = await users.findById(req.session.userId);

    if (!user) {
      return res.status(401).json({
        error: 'User not found.'
      });
    }

    res.json(user);
  });

  router.get('/players/:id/stats', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
      return res.status(400).json({
        error: 'Invalid player ID.'
      });
    }

    const stats = await players.findStatsById(id);

    if (!stats) {
      return res.status(404).json({
        error: 'Player not found.'
      });
    }

    res.json(stats);
  });

  router.use('/league', createLeagueRouter(league));
  router.use('/players', cors({ methods: ['GET', 'HEAD'] }), collectionRoutes(players));
  router.use('/teams', collectionRoutes(teams));
  router.use('/games', collectionRoutes(games));
  router.use((_req, res) => res.status(404).json({ error: 'API route not found.' }));

  return router;
}
