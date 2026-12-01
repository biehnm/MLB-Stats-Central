CREATE TABLE IF NOT EXISTS LeagueTeam (
    team_id INT AUTO_INCREMENT PRIMARY KEY,
    owner_id INT NOT NULL,
    team_name VARCHAR(100) NOT NULL,
    abbreviation VARCHAR(3) NOT NULL,
    city VARCHAR(100) NOT NULL,
    view_count INT UNSIGNED NOT NULL DEFAULT 0,
    UNIQUE KEY uq_league_team_owner (owner_id, team_id),
    UNIQUE KEY uq_league_team_abbreviation (owner_id, abbreviation),
    FOREIGN KEY (owner_id) REFERENCES `User` (user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS LeaguePlayer (
    player_id INT AUTO_INCREMENT PRIMARY KEY,
    owner_id INT NOT NULL,
    team_id INT NOT NULL,
    first_name VARCHAR(75) NOT NULL,
    last_name VARCHAR(75) NOT NULL,
    position ENUM('C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH', 'SP', 'RP'),
    jersey_number TINYINT UNSIGNED,
    view_count INT UNSIGNED NOT NULL DEFAULT 0,
    FOREIGN KEY (owner_id, team_id) REFERENCES LeagueTeam (owner_id, team_id) ON DELETE CASCADE,
    CHECK (jersey_number BETWEEN 0 AND 99)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS LeagueGame (
    game_id INT AUTO_INCREMENT PRIMARY KEY,
    owner_id INT NOT NULL,
    home_team_id INT NOT NULL,
    away_team_id INT NOT NULL,
    game_date DATE NOT NULL,
    home_score SMALLINT UNSIGNED,
    away_score SMALLINT UNSIGNED,
    INDEX idx_league_game_schedule (owner_id, game_date, game_id),
    FOREIGN KEY (owner_id, home_team_id) REFERENCES LeagueTeam (owner_id, team_id) ON DELETE CASCADE,
    FOREIGN KEY (owner_id, away_team_id) REFERENCES LeagueTeam (owner_id, team_id) ON DELETE CASCADE,
    CHECK (home_team_id <> away_team_id),
    CHECK ((home_score IS NULL AND away_score IS NULL)
        OR (home_score IS NOT NULL AND away_score IS NOT NULL
            AND home_score <= 999 AND away_score <= 999))
) ENGINE=InnoDB;
