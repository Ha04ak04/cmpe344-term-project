-- Record a status change.
CREATE TRIGGER log_complaint_status_change
AFTER UPDATE ON Complaints
FOR EACH ROW
INSERT INTO ComplaintStatusHistory (ComplaintID, OldStatus, NewStatus)
SELECT NEW.ComplaintID, OLD.Status, NEW.Status
WHERE NOT (OLD.Status <=> NEW.Status)
