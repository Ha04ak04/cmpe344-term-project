import { readJson, validId } from './http.js';

const repairStatuses = new Set(['Pending', 'In Progress', 'Completed', 'Cancelled']);
const stats = new Map([
  ['complaint-statuses', 'SELECT Status, COUNT(*) AS Total FROM Complaints GROUP BY Status ORDER BY Total DESC'],
  ['category-volume', `SELECT c.CategoryID, c.CategoryName, COUNT(cc.ComplaintID) AS Total
    FROM Categories c LEFT JOIN ComplaintCategories cc ON cc.CategoryID = c.CategoryID
    GROUP BY c.CategoryID, c.CategoryName ORDER BY Total DESC, c.CategoryName`],
  ['worker-repairs', `SELECT w.WorkerID, w.FirstName, w.LastName, COUNT(r.RepairID) AS Total
    FROM Workers w LEFT JOIN Repairs r ON r.WorkerID = w.WorkerID
    GROUP BY w.WorkerID, w.FirstName, w.LastName ORDER BY Total DESC, w.WorkerID`],
  ['monthly-complaints', `SELECT DATE_FORMAT(CreatedAt, '%Y-%m') AS Month, COUNT(*) AS Total
    FROM Complaints WHERE CreatedAt IS NOT NULL GROUP BY Month ORDER BY Month`],
  ['complaints-without-repairs', `SELECT COUNT(*) AS Total FROM Complaints c
    WHERE NOT EXISTS (SELECT 1 FROM Repairs r WHERE r.ComplaintID = c.ComplaintID)`],
]);

const denied = [403, { error: 'Permission denied' }];
const missing = [404, { error: 'Record not found' }];
const invalid = [400, { error: 'Invalid fields or ID' }];
const fields = 'RepairID, ComplaintID, WorkerID, RepairDescription, Status, CreatedAt, UpdatedAt';
const directories = new Map([
  ['/api/citizens', 'SELECT CitizenID, FirstName, LastName FROM Citizens ORDER BY FirstName, LastName, CitizenID LIMIT 100'],
  ['/api/workers', 'SELECT WorkerID, FirstName, LastName, Specialization FROM Workers ORDER BY FirstName, LastName, WorkerID LIMIT 100'],
  ['/api/employees', 'SELECT EmployeeID, FirstName, LastName, Position FROM Employees ORDER BY FirstName, LastName, EmployeeID LIMIT 100'],
]);

function methodNotAllowed(allow) {
  return [405, { error: 'Method not allowed' }, { Allow: allow }];
}

async function repairResponse(request, db, user, match) {
  if (user.Usertype === 'CITIZEN') return denied;
  const employee = user.Usertype === 'EMPLOYEE';
  const id = match[1] ? Number(match[1]) : null;
  if (id !== null && !validId(id)) return invalid;
  const scope = employee ? '' : ' AND WorkerID = ?';
  const args = employee ? [] : [user.WorkerID];
  const method = request.method;

  if (method === 'GET') {
    const filter = id === null ? '' : ' AND RepairID = ?';
    const [rows] = await db.execute(
      'SELECT ' + fields + ' FROM Repairs WHERE 1=1' + scope + filter +
        ' ORDER BY CreatedAt DESC, RepairID DESC LIMIT 100',
      id === null ? args : [...args, id],
    );
    return id === null ? [200, rows] : rows.length ? [200, rows[0]] : missing;
  }

  if (method === 'PATCH' && id !== null) {
    const { status } = await readJson(request);
    if (!repairStatuses.has(status)) return invalid;
    if (!employee && !['In Progress', 'Completed'].includes(status)) return denied;
    const [changed] = await db.execute(
      'UPDATE Repairs SET Status = ? WHERE RepairID = ?' + scope, [status, id, ...args],
    );
    return changed.affectedRows ? [200, { repairId: id, status }] : missing;
  }

  const allowed = id === null ? 'GET, POST' : 'GET, PUT, PATCH, DELETE';
  if (!allowed.split(', ').includes(method)) return methodNotAllowed(allowed);
  if (!employee) return denied;

  if (method === 'DELETE') {
    if (!user.IsAdmin) return denied;
    const [deleted] = await db.execute('DELETE FROM Repairs WHERE RepairID = ?', [id]);
    return deleted.affectedRows ? [200, { repairId: id }] : missing;
  }

  const { repairId, complaintId = null, workerId, repairDescription, status = 'Pending' } = await readJson(request);
  const description = typeof repairDescription === 'string' ? repairDescription.trim() : '';
  if (!validId(workerId) || (complaintId !== null && !validId(complaintId)) ||
      !description || !repairStatuses.has(status)) return invalid;
  const values = [complaintId, workerId, description, status];
  if (method === 'POST') {
    if (!validId(repairId)) return invalid;
    await db.execute(
      'INSERT INTO Repairs (RepairID, ComplaintID, WorkerID, RepairDescription, Status) VALUES (?, ?, ?, ?, ?)',
      [repairId, ...values],
    );
    return [201, { repairId }, { Location: '/api/repairs/' + repairId }];
  }

  const [changed] = await db.execute(
    'UPDATE Repairs SET ComplaintID = ?, WorkerID = ?, RepairDescription = ?, Status = ? WHERE RepairID = ?',
    [...values, id],
  );
  return changed.affectedRows ? [200, { repairId: id }] : missing;
}

export async function operationsResponse(request, path, db, user) {
  const directory = directories.get(path);
  if (directory) {
    if (user.Usertype !== 'EMPLOYEE') return denied;
    if (request.method !== 'GET') return methodNotAllowed('GET');
    const [rows] = await db.execute(directory);
    return [200, rows];
  }

  const stat = path.startsWith('/api/stats/') && stats.get(path.slice('/api/stats/'.length));
  if (stat) {
    if (user.Usertype !== 'EMPLOYEE') return denied;
    if (request.method !== 'GET') return methodNotAllowed('GET');
    const [rows] = await db.execute(stat);
    return [200, rows];
  }

  const repair = /^\/api\/repairs(?:\/(\d+))?$/.exec(path);
  if (repair) return repairResponse(request, db, user, repair);

  const category = /^\/api\/complaints\/(\d+)\/categories(?:\/(\d+))?$/.exec(path);
  if (!category) return null;
  const complaintId = Number(category[1]);
  const categoryId = category[2] ? Number(category[2]) : null;
  if (!validId(complaintId) || (categoryId !== null && !validId(categoryId))) return invalid;
  if (user.Usertype !== 'EMPLOYEE') return denied;
  if (categoryId === null) {
    if (request.method !== 'GET') return methodNotAllowed('GET');
    const [rows] = await db.execute(
      `SELECT c.CategoryID, c.CategoryName, c.Description FROM Categories c
       JOIN ComplaintCategories cc ON c.CategoryID = cc.CategoryID WHERE cc.ComplaintID = ?
       ORDER BY c.CategoryName`, [complaintId],
    );
    return [200, rows];
  }

  if (request.method === 'PUT') {
    await db.execute(
      `INSERT INTO ComplaintCategories (ComplaintID, CategoryID) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE CategoryID = ComplaintCategories.CategoryID`, [complaintId, categoryId],
    );
    return [200, { complaintId, categoryId }];
  }
  if (request.method === 'DELETE') {
    const [deleted] = await db.execute(
      'DELETE FROM ComplaintCategories WHERE ComplaintID = ? AND CategoryID = ?', [complaintId, categoryId],
    );
    return deleted.affectedRows ? [200, { complaintId, categoryId }] : missing;
  }
  return methodNotAllowed('PUT, DELETE');
}
