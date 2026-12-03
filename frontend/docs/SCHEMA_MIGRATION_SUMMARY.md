# Schema migration summary

| Previous frontend | Current frontend |
| --- | --- |
| Administrator managed operations. Maintenance employee performed work. | EMPLOYEE manages operations. WORKER performs repairs. CITIZEN submits complaints. |
| Flat role-linked user row with a shared name and department reference | Users plus separate Citizens, Workers, and Employees subtype entities. Account and subtype IDs stay distinct. |
| Incident title, description, priority, district, address and resolution timestamp | Complaints use ComplaintText, nullable subtype links, exact DDL status, and create/update timestamps. |
| One category on the report | Multiple categories via the ComplaintCategories composite key. Complaint writes replace the set atomically. |
| One active work order and automatic report resolution when work completed | Multiple repairs per complaint. Repair worker and complaint worker are independent. Complaint status is set separately. |
| District, department and role management | People directories and account management. Worker department is a field and filter. |
| District, expense and resolution-time metrics | Seven queries supported by the actual complaint, subtype, junction and repair fields. |
| Generated provisional fixture and v1 browser storage | Sanitized DML-derived fixture and versioned v2 storage and session keys. |

The migration keeps the existing shell, responsive drawer, protected routes, query and mutation hooks, tables, chart components, dialogs, and Vite/Vercel configuration. Feature routes now use /complaints and /repairs. The previous mock records and sessions are incompatible, so v2 ignores the v1 keys and starts with the DML fixture. Existing v1 keys remain in browser storage.
