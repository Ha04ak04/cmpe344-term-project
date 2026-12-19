-- Keep a record of complaint status changes.
CREATE TABLE IF NOT EXISTS ComplaintStatusHistory (
  HistoryID BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ComplaintID INT NOT NULL,
  OldStatus VARCHAR(20),
  NewStatus VARCHAR(20),
  ChangedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_complaint_history (ComplaintID, ChangedAt)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4;
