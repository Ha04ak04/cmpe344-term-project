# Modern City database model

The MySQL-style DDL determines field names, types, and constraints. The TypeScript model uses the same names. The credential column remains backend-only.

| Table | Columns |
| --- | --- |
| Users | UserID INT PK, Username VARCHAR(50) required, PasswordHash VARCHAR(255) required and backend-only, Email VARCHAR(100) required and unique, CreatedAt TIMESTAMP, UpdatedAt TIMESTAMP, Usertype VARCHAR(20) required and checked |
| Citizens | CitizenID INT PK, UserID INT required unique FK, FirstName and LastName VARCHAR(50) required, DateOfBirth DATE required, Address VARCHAR(255) nullable, PhoneNumber VARCHAR(15) nullable |
| Workers | WorkerID INT PK, UserID INT required unique FK, FirstName and LastName VARCHAR(50) required, Department VARCHAR(50) nullable, HireDate DATE required, Specialization VARCHAR(100) nullable and checked |
| Employees | EmployeeID INT PK, UserID INT required unique FK, FirstName and LastName VARCHAR(50) required, Position VARCHAR(50) nullable, HireDate DATE required |
| Complaints | ComplaintID INT PK, CitizenID, WorkerID and EmployeeID nullable INT FKs, ComplaintText TEXT required, Status VARCHAR(20) nullable and checked, CreatedAt TIMESTAMP, UpdatedAt TIMESTAMP |
| Categories | CategoryID INT PK, CategoryName VARCHAR(100) required and unique, Description VARCHAR(200) nullable |
| ComplaintCategories | ComplaintID and CategoryID INT FKs and composite PK |
| Repairs | RepairID INT PK, ComplaintID nullable INT FK, WorkerID required INT FK, RepairDescription TEXT required, Status VARCHAR(20) nullable and checked, CreatedAt TIMESTAMP, UpdatedAt TIMESTAMP |

```mermaid
erDiagram
  USERS ||--o| CITIZENS : "has citizen subtype"
  USERS ||--o| WORKERS : "has worker subtype"
  USERS ||--o| EMPLOYEES : "has employee subtype"
  CITIZENS o|--o{ COMPLAINTS : submits
  WORKERS o|--o{ COMPLAINTS : "receives assignment"
  EMPLOYEES o|--o{ COMPLAINTS : manages
  COMPLAINTS ||--o{ COMPLAINT_CATEGORIES : classifies
  CATEGORIES ||--o{ COMPLAINT_CATEGORIES : "applies to"
  COMPLAINTS o|--o{ REPAIRS : "has repair"
  WORKERS ||--o{ REPAIRS : performs
```

The subtype relationships are disjoint and total across the three subtype tables. Each account needs exactly one matching subtype. An individual subtype relationship is optional from the parent because an account can be of another type. A user's ID and a subtype's ID are independent.

- Usertype values are `CITIZEN`, `WORKER`, and `EMPLOYEE`.
- Complaint statuses are `Pending`, `In Progress`, `Resolved`, `Closed`, and `Rejected`.
- Repair statuses are `Pending`, `In Progress`, `Completed`, and `Cancelled`.
- Both statuses default to `Pending` when omitted. The DDL permits explicit NULL. Timestamp columns default to the current timestamp, and updated timestamps have an ON UPDATE clause.
- Worker specializations are `ELECTRICIAN`, `PLUMBER`, `ROAD MAINTENANCE`, `STREET LIGHT MAINTENANCE`, and `GARBAGE COLLECTION`.
- The complaint worker and repair worker are separate foreign keys. A complaint may have multiple repairs and zero or more category links.
