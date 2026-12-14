# Smart City Management System Backend

Node.js 24 REST API for the team's MySQL schema. The GitHub repository contains the canonical DDL and sample DML.

## Local setup

1. Create a development MySQL database and run the team's DDL. Import the sample DML if you want example records.
2. Run `sql/002_api_sessions.mysql.sql` against the same database.
3. From the backend directory, run the following commands.

```powershell
npm install
Copy-Item .env.example .env
```

Set `DATABASE_URL` to the provider's MySQL connection URI. Set `FRONTEND_ORIGIN` to the exact browser origin, such as `http://localhost:5173`, when the UI is served separately. Configure secrets in the cloud service's environment and set `HOST=0.0.0.0` behind its HTTPS endpoint when deploying. The default bind address is localhost.

```powershell
npm test
npm start
```

`GET /api/health` checks the HTTP process. `GET /api/ready` checks whether MySQL answers a query. The HTTP tests use an injected database double.

## Project chatbot

Start the backend and open `http://localhost:3000/chat`. The chat page works without MySQL or an API key on a server started without `DATABASE_URL`. It matches Arabic, English, and Turkish questions to a built-in knowledge base about the project, including user roles, complaints, repairs, sign-in, and statistics. It gives general guidance and has no access to individual complaints or live records.

The project frontend can link to `/chat` on the backend, or send a JSON request to `POST /api/chat`:

```json
{ "question": "كيف أقدّم شكوى؟" }
```

Questions can contain up to 400 characters. Optionally send `language` (`ar`, `en`, or `tr`) to select a reply language. When omitted, the assistant infers the reply language from the question. The response includes `answer`, `language`, `topic` (or null for an unknown question), and suggested questions in `suggestions`. Send the returned `topic` with a follow-up such as “tell me more” to keep the same subject. For a frontend hosted separately, use the backend URL and set `FRONTEND_ORIGIN` to the frontend origin.

## Sign-in setup

The login endpoint expects scrypt hashes. For a development user that already exists in `Users`, run the command below from PowerShell 7. The user's profile row should exist in the table corresponding to their role.

```powershell
Read-Host 'Development account password' -MaskInput | npm run set-password -- user@example.com
```

This updates the hash for that account and revokes its sessions. Use 12–256 characters. Login accepts JSON with `email` and `password`, then returns an eight-hour bearer token. Send it as `Authorization: Bearer <token>` on protected requests. Logout revokes the token.

## API

| Method | Route | Access |
| --- | --- | --- |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Signed in |
| POST | /api/auth/logout | Signed in |
| GET | /api/categories | Signed in |
| GET | /api/complaints and /api/complaints/:id | Citizen's own, worker's assigned, or employee |
| POST | /api/complaints | Citizen or employee |
| PUT, DELETE | /api/complaints/:id | Employee |
| GET | /api/complaints/:id/categories | Employee |
| PUT, DELETE | /api/complaints/:id/categories/:categoryId | Employee |
| GET | /api/repairs and /api/repairs/:id | Worker's assigned or employee |
| POST | /api/repairs | Employee |
| PUT, DELETE | /api/repairs/:id | Employee |
| PATCH | /api/repairs/:id | Assigned worker or employee |
| GET | /api/citizens, /api/workers, /api/employees | Employee |
| GET | /api/stats/:report | Employee |

For complaints, send `complaintText` and, on POST, a unique positive `complaintId`. Employees can set `citizenId`, `workerId`, `employeeId` and `status`. Citizen submissions are assigned to their own profile and start as `Pending`. The complaint statuses are `Pending`, `In Progress`, `Resolved`, `Closed`, and `Rejected`.

For repairs, POST requires `repairId`, `workerId` and `repairDescription`. PUT uses the ID in the URL. Both accept optional `complaintId` and `status`. PATCH accepts `status` only. Repair statuses are `Pending`, `In Progress`, `Completed`, and `Cancelled`. Workers can choose `In Progress` or `Completed` on their assigned repairs. PUT replaces the editable fields. The team's schema uses explicit numeric IDs.

The five statistical reports are `complaint-statuses`, `category-volume`, `worker-repairs`, `monthly-complaints`, and `complaints-without-repairs`.

Read responses use the team's column names. Complaint, repair and directory lists return up to 100 records. Deleting a complaint with dependent records returns `409`.
