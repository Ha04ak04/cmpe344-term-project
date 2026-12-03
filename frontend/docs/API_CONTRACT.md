# Provisional Modern City HTTP contracts

The frontend uses the database's PascalCase field names and exact status strings. HTTP paths and envelopes are provisional. Centralize mappings in `src/services/api/index.ts` if the backend chooses a different convention.

## Authentication and accounts

| Method and path | Request and result |
| --- | --- |
| POST /api/auth/login | Sends `{email,password,remember}`. Returns a session. |
| POST /api/auth/register | Sends `{Username,Email,password,FirstName,LastName,DateOfBirth,Address,PhoneNumber}`. Creates the user and citizen subtype atomically, then returns a session. |
| POST /api/auth/logout | Clears the session and returns 204. |
| GET /api/auth/me | Returns a session or 401. |
| PATCH /api/auth/me | Updates account identity and appropriate subtype fields. Returns the updated session. |
| POST /api/users | Receives `{Username,Email,password,Usertype,profile}`. Client omits database-generated identity values. The backend returns the account after creating the subtype transactionally. |
| PATCH /api/users/:id | Updates `Username` and `Email`. |
| PATCH /api/workers/:id | Updates worker subtype fields using WorkerID. |
| DELETE /api/users/:id | Removes an eligible account and its subtype in a transaction. Returns 204. |

Session envelope: `{user,profile,role,full_name}`. User data omits the database credential field. Role is derived from `user.Usertype`. Requests assume a secure cookie session with credentialed CORS when necessary. Production must authorize every read and write server-side.

## Resources

GET lists return `{items,total}` with all accessible rows for this demo-oriented client. Details use `GET /api/:resource/:id`.

Collections are `users`, `citizens`, `workers`, `employees`, `complaints`, `categories`, `complaint-categories`, and `repairs`. Citizen and employee directories are read-only for management in this permission draft. Workers may only read assigned complaints and their repairs. Citizens may read their own complaints and scoped repair summaries.

| Mutation | Contract |
| --- | --- |
| POST /api/complaints | `{ComplaintText,CategoryIDs,CitizenID?,WorkerID?,EmployeeID?,Status?}` |
| PATCH /api/complaints/:id | Same form payload. `CategoryIDs` replaces junction associations as part of the complaint transaction. |
| DELETE /api/complaints/:id | Deletes eligible complaint and junction rows together. Linked repairs must first be detached or removed. |
| GET /api/complaints/:id/repairs | Returns authorized summaries containing `RepairID,ComplaintID,Status,CreatedAt,UpdatedAt`. |
| POST /api/repairs and PATCH /api/repairs/:id | `{ComplaintID,WorkerID,RepairDescription,Status?}`. A repair can be unlinked. |
| DELETE /api/repairs/:id | Employee removes a repair. |
| POST /api/categories and PATCH /api/categories/:id | `{CategoryName,Description}` |
| DELETE /api/categories/:id | Rejects linked categories to preserve referential integrity. |

Example creation request for a citizen:

```json
{"ComplaintText":"Water is collecting near the streetlight.","CategoryIDs":[10,74]}
```

The backend sets CitizenID from the authenticated subtype and defaults status to Pending. A complete replacement of category associations uses PATCH with `CategoryIDs`. If a separate category-only API is desired, propose `PUT /api/complaints/:id/categories` with `{CategoryIDs}` as a replacement operation. Keep combined creation and editing atomic even if a separate endpoint is offered.

## Management analytics

GET paths below are under `/api/analytics`. Results are arrays of `{name,value}` rows, with `id` for subtype results and `percentage` for status results. Overview returns dashboard metrics and chart series.

| Path | Result |
| --- | --- |
| overview | Totals, trend, statuses, category counts, worker workload, managing employee counts |
| complaints-per-category | Distinct ComplaintID count per category |
| complaints-by-status | Count and percentage across all complaints including any NULL group |
| completed-repairs-per-worker | Completed repairs per WorkerID |
| workers-above-average | Workers above the mean assigned complaint count across all workers |
| complaints-per-employee | Complaint count per EmployeeID |
| complaints-per-citizen | Complaint count per CitizenID |
| workers-with-open-repairs?threshold=1 | Workers with strictly more Pending/In Progress repairs than the requested threshold |

Use standard 401, 403, 404, 409 and 422 statuses with `{"message":"Human-readable explanation"}`. Writes return changed records. Deletes and logout may return 204. Frontend table filtering, sorting, and pagination currently operate over role-scoped lists.
