import mysql from 'mysql2/promise';

async function importPlayers() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: process.env.DB_PASSWORD,
        database: 'mlb_stats_central'
    });

    try {
        const [teams] = await connection.execute(`
            SELECT team_id, mlb_team_id, team_name
            FROM Team
            WHERE mlb_team_id IS NOT NULL
        `);

        const validPositions = [
            'C', '1B', '2B', '3B', 'SS',
            'LF', 'CF', 'RF', 'DH', 'SP', 'RP'
        ];

        const imported = new Set();

        for (const team of teams) {
            const response = await fetch(
                `https://statsapi.mlb.com/api/v1/teams/${team.mlb_team_id}/roster?rosterType=fullSeason&season=2026&hydrate=person`
            );

            if (!response.ok) {
                throw new Error(`API error: ${response.status}`);
            }

            const data = await response.json();

            for (const player of data.roster) {
                const person = player.person;

                let position = player.position?.abbreviation;

                if (!validPositions.includes(position)) {
                    position = null;
                }

                const number = parseInt(player.jerseyNumber, 10);

                const jerseyNumber =
                    Number.isInteger(number) &&
                    number >= 0 && number <= 99
                        ? number
                        : null;

                const nameParts = person.fullName.split(' ');

                const firstName =
                    person.firstName || nameParts[0];

                const lastName =
                    person.lastName || nameParts.slice(1).join(' ');

                await connection.execute(`
                    INSERT INTO Player (
                        first_name,
                        last_name,
                        position,
                        jersey_number,
                        team_id,
                        mlb_player_id
                    )
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON DUPLICATE KEY UPDATE
                        first_name = VALUES(first_name),
                        last_name = VALUES(last_name),
                        position = VALUES(position),
                        jersey_number = VALUES(jersey_number),
                        team_id = VALUES(team_id)
                `, [
                    firstName,
                    lastName,
                    position,
                    jerseyNumber,
                    team.team_id,
                    person.id
                ]);

                imported.add(person.id);
            }

            console.log(`Imported roster: ${team.team_name}`);
        }

        console.log('Player import complete!');
        console.log(`Unique players processed: ${imported.size}`);

    } finally {
        await connection.end();
    }
}

importPlayers().catch(console.error);