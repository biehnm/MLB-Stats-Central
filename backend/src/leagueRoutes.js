import { Router } from 'express';

const positions = new Set(['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH', 'SP', 'RP']);
const isId = value => Number.isInteger(value) && value > 0 && value <= 2147483647;
const isScore = value => Number.isInteger(value) && value >= 0 && value <= 999;
const cleanText = value => typeof value === 'string' ? value.trim() : '';
const isDate = value => {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export function createLeagueRouter(league) {
  const router = Router();

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!req.session.userId) return res.status(401).json({ error: 'Log in to open My League.' });
    if (['POST', 'PATCH'].includes(req.method) && !req.is('application/json')) {
      return res.status(415).json({ error: 'Send request data as JSON.' });
    }
    next();
  });

  router.get('/', async (req, res) => {
    res.json(await league.findLeague(req.session.userId));
  });

  router.post('/teams', async (req, res) => {
    const teamName = cleanText(req.body?.teamName);
    const city = cleanText(req.body?.city);
    const abbreviation = cleanText(req.body?.abbreviation).toUpperCase();
    if (!teamName || teamName.length > 100 || !city || city.length > 100 || !/^[A-Z0-9]{2,3}$/.test(abbreviation)) {
      return res.status(400).json({ error: 'Enter a team name and city, plus a 2–3 character abbreviation using letters or numbers.' });
    }

    try {
      res.status(201).json(await league.createTeam(req.session.userId, { teamName, city, abbreviation }));
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'That abbreviation is already used in your league.' });
      }
      throw error;
    }
  });

  router.post('/players', async (req, res) => {
    const { teamId, position = null, jerseyNumber = null } = req.body ?? {};
    const firstName = cleanText(req.body?.firstName);
    const lastName = cleanText(req.body?.lastName);
    if (!isId(teamId) || !firstName || firstName.length > 75 || !lastName || lastName.length > 75
        || (position !== null && !positions.has(position))
        || (jerseyNumber !== null && (!Number.isInteger(jerseyNumber) || jerseyNumber < 0 || jerseyNumber > 99))) {
      return res.status(400).json({ error: 'Enter a first name and last name, choose a team, and check the position and jersey number.' });
    }

    try {
      res.status(201).json(await league.createPlayer(req.session.userId, {
        teamId, firstName, lastName, position, jerseyNumber,
      }));
    } catch (error) {
      if (error.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(404).json({ error: 'Choose a team in your league.' });
      }
      throw error;
    }
  });

  router.post('/games', async (req, res) => {
    const { gameDate, homeTeamId, awayTeamId, homeScore = null, awayScore = null } = req.body ?? {};
    if (!isDate(gameDate) || !isId(homeTeamId) || !isId(awayTeamId) || homeTeamId === awayTeamId) {
      return res.status(400).json({ error: 'Choose a game date and two different teams.' });
    }
    if (!(homeScore === null && awayScore === null) && !(isScore(homeScore) && isScore(awayScore))) {
      return res.status(400).json({ error: 'Enter both scores as whole numbers from 0 to 999, or leave both blank.' });
    }

    try {
      res.status(201).json(await league.createGame(req.session.userId, {
        gameDate, homeTeamId, awayTeamId, homeScore, awayScore,
      }));
    } catch (error) {
      if (error.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(404).json({ error: 'Both teams must belong to your league.' });
      }
      throw error;
    }
  });

  router.patch('/games/:id/score', async (req, res) => {
    const gameId = Number(req.params.id);
    const { homeScore, awayScore } = req.body ?? {};
    if (!isId(gameId) || !isScore(homeScore) || !isScore(awayScore)) {
      return res.status(400).json({ error: 'Enter both scores as whole numbers from 0 to 999.' });
    }
    if (!(await league.updateScore(req.session.userId, gameId, { homeScore, awayScore }))) {
      return res.status(404).json({ error: 'Game not found in your league.' });
    }
    res.json({ gameId, homeScore, awayScore });
  });

  function deleteEntry(remove, label) {
    return async (req, res) => {
      const id = Number(req.params.id);
      if (!isId(id) || !(await remove(req.session.userId, id))) {
        return res.status(404).json({ error: `${label} not found in your league.` });
      }
      res.sendStatus(204);
    };
  }

  router.delete('/teams/:id', deleteEntry(league.deleteTeam, 'Team'));
  router.delete('/players/:id', deleteEntry(league.deletePlayer, 'Player'));

  router.post('/teams/:id/view', async (req, res) => {
    const id = Number(req.params.id);
    if (!isId(id) || !(await league.recordTeamView(req.session.userId, id))) {
      return res.status(404).json({ error: 'Team not found in your league.' });
    }
    res.sendStatus(204);
  });

  router.post('/players/:id/view', async (req, res) => {
    const id = Number(req.params.id);
    if (!isId(id) || !(await league.recordPlayerView(req.session.userId, id))) {
      return res.status(404).json({ error: 'Player not found in your league.' });
    }
    res.sendStatus(204);
  });

  return router;
}
