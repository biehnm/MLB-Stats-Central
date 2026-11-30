import mysql from 'mysql2/promise';

async function importGames() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: process.env.DB_PASSWORD,
        database: 'mlb_stats_central'
    });

    try {
        const response = await fetch(
            'https://statsapi.mlb.com/api/v1/schedule?sportId=1&season=2026&gameType=R'
        );

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        const [teams] = await connection.execute(
            'SELECT team_id, mlb_team_id FROM Team'
        );

        const [stadiums] = await connection.execute(
            'SELECT stadium_id, mlb_venue_id FROM Stadium'
        );

        const teamMap = new Map(
            teams.map(team => [team.mlb_team_id, team.team_id])
        );

        const stadiumMap = new Map(
            stadiums.map(stadium => [
                stadium.mlb_venue_id,
                stadium.stadium_id
            ])
        );

        let imported = 0;
        let skipped = 0;

        for (const date of data.dates) {
            for (const game of date.games) {

                // Only import completed games with scores
                if (game.status.abstractGameState !== 'Final'
                    || game.status.codedGameState === 'C'
                    || !Number.isInteger(game.teams.home.score)
                    || !Number.isInteger(game.teams.away.score)) {
                    continue;
                }

                const homeTeamId = teamMap.get(
                    game.teams.home.team.id
                );

                const awayTeamId = teamMap.get(
                    game.teams.away.team.id
                );

                const stadiumId = stadiumMap.get(
                    game.venue?.id
                );

                if (!homeTeamId || !awayTeamId || !stadiumId) {
                    console.log(`Skipped game: ${game.gamePk}`);
                    skipped++;
                    continue;
                }

                await connection.execute(`
                    INSERT INTO Game (
                        game_date,
                        season_year,
                        home_team_id,
                        away_team_id,
                        stadium_id,
                        home_score,
                        away_score,
                        game_status,
                        mlb_game_id
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON DUPLICATE KEY UPDATE
                        game_date = VALUES(game_date),
                        home_team_id = VALUES(home_team_id),
                        away_team_id = VALUES(away_team_id),
                        stadium_id = VALUES(stadium_id),
                        home_score = VALUES(home_score),
                        away_score = VALUES(away_score),
                        game_status = VALUES(game_status)
                `, [
                    game.officialDate || date.date,
                    2026,
                    homeTeamId,
                    awayTeamId,
                    stadiumId,
                    game.teams.home.score,
                    game.teams.away.score,
                    'Final',
                    game.gamePk
                ]);

                imported++;
            }
        }

        console.log('Game import complete!');
        console.log(`Games imported or updated: ${imported}`);
        console.log(`Games skipped: ${skipped}`);

    } finally {
        await connection.end();
    }
}

importGames().catch(console.error);