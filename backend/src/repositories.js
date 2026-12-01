import { createLeagueRepository } from './leagueRepository.js';

const playerSelect = `
  SELECT player_id AS playerId, first_name AS firstName, last_name AS lastName,
         position, jersey_number AS jerseyNumber, team_id AS teamId
  FROM Player
`;

const teamSelect = `
  SELECT team_id AS teamId, team_name AS teamName, city, abbreviation
  FROM Team
`;

const gameSelect = `
  SELECT game_id AS gameId, game_date AS gameDate, season_year AS seasonYear,
         home_team_id AS homeTeamId, away_team_id AS awayTeamId, stadium_id AS stadiumId,
         home_score AS homeScore, away_score AS awayScore, game_status AS gameStatus
  FROM Game
`;

function createUserRepository(db) {
  return {
    async create(username, email, passwordHash) {
      const [result] = await db.execute(`
        INSERT INTO User (username, email, password_hash)
        VALUES (?, ?, ?)
      `, [username, email, passwordHash]);

      return result.insertId;
    },

    async findByUsername(username) {
      const [[row]] = await db.execute(`
        SELECT
          user_id AS userId,
          username,
          email,
          password_hash AS passwordHash,
          user_role AS userRole
        FROM User
        WHERE username = ?
      `, [username]);

      return row;
    },

    async findByEmail(email) {
      const [[row]] = await db.execute(`
        SELECT
          user_id AS userId,
          username,
          email,
          user_role AS userRole
        FROM User
        WHERE email = ?
      `, [email]);

      return row;
    },

    async findById(id) {
      const [[row]] = await db.execute(`
        SELECT
          user_id AS userId,
          username,
          email,
          user_role AS userRole,
          created_at AS createdAt
        FROM User
        WHERE user_id = ?
      `, [id]);

      return row;
    },
  };
}

function createRepository(db, select, idColumn) {
  return {
    async findAll() {
      const [rows] = await db.execute(`${select} ORDER BY ${idColumn}`);
      return rows;
    },

    async findById(id) {
      const [[row]] = await db.execute(`${select} WHERE ${idColumn} = ?`, [id]);
      return row;
    },
  };
}

export function createRepositories(db) {
  return {
    league: createLeagueRepository(db),
    players: {
      ...createRepository(db, playerSelect, 'player_id'),

      async findStatsById(id) {
        const [[row]] = await db.execute(`
          SELECT
            p.player_id AS playerId,
            p.first_name AS firstName,
            p.last_name AS lastName,
            COUNT(s.game_id) AS gamesRecorded,
            COALESCE(SUM(s.at_bats), 0) AS atBats,
            COALESCE(SUM(s.hits), 0) AS hits,
            COALESCE(SUM(s.home_runs), 0) AS homeRuns,
            COALESCE(SUM(s.runs_batted_in), 0) AS rbis,
            COALESCE(SUM(s.runs_scored), 0) AS runs,
            COALESCE(SUM(s.strikeouts), 0) AS strikeouts,
            COALESCE(SUM(s.walks), 0) AS walks,
            ROUND(
              SUM(s.hits) / NULLIF(SUM(s.at_bats), 0),
              3
            ) AS battingAverage
          FROM Player p
          LEFT JOIN (
            SELECT pgs.*
            FROM PlayerGameStats pgs
            JOIN Game g ON pgs.game_id = g.game_id
            WHERE g.season_year = 2026
              AND g.game_status = 'Final'
          ) s ON p.player_id = s.player_id
          WHERE p.player_id = ?
          GROUP BY p.player_id, p.first_name, p.last_name
        `, [id]);

        return row;
      },
    },

    teams: createRepository(db, teamSelect, 'team_id'),
    games: createRepository(db, gameSelect, 'game_id'),
    users: createUserRepository(db),
  };
}
