import mysql from 'mysql2/promise';

async function importTeams() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: process.env.DB_PASSWORD,
        database: 'mlb_stats_central'
    });

    try {
        const response = await fetch(
            'https://statsapi.mlb.com/api/v1/teams?sportId=1&season=2026'
        );

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        for (const team of data.teams) {
            await connection.execute(`
                INSERT INTO Team
                    (team_name, city, abbreviation, mlb_team_id)
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    team_name = VALUES(team_name),
                    city = VALUES(city),
                    mlb_team_id = VALUES(mlb_team_id)
            `, [
                team.name,
                team.locationName,
                team.abbreviation,
                team.id
            ]);

            console.log(`Imported: ${team.name}`);
        }

        console.log('Team import complete!');
    } finally {
        await connection.end();
    }
}

importTeams().catch(console.error);