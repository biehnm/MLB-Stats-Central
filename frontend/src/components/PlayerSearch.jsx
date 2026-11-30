import { useState } from 'react';

export default function PlayerSearch({
                                         label,
                                         players,
                                         value,
                                         onChange,
                                         disabled
                                     }) {
    const [search, setSearch] = useState('');
    const [isOpen, setIsOpen] = useState(false);

    const selectedPlayer = players.find(
        player => String(player.playerId) === String(value)
    );

    const matches = players.filter(player =>
        `${player.firstName} ${player.lastName}`
            .toLowerCase()
            .includes(search.trim().toLowerCase())
    ).slice(0, 10);

    function selectPlayer(player) {
        onChange(String(player.playerId));
        setSearch('');
        setIsOpen(false);
    }

    return (
        <div className="filter-field player-search">
            <label>
                {label}
                <input
                    type="search"
                    placeholder="Search for a player..."
                    disabled={disabled}
                    value={
                        selectedPlayer && !isOpen
                            ? `${selectedPlayer.firstName} ${selectedPlayer.lastName}`
                            : search
                    }
                    onFocus={() => setIsOpen(true)}
                    onChange={event => {
                        setSearch(event.target.value);
                        onChange('');
                        setIsOpen(true);
                    }}
                    onBlur={event => {
                        if (!event.currentTarget.parentElement.parentElement
                            .contains(event.relatedTarget)) {
                            setIsOpen(false);
                        }
                    }}
                    onKeyDown={event => {
                        if (event.key === 'Escape') {
                            setIsOpen(false);
                        }
                    }}
                />
            </label>

            {isOpen && !disabled && search.trim() && (
                <div className="player-search-results">
                    {matches.length === 0 && (
                        <p>No matching players.</p>
                    )}

                    {matches.map(player => (
                        <button
                            type="button"
                            key={player.playerId}
                            onClick={() => selectPlayer(player)}
                        >
                            {player.firstName} {player.lastName}
                            {player.position && ` (${player.position})`}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}