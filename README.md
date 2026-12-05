
# PeopleSphere HRMS

PeopleSphere is a PostgreSQL-backed HRMS with an Express/TypeScript API and a Next.js frontend.

## Development

Backend:

```text
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Frontend:

```text
cd frontend
npm install
npm run dev
```

The backend reads `backend/.env` or `backend/.env.dev`. Configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_POOL_MAX`, `FRONTEND_URL`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`. JWT secrets must contain at least 32 characters.

## Database

Migrations are applied in filename order and tracked in `schema_migrations`; applied migration files must not be edited. Seeds are run with `npm run db:seed` after migrations.

The latest migrations protect approved-leave reversals, finalized performance reviews, and recruitment-to-employee links.

## Authentication and authorization

Access and refresh tokens are issued as HttpOnly cookies. Refresh tokens are rotated and stored only as hashes. Disabled, locked, expired, or revoked sessions cannot authenticate. HR approval workflows are restricted by both permission and role, and `SUPER_ADMIN` assignment requires an existing `SUPER_ADMIN` actor.

Employees use self scope, managers use team scope, and HR/admin roles use the configured all-data scope. APIs must still enforce record ownership and scope at the repository layer.

## Important workflow endpoints

- `PATCH /api/v1/leave/applications/:id/cancel` cancels an employee's pending application.
- `PATCH /api/v1/leave/applications/:id/cancel-approved` lets HR cancel approved leave and reverses its deduction transactionally.
- `POST /api/v1/recruitment/offers/:id/convert` converts an accepted offer into one employee, initial employment, pending user account, and recruitment link. The request requires the candidate's employee phone number.

Document Management is intentionally excluded from this release.

## Verification

```text
cd backend && npm run typecheck && npm run build
cd frontend && npx tsc --noEmit -p tsconfig.json
```
