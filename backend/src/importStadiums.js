import mysql from 'mysql2/promise';

async function importStadiums() {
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
        const venueIds = new Set();

        for (const date of data.dates) {
            for (const game of date.games) {
                if (game.status.abstractGameState === 'Final'
                    && game.venue?.id) {
                    venueIds.add(game.venue.id);
                }
            }
        }

        for (const venueId of venueIds) {
            const venueResponse = await fetch(
                `https://statsapi.mlb.com/api/v1/venues/${venueId}?hydrate=location`
            );

            if (!venueResponse.ok) {
                throw new Error(`Venue API error: ${venueResponse.status}`);
            }

            const venueData = await venueResponse.json();
            const venue = venueData.venues[0];

            const city = venue.location?.city || 'Unknown';
            const state = venue.location?.stateAbbrev
                || venue.location?.state
                || venue.location?.country
                || 'Unknown';

            const [existing] = await connection.execute(`
                SELECT stadium_id FROM Stadium
                WHERE mlb_venue_id = ?
                   OR (stadium_name = ? AND mlb_venue_id IS NULL)
                LIMIT 1
            `, [venue.id, venue.name]);

            if (existing.length > 0) {
                await connection.execute(`
                    UPDATE Stadium
                    SET stadium_name = ?, city = ?,
                        state = ?, mlb_venue_id = ?
                    WHERE stadium_id = ?
                `, [
                    venue.name, city, state, venue.id,
                    existing[0].stadium_id
                ]);
            } else {
                await connection.execute(`
                    INSERT INTO Stadium
                        (stadium_name, city, state, mlb_venue_id)
                    VALUES (?, ?, ?, ?)
                `, [venue.name, city, state, venue.id]);
            }

            console.log(`Imported: ${venue.name}`);
        }

        console.log('Stadium import complete!');
    } finally {
        await connection.end();
    }
}

importStadiums().catch(console.error);