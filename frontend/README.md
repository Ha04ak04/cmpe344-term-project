# SmartCity

SmartCity is a municipal complaint and repair frontend for the CMPE344 database project at Cyprus International University. This revision uses the eight-table Modern City schema supplied by the database team.

## Run locally

Use Node.js 22.12 or newer and npm. From the SmartCity project directory run:

```sh
npm ci
npm run dev
```

Open the Local URL shown by Vite. Choose a sample account on the login screen, then select **Sign in**.

| Workspace | Demo email                 | Demo password |
| --------- | -------------------------- | ------------- |
| Employee  | employee@smartcity.example | Employee123!  |
| Worker    | worker@smartcity.example   | Worker123!    |
| Citizen   | citizen@smartcity.example  | Citizen123!   |

The demo aliases map to existing fixture accounts. They leave the source email addresses and account counts intact. Browser sessions are temporary unless Remember me is selected. Reset demo data from the account menu to clear this version's browser-local edits.

## Language and SmartCity assistant

Choose Arabic, English, or Turkish from the language selector beside your account or on the sign-in page. It updates the interface and the assistant, and Arabic uses a right-to-left layout. User-entered content such as names and complaint descriptions stays in its original language. Auto displays the interface in English and lets the assistant infer the language of each question.

The chat icon in the bottom-right corner opens the assistant on the current page. Its language selector shares the same preference. Start the project's backend to answer questions. Chat works in frontend demo mode and does not need MySQL or an account.

Vite proxies `/api/chat` to `http://127.0.0.1:3000` by default. If the backend uses another local port, set `CHAT_BACKEND_URL` in the frontend's `.env.local` and restart Vite. For a separately hosted frontend, set `VITE_CHAT_API_URL` to the backend's full `/api/chat` URL before building, and set the backend's `FRONTEND_ORIGIN` to the frontend's origin.

## What is included

- Employee workspace for complaint assignment and status, repairs, citizen and employee directories, worker management, user accounts, categories, and seven management analytics.
- Worker workspace for assigned complaints, individual repairs, and personal performance.
- Citizen registration, complaint submission with multiple categories, progress tracking, and eligible edits or deletion.
- Browser-local test data with 40 users, 20 citizens, 12 workers, 8 employees, 8 categories, 30 complaints, 45 complaint-category associations, and 22 repairs. A supplemental demo set adds 8 complaints, 12 category links, and 6 repairs without editing the source fixture.
- Responsive React and TypeScript UI with TanStack Query/Table, React Router, Tailwind, Radix UI, and Recharts.

`src/app` contains routes, authentication, and layout. `src/features` contains the role workspaces and management pages. `src/types/model.ts` defines the record and request types. `src/services/api` owns the HTTP contract. `src/services/mock` contains the fixture, policy checks, and analytics.

## Checks and deployment

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

`VITE_USE_MOCK_API` defaults to `true`. Set it to `false` for a workspace that uses MySQL through the backend. Vite forwards `/api/workspace` and `/api/chat` to the backend configured by `CHAT_BACKEND_URL`. On Render, serve the frontend and backend from the same origin for cookie-based sessions. See [database setup](../backend/README.md#local-setup).

For a Vercel demo, select the Vite preset, use `npm ci` and `npm run build`, and serve `dist`. The existing SPA rewrite config supports direct frontend routes.

## Documentation

- [API contract](docs/API_CONTRACT.md)
- [Database model and ER diagram](docs/DATABASE_MODEL.md)
- [Frontend guide](docs/FRONTEND_GUIDE.md)
- [Requirements traceability](docs/REQUIREMENTS_TRACEABILITY.md)
- [Database integration notes](docs/DATABASE_INTEGRATION_NOTES.md)
- [Schema migration summary](docs/SCHEMA_MIGRATION_SUMMARY.md)
