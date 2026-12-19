-- MySQL examples for the Smart City project.
-- The first function and trigger are already installed on Railway.
-- The additional examples are not installed on the live database.
-- Run this file only on a fresh test database with the project schema.

-- Count a citizen's complaints.
CREATE FUNCTION count_citizen_complaints(p_citizen_id INT)
RETURNS BIGINT
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
RETURN (SELECT COUNT(*) FROM Complaints WHERE CitizenID = p_citizen_id);

-- Store complaint status changes.
CREATE TABLE IF NOT EXISTS ComplaintStatusHistory (
  HistoryID BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ComplaintID INT NOT NULL,
  OldStatus VARCHAR(20),
  NewStatus VARCHAR(20),
  ChangedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_complaint_history (ComplaintID, ChangedAt)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4;

-- Log a complaint status change.
CREATE TRIGGER log_complaint_status_change
AFTER UPDATE ON Complaints
FOR EACH ROW
INSERT INTO ComplaintStatusHistory (ComplaintID, OldStatus, NewStatus)
SELECT NEW.ComplaintID, OLD.Status, NEW.Status
WHERE NOT (OLD.Status <=> NEW.Status);

-- Count a citizen's open complaints.
CREATE FUNCTION count_citizen_open_complaints(p_citizen_id INT)
RETURNS BIGINT
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
RETURN (SELECT COUNT(*) FROM Complaints
        WHERE CitizenID = p_citizen_id AND Status IN ('Pending', 'In Progress'));

-- Count a worker's open repairs.
CREATE FUNCTION count_worker_open_repairs(p_worker_id INT)
RETURNS BIGINT
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
RETURN (SELECT COUNT(*) FROM Repairs
        WHERE WorkerID = p_worker_id AND Status IN ('Pending', 'In Progress'));

-- Store repair status changes.
CREATE TABLE IF NOT EXISTS RepairStatusHistory (
  HistoryID BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  RepairID INT NOT NULL,
  OldStatus VARCHAR(20),
  NewStatus VARCHAR(20),
  ChangedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_repair_history (RepairID, ChangedAt)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4;

-- Log a repair status change.
CREATE TRIGGER log_repair_status_change
AFTER UPDATE ON Repairs
FOR EACH ROW
INSERT INTO RepairStatusHistory (RepairID, OldStatus, NewStatus)
SELECT NEW.RepairID, OLD.Status, NEW.Status
WHERE NOT (OLD.Status <=> NEW.Status);

-- Trim complaint text before saving.
CREATE TRIGGER trim_new_complaint_text
BEFORE INSERT ON Complaints
FOR EACH ROW
SET NEW.ComplaintText = TRIM(NEW.ComplaintText);

-- Try the functions with IDs in the test database.
SELECT count_citizen_complaints(507) AS TotalComplaints;
SELECT count_citizen_open_complaints(507) AS OpenComplaints;
SELECT count_worker_open_repairs(276) AS OpenRepairs;

-- View recorded changes.
SELECT * FROM ComplaintStatusHistory ORDER BY HistoryID DESC;
SELECT * FROM RepairStatusHistory ORDER BY HistoryID DESC;
