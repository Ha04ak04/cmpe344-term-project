const reports = new Map([
  ["/reports/complaint-details", "SELECT\n    C.ComplaintID,\n    CI.FirstName AS CitizenFirstName,\n    CI.LastName AS CitizenLastName,\n    W.FirstName AS WorkerFirstName,\n    W.LastName AS WorkerLastName,\n    E.FirstName AS EmployeeFirstName,\n    E.LastName AS EmployeeLastName,\n    C.ComplaintText,\n    C.Status,\n    C.CreatedAt\nFROM Complaints C\nLEFT JOIN Citizens CI ON C.CitizenID = CI.CitizenID\nLEFT JOIN Workers W ON C.WorkerID = W.WorkerID\nLEFT JOIN Employees E ON C.EmployeeID = E.EmployeeID"],
  ["/reports/complaints-by-status", "SELECT\n    Status,\n    COUNT(*) AS TotalComplaints\nFROM Complaints\nGROUP BY Status\nORDER BY TotalComplaints DESC"],
  ["/reports/complaints-by-category", "SELECT\n    Cat.CategoryName,\n    COUNT(CC.ComplaintID) AS TotalComplaints\nFROM Categories Cat\nLEFT JOIN ComplaintCategories CC\n    ON Cat.CategoryID = CC.CategoryID\nGROUP BY Cat.CategoryID, Cat.CategoryName\nORDER BY TotalComplaints DESC"],
  ["/reports/worker-assignments", "SELECT\n    W.WorkerID,\n    W.FirstName,\n    W.LastName,\n    W.Specialization,\n    COUNT(C.ComplaintID) AS AssignedComplaints\nFROM Workers W\nLEFT JOIN Complaints C ON W.WorkerID = C.WorkerID\nGROUP BY\n    W.WorkerID,\n    W.FirstName,\n    W.LastName,\n    W.Specialization\nORDER BY AssignedComplaints DESC"],
  ["/reports/repair-details", "SELECT\n    R.RepairID,\n    R.RepairDescription,\n    R.Status AS RepairStatus,\n    C.ComplaintID,\n    C.ComplaintText,\n    W.FirstName AS WorkerFirstName,\n    W.LastName AS WorkerLastName\nFROM Repairs R\nLEFT JOIN Complaints C ON R.ComplaintID = C.ComplaintID\nJOIN Workers W ON R.WorkerID = W.WorkerID"],
  ["/reports/open-complaints", "SELECT\n    ComplaintID,\n    ComplaintText,\n    Status,\n    CreatedAt\nFROM Complaints\nWHERE Status IN ('Pending', 'In Progress')\nORDER BY CreatedAt ASC"],
  ["/reports/citizens-above-average", "SELECT\n    CI.CitizenID,\n    CI.FirstName,\n    CI.LastName,\n    COUNT(C.ComplaintID) AS TotalComplaints\nFROM Citizens CI\nJOIN Complaints C ON CI.CitizenID = C.CitizenID\nGROUP BY CI.CitizenID, CI.FirstName, CI.LastName\nHAVING COUNT(C.ComplaintID) > (\n    SELECT AVG(ComplaintCount)\n    FROM (\n        SELECT COUNT(C2.ComplaintID) AS ComplaintCount\n        FROM Citizens CI2\n        LEFT JOIN Complaints C2\n            ON CI2.CitizenID = C2.CitizenID\n        GROUP BY CI2.CitizenID\n    ) AS CitizenCounts\n)\nORDER BY TotalComplaints DESC"],
  ["/reports/employee-assignments", "SELECT\n    E.EmployeeID,\n    E.FirstName,\n    E.LastName,\n    E.Position,\n    COUNT(C.ComplaintID) AS ManagedComplaints\nFROM Employees E\nLEFT JOIN Complaints C ON E.EmployeeID = C.EmployeeID\nGROUP BY\n    E.EmployeeID,\n    E.FirstName,\n    E.LastName,\n    E.Position\nORDER BY ManagedComplaints DESC"],
  ["/reports/workers-without-repairs", "SELECT\n    W.WorkerID,\n    W.FirstName,\n    W.LastName,\n    W.Specialization\nFROM Workers W\nWHERE NOT EXISTS (\n    SELECT 1\n    FROM Repairs R\n    WHERE R.WorkerID = W.WorkerID\n)"],
  ["/reports/complaints-with-multiple-categories", "SELECT\n    C.ComplaintID,\n    C.ComplaintText,\n    COUNT(CC.CategoryID) AS TotalCategories\nFROM Complaints C\nJOIN ComplaintCategories CC\n    ON C.ComplaintID = CC.ComplaintID\nGROUP BY C.ComplaintID, C.ComplaintText\nHAVING COUNT(CC.CategoryID) > 1\nORDER BY TotalCategories DESC"]
]);

export async function teamReportsResponse(request, path, db, user) {
  const sql = reports.get(path.split('?', 1)[0]);
  if (!sql) return null;
  if (user?.Usertype !== 'EMPLOYEE') return [403, { error: 'Permission denied' }];
  if (request.method !== 'GET') return [405, { error: 'Method not allowed' }, { Allow: 'GET' }];
  const [rows] = await db.execute(sql);
  return [200, rows];
}
