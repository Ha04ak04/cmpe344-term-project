# Database integration notes

## SQL and integrity

- The DDL uses MySQL-style CHECK, DEFAULT CURRENT_TIMESTAMP, and ON UPDATE CURRENT_TIMESTAMP clauses. Confirm the target database version enforces the declared checks.
- Integer primary keys have no AUTO_INCREMENT. Agree on a concurrency-safe ID allocation scheme. The frontend demo uses per-resource counters.
- Supplied sample values in PasswordHash appear to be numeric plaintext. The frontend fixture drops the column and its values. Replace the sample credential handling before a real deployment.
- The unique UserID foreign key in each subtype table ensures one row per user within that table. It cannot alone enforce exactly one correct subtype across all three tables. Enforce disjoint subtype membership and create parent and subtype records transactionally.
- The schema supports Employee, Worker, and Citizen. Management permissions are currently assigned to employees. The backend must enforce authorization and data scope for every operation.
- Complaint and repair statuses are nullable in the DDL despite having Pending defaults. The UI displays NULL as Unset. Confirm desired status, assignment, closure, and deletion rules with the team.
- The schema has no repair costs, complaint priorities, districts, or dedicated resolution timestamps. Department is a nullable Workers string.

## DML findings

- The DML contains 45 distinct complaint-category pairs. The request quotes 44. Every pair was retained. Six complaints have no category links, which the DDL permits.
- Complaint 7316 is Resolved and repair 8016 is In Progress. Rejected complaint 3777 also has Pending and In Progress repairs. These sample states remain intact.
- Eleven repairs have a different worker from the linked complaint when both worker IDs are present. Independent worker assignments are permitted by the DDL and should be confirmed as intended business behavior.
- The ERD depicts a mandatory complaint relationship on the repair side. Repairs.ComplaintID is nullable in the DDL, so the frontend allows unlinked repairs.
- Some repair descriptions say work was completed while their status is Pending or Cancelled. The interface displays descriptive text and recorded status independently.
- The DML omits timestamps for users, complaints, and repairs. The fixture fills them with deterministic UTC values in insert order, with equal CreatedAt and UpdatedAt for each row.

## Integration decisions to confirm

Employee status changes are explicit. The mock worker flow allows starting and completing assigned repairs, and repair completion leaves complaint status independent. The team should agree on transition rules, when to close complaints with unfinished repairs, and any automation before enabling it in production.

The database developer still needs to provide the seven actual SQL queries and five database routines. Related backend work includes secure auth, transactional parent/subtype and complaint/category writes, production ID allocation, and integration tests against the live database.
