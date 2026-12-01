# MLB Stats Central | 2026 Season Tracker

MLB Stats Central lets users explore mock MLB teams, players, and games for the 2026 season.

## Team members

- Mason Biehn
- Dillon Fayas

## Setup

```sh
npm ci
```

To load the season data, run `database/schema.sql` and then `database/mlb_2026_data.sql` with `mlb_stats_central` selected in MySQL. Copy `backend/.env.example` to `backend/.env` and set your database connection details.

Run `npm run db:migrate:league` from the repo root to add the My League tables to the configured database. The migration also works on an existing installation and preserves accounts and MLB data.

If MySQL runs on your machine and you connect directly or through a trusted loopback relay, set `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` in `backend/.env` to resolve `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` during development. The option is disabled by default and applies only to loopback hosts outside production.

Run these in separate terminals from repo root:
```sh
npm run dev:backend
npm run dev:frontend
```

## Production build

```sh
npm run build
npm start
```
