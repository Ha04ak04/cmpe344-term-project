-- Count complaints for a citizen.
CREATE FUNCTION count_citizen_complaints(p_citizen_id INT)
RETURNS BIGINT
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
RETURN (SELECT COUNT(*) FROM Complaints WHERE CitizenID = p_citizen_id)
