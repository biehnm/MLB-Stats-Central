export default function PlayerRow({ player, teamName }) {
  return (
    <tr>
      <th scope="row">{`${player.firstName} ${player.lastName}`}</th>
      <td>{teamName ?? (player.teamId == null ? 'Unassigned' : 'Unknown team')}</td>
      <td>{player.position ?? '—'}</td>
      <td>{player.jerseyNumber ?? '—'}</td>
      <td className="secondary-cell">{player.playerId}</td>
    </tr>
  );
}
