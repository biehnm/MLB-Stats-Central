import mysql from 'mysql2/promise';

async function importPlayerStats() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: process.env.DB_PASSWORD,
        database: 'mlb_stats_central'
    });

    try {
        const [games] = await connection.execute(`
            SELECT game_id, mlb_game_id
            FROM Game
            WHERE mlb_game_id IS NOT NULL
            AND game_status = 'Final'
            AND season_year = 2026
            ORDER BY game_date, game_id
        `);

        const [players] = await connection.execute(`
            SELECT player_id, mlb_player_id
            FROM Player
            WHERE mlb_player_id IS NOT NULL
        `);

        const playerMap = new Map(
            players.map(player => [
                player.mlb_player_id,
                player.player_id
            ])
        );

        let imported = 0;
        let processed = 0;
        let failed = 0;
        const missingPlayers = new Set();

        for (const game of games) {
            try {
                const response = await fetch(
                    `https://statsapi.mlb.com/api/v1/game/${game.mlb_game_id}/boxscore`
                );

                if (!response.ok) {
                    throw new Error(`API error: ${response.status}`);
                }

                const data = await response.json();

                const teams = [
                    data.teams.home,
                    data.teams.away
                ];

                await connection.beginTransaction();

                let gameRows = 0;

                for (const team of teams) {
                    for (const player of Object.values(team.players)) {

                        const batting = player.stats?.batting;

                        if (!batting ||
                            !Number.isInteger(batting.atBats)) {
                            continue;
                        }

                        const playerId = playerMap.get(
                            player.person.id
                        );

                        if (!playerId) {
                            missingPlayers.add(player.person.id);
                            continue;
                        }

                        await connection.execute(`
                            INSERT INTO PlayerGameStats (
                                player_id,
                                game_id,
                                at_bats,
                                hits,
                                home_runs,
                                runs_batted_in,
                                runs_scored,
                                strikeouts,
                                walks
                            )
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                            ON DUPLICATE KEY UPDATE
                                at_bats = VALUES(at_bats),
                                hits = VALUES(hits),
                                home_runs = VALUES(home_runs),
                                runs_batted_in = VALUES(runs_batted_in),
                                runs_scored = VALUES(runs_scored),
                                strikeouts = VALUES(strikeouts),
                                walks = VALUES(walks)
                        `, [
                            playerId,
                            game.game_id,
                            batting.atBats ?? 0,
                            batting.hits ?? 0,
                            batting.homeRuns ?? 0,
                            batting.rbi ?? 0,
                            batting.runs ?? 0,
                            batting.strikeOuts ?? 0,
                            batting.baseOnBalls ?? 0
                        ]);

                        gameRows++;
                    }
                }

                await connection.commit();

                imported += gameRows;
                processed++;

            } catch (error) {
                await connection.rollback();
                failed++;

                console.error(
                    `Failed game ${game.mlb_game_id}: ${error.message}`
                );
            }

            if ((processed + failed) % 25 === 0) {
                console.log(
                    `Processed ${processed + failed}/${games.length} games`
                );
            }

            // Avoid sending API requests too quickly
            await new Promise(resolve => setTimeout(resolve, 200));
        }

        console.log('Statistics import complete!');
        console.log(`Successful games: ${processed}`);
        console.log(`Failed games: ${failed}`);
        console.log(`Stat records imported or updated: ${imported}`);
        console.log(`Missing players: ${missingPlayers.size}`);
        console.log('Missing player IDs:', [...missingPlayers]);

    } finally {
        await connection.end();
    }
}

importPlayerStats().catch(console.error);