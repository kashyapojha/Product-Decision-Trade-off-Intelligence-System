## Decision Intelligence Backend (Express + PostgreSQL)

### Setup
- Copy `.env.example` to `.env` and set `JWT_SECRET` + `DATABASE_URL`.
- Create the database and run the schema SQL:

```sql
-- in psql
CREATE DATABASE decision_intelligence;
```

Then run `sql/001_init.sql` against your database (via your DB tool, psql, or a migration runner).

Note: if your Postgres server is not on the default port `5432`, make sure `DATABASE_URL` uses the correct port (for example `4321`).

### Run
```bash
npm install
npm run dev
```

### Endpoints
- `POST /auth/signup` `{ email, password }` → `{ token }`
- `POST /auth/login` `{ email, password }` → `{ token }`
- `POST /api/analyze` (Bearer token) `{ problem, options, constraints }` → mock analysis JSON + persists it
- `GET /api/history` (Bearer token) → `{ history: [...] }`

