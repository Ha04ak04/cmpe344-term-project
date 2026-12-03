# Frontend guide

## App structure

The router uses the existing query-backed session and route gate. User types are derived from Users.Usertype. The employee receives the management sidebar, the worker sees assigned complaints, repairs and performance, and the citizen sees their own complaints and submission entry point. Production permissions must be checked by the API independently.

Shared shells, responsive navigation, tables, charts, badges, confirmation dialogs and form controls live in `src/app` and `src/components`. The complaint form stores selected category IDs as chips and submits the whole set with the complaint. Repair and complaint status controls write independently. Table presentation generates previews directly from ComplaintText and RepairDescription.

## Service flow

`src/hooks/data.ts` caches lists and details, forwards abort signals, and invalidates data after writes. `src/services/api/contract.ts` defines typed transport methods. `src/services/api/index.ts` chooses between browser mock and HTTP clients. `src/services/mock/service.ts` preserves explicit subtype and junction relationships and commits related changes in one localStorage snapshot. The overview and analytics use calculations in `src/services/mock/analytics.ts`.

The fixture is a sanitized transcription of DML rows. The demo credentials are independent aliases. Newly created demo accounts use a separate browser-local verifier store within the demo snapshot. Browser-local auth is for testing.

## Connect the backend

1. Confirm [database integration decisions](DATABASE_INTEGRATION_NOTES.md) and [endpoint contracts](API_CONTRACT.md).
2. Update the adapter mapping for actual endpoint and payload conventions.
3. Set `VITE_USE_MOCK_API=false` and the API origin.
4. Verify account and subtype creation, junction replacement, FK enforcement, independent repair transitions, access scope, and every analytics result with known test fixtures.
5. For larger datasets, coordinate server-side tables and joins before limiting collection responses.
