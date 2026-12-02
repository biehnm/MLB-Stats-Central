export function createLeagueRepository(db) {
  return {
    async findLeague(ownerId) {
      const params = [ownerId];
      const connection = await db.getConnection();
      try {
        await connection.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
        await connection.query('START TRANSACTION READ ONLY');
        const [teams] = await connection.execute(`SELECT team_id AS teamId, team_name AS teamName, abbreviation, city,
          view_count AS views FROM LeagueTeam WHERE owner_id = ? ORDER BY team_id`, params);
        const [players] = await connection.execute(`SELECT player_id AS playerId, team_id AS teamId, first_name AS firstName,
          last_name AS lastName, position, jersey_number AS jerseyNumber, view_count AS views
          FROM LeaguePlayer WHERE owner_id = ? ORDER BY player_id`, params);
        const [games] = await connection.execute(`SELECT game_id AS gameId, home_team_id AS homeTeamId, away_team_id AS awayTeamId,
          game_date AS gameDate, home_score AS homeScore, away_score AS awayScore
          FROM LeagueGame WHERE owner_id = ? ORDER BY game_date DESC, game_id DESC`, params);
        await connection.commit();
        return { teams, players, games };
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    },

    async createTeam(ownerId, { teamName, abbreviation, city }) {
      const [result] = await db.execute(
        'INSERT INTO LeagueTeam (owner_id, team_name, abbreviation, city) VALUES (?, ?, ?, ?)',
        [ownerId, teamName, abbreviation, city],
      );
      return { teamId: result.insertId, teamName, abbreviation, city, views: 0 };
    },

    async createPlayer(ownerId, { teamId, firstName, lastName, position, jerseyNumber }) {
      const [result] = await db.execute(`INSERT INTO LeaguePlayer
        (owner_id, team_id, first_name, last_name, position, jersey_number)
        VALUES (?, ?, ?, ?, ?, ?)`, [ownerId, teamId, firstName, lastName, position, jerseyNumber]);
      return { playerId: result.insertId, teamId, firstName, lastName, position, jerseyNumber, views: 0 };
    },

    async createGame(ownerId, { gameDate, homeTeamId, awayTeamId, homeScore, awayScore }) {
      const [result] = await db.execute(`INSERT INTO LeagueGame
        (owner_id, game_date, home_team_id, away_team_id, home_score, away_score)
        VALUES (?, ?, ?, ?, ?, ?)`, [ownerId, gameDate, homeTeamId, awayTeamId, homeScore, awayScore]);
      return { gameId: result.insertId, gameDate, homeTeamId, awayTeamId, homeScore, awayScore };
    },

    async updateScore(ownerId, gameId, { homeScore, awayScore }) {
      const [result] = await db.execute(
        'UPDATE LeagueGame SET home_score = ?, away_score = ? WHERE owner_id = ? AND game_id = ?',
        [homeScore, awayScore, ownerId, gameId],
      );
      return result.affectedRows > 0;
    },

    async deleteTeam(ownerId, teamId) {
      const [result] = await db.execute(
        'DELETE FROM LeagueTeam WHERE owner_id = ? AND team_id = ?',
        [ownerId, teamId],
      );
      return result.affectedRows > 0;
    },

    async deletePlayer(ownerId, playerId) {
      const [result] = await db.execute(
        'DELETE FROM LeaguePlayer WHERE owner_id = ? AND player_id = ?',
        [ownerId, playerId],
      );
      return result.affectedRows > 0;
    },

    async recordTeamView(ownerId, teamId) {
      const [result] = await db.execute(
        'UPDATE LeagueTeam SET view_count = view_count + 1 WHERE owner_id = ? AND team_id = ?',
        [ownerId, teamId],
      );
      return result.affectedRows > 0;
    },

    async recordPlayerView(ownerId, playerId) {
      const [result] = await db.execute(
        'UPDATE LeaguePlayer SET view_count = view_count + 1 WHERE owner_id = ? AND player_id = ?',
        [ownerId, playerId],
      );
      return result.affectedRows > 0;
    },
  };
}
