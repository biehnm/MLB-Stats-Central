export default function TeamCard({ team }) {
  return (
    <article className="team-card">
      <div className="team-details">
        <p className="team-abbreviation">{team.abbreviation}</p>
        <div>
          <h2>{team.teamName}</h2>
          <p>{team.city}</p>
        </div>
      </div>
      <a
        className="roster-link"
        href={`/?team=${encodeURIComponent(team.teamId)}`}
        aria-label={`View roster for ${team.teamName}`}
      >
        View roster
      </a>
    </article>
  );
}
