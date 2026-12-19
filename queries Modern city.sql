-- Display complaints with citizen, worker, and employee information
SELECT
    C.ComplaintID,
    CI.FirstName AS CitizenFirstName,
    CI.LastName AS CitizenLastName,
    W.FirstName AS WorkerFirstName,
    W.LastName AS WorkerLastName,
    E.FirstName AS EmployeeFirstName,
    E.LastName AS EmployeeLastName,
    C.ComplaintText,
    C.Status,
    C.CreatedAt
FROM Complaints C
LEFT JOIN Citizens CI ON C.CitizenID = CI.CitizenID
LEFT JOIN Workers W ON C.WorkerID = W.WorkerID
LEFT JOIN Employees E ON C.EmployeeID = E.EmployeeID;


-- Count complaints by status
SELECT
    Status,
    COUNT(*) AS TotalComplaints
FROM Complaints
GROUP BY Status
ORDER BY TotalComplaints DESC;


-- Count complaints in each category
SELECT
    Cat.CategoryName,
    COUNT(CC.ComplaintID) AS TotalComplaints
FROM Categories Cat
LEFT JOIN ComplaintCategories CC
    ON Cat.CategoryID = CC.CategoryID
GROUP BY Cat.CategoryID, Cat.CategoryName
ORDER BY TotalComplaints DESC;


-- Count assigned complaints for each worker
SELECT
    W.WorkerID,
    W.FirstName,
    W.LastName,
    W.Specialization,
    COUNT(C.ComplaintID) AS AssignedComplaints
FROM Workers W
LEFT JOIN Complaints C ON W.WorkerID = C.WorkerID
GROUP BY
    W.WorkerID,
    W.FirstName,
    W.LastName,
    W.Specialization
ORDER BY AssignedComplaints DESC;


-- Display repair details with complaint and worker information
SELECT
    R.RepairID,
    R.RepairDescription,
    R.Status AS RepairStatus,
    C.ComplaintID,
    C.ComplaintText,
    W.FirstName AS WorkerFirstName,
    W.LastName AS WorkerLastName
FROM Repairs R
LEFT JOIN Complaints C ON R.ComplaintID = C.ComplaintID
JOIN Workers W ON R.WorkerID = W.WorkerID;


-- Display pending and in-progress complaints
SELECT
    ComplaintID,
    ComplaintText,
    Status,
    CreatedAt
FROM Complaints
WHERE Status IN ('Pending', 'In Progress')
ORDER BY CreatedAt ASC;


-- Display citizens with more complaints than the average
SELECT
    CI.CitizenID,
    CI.FirstName,
    CI.LastName,
    COUNT(C.ComplaintID) AS TotalComplaints
FROM Citizens CI
JOIN Complaints C ON CI.CitizenID = C.CitizenID
GROUP BY CI.CitizenID, CI.FirstName, CI.LastName
HAVING COUNT(C.ComplaintID) > (
    SELECT AVG(ComplaintCount)
    FROM (
        SELECT COUNT(C2.ComplaintID) AS ComplaintCount
        FROM Citizens CI2
        LEFT JOIN Complaints C2
            ON CI2.CitizenID = C2.CitizenID
        GROUP BY CI2.CitizenID
    ) AS CitizenCounts
)
ORDER BY TotalComplaints DESC;


-- Count complaints managed by each employee
SELECT
    E.EmployeeID,
    E.FirstName,
    E.LastName,
    E.Position,
    COUNT(C.ComplaintID) AS ManagedComplaints
FROM Employees E
LEFT JOIN Complaints C ON E.EmployeeID = C.EmployeeID
GROUP BY
    E.EmployeeID,
    E.FirstName,
    E.LastName,
    E.Position
ORDER BY ManagedComplaints DESC;


-- Find workers who have not performed any repairs
SELECT
    W.WorkerID,
    W.FirstName,
    W.LastName,
    W.Specialization
FROM Workers W
WHERE NOT EXISTS (
    SELECT 1
    FROM Repairs R
    WHERE R.WorkerID = W.WorkerID
);


-- Display complaints associated with multiple categories
SELECT
    C.ComplaintID,
    C.ComplaintText,
    COUNT(CC.CategoryID) AS TotalCategories
FROM Complaints C
JOIN ComplaintCategories CC
    ON C.ComplaintID = CC.ComplaintID
GROUP BY C.ComplaintID, C.ComplaintText
HAVING COUNT(CC.CategoryID) > 1
ORDER BY TotalCategories DESC;


-- Monthly complaints
SELECT DATE_FORMAT(CreatedAt, '%Y-%m') AS Month, COUNT(*) AS Total
FROM Complaints WHERE CreatedAt IS NOT NULL
GROUP BY DATE_FORMAT(CreatedAt, '%Y-%m') ORDER BY Month;

-- Repair status totals
SELECT Status, COUNT(*) AS Total FROM Repairs GROUP BY Status;

-- Complaints without repairs
SELECT COUNT(*) AS Total FROM Complaints c
WHERE NOT EXISTS (SELECT 1 FROM Repairs r WHERE r.ComplaintID = c.ComplaintID);

-- Completed repairs by worker
SELECT w.WorkerID, w.FirstName, w.LastName, COUNT(r.RepairID) AS Total
FROM Workers w LEFT JOIN Repairs r ON r.WorkerID = w.WorkerID AND r.Status = 'Completed'
GROUP BY w.WorkerID, w.FirstName, w.LastName ORDER BY Total DESC;

-- Worker workload above average
WITH Workload AS (
  SELECT w.WorkerID, w.FirstName, w.LastName, COUNT(c.ComplaintID) AS Total
  FROM Workers w LEFT JOIN Complaints c ON c.WorkerID = w.WorkerID
  GROUP BY w.WorkerID, w.FirstName, w.LastName
)
SELECT * FROM Workload WHERE Total > (SELECT AVG(Total) FROM Workload)
ORDER BY Total DESC;

-- Open repairs by worker
SELECT w.WorkerID, w.FirstName, w.LastName, COUNT(r.RepairID) AS Total
FROM Workers w LEFT JOIN Repairs r ON r.WorkerID = w.WorkerID
  AND r.Status IN ('Pending', 'In Progress')
GROUP BY w.WorkerID, w.FirstName, w.LastName
ORDER BY Total DESC;

-- Count one citizen's complaints
SELECT count_citizen_complaints(507) AS TotalComplaints;

-- Show complaint status history
SELECT HistoryID, ComplaintID, OldStatus, NewStatus, ChangedAt
FROM ComplaintStatusHistory
ORDER BY HistoryID DESC;
