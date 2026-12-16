import { readJson, RequestError, validId } from './http.js';

const statuses = new Set(['Pending', 'In Progress', 'Resolved', 'Closed', 'Rejected']);
const fields = 'ComplaintID, CitizenID, WorkerID, EmployeeID, ComplaintText, Status, CreatedAt, UpdatedAt';

async function readComplaint(request) {
  const input = await readJson(request);
  const { citizenId = null, workerId = null, employeeId = null,
    complaintText, status = 'Pending', complaintId } = input ?? {};
  const cleanText = typeof complaintText === 'string' ? complaintText.trim() : '';
  if (!cleanText || cleanText.includes('\0') || !statuses.has(status) ||
      [citizenId, workerId, employeeId].some(id => id !== null && !validId(id))) {
    throw new RequestError(400, 'Invalid complaint fields');
  }

  return { complaintId, values: [citizenId, workerId, employeeId, cleanText, status] };
}

export async function municipalResponse(request, path, database, user) {
  const categories = path === '/api/categories';
  const collection = path === '/api/complaints';
  const match = /^\/api\/complaints\/(\d+)$/.exec(path);
  if (!categories && !collection && !match) return null;

  const id = match ? Number(match[1]) : null;
  const allowed = categories ? ['GET'] : collection ? ['GET', 'POST'] : ['GET', 'PUT', 'DELETE'];
  const method = request.method;
  if (!allowed.includes(method)) {
    return [405, { error: 'Method not allowed' }, { Allow: allowed.join(', ') }];
  }
  if (match && !validId(id)) return [400, { error: 'Invalid complaint ID' }];
  if (!database) return [503, { error: 'Database is not configured' }];

  const role = user.Usertype;
  if (!categories && method !== 'GET' && role !== 'EMPLOYEE' &&
      !(method === 'POST' && role === 'CITIZEN' && user.CitizenID)) {
    return [403, { error: 'Permission denied' }];
  }
  if (method === 'DELETE' && !user.IsAdmin) return [403, { error: 'Administrator access is required' }];
  const scope = role === 'EMPLOYEE' ? '' : role === 'CITIZEN' ? 'CitizenID = ?' : 'WorkerID = ?';
  const scopeValues = scope ? [role === 'CITIZEN' ? user.CitizenID : user.WorkerID] : [];

  try {
    if (categories) {
      const [rows] = await database.execute('SELECT CategoryID, CategoryName, Description FROM Categories ORDER BY CategoryName');
      return [200, rows];
    }
    if (collection && method === 'GET') {
      const [rows] = await database.execute(
        'SELECT ' + fields + ' FROM Complaints' + (scope ? ' WHERE ' + scope : '') +
          ' ORDER BY CreatedAt DESC, ComplaintID DESC LIMIT 100', scopeValues,
      );
      return [200, rows];
    }
    if (method === 'POST') {
      const { complaintId, values } = await readComplaint(request);
      if (!validId(complaintId)) return [400, { error: 'A positive complaintId is required' }];
      if (role === 'CITIZEN') {
        values.splice(0, 3, user.CitizenID, null, null);
        values[4] = 'Pending';
      }
      await database.execute(
        'INSERT INTO Complaints (ComplaintID, CitizenID, WorkerID, EmployeeID, ComplaintText, Status) VALUES (?, ?, ?, ?, ?, ?)',
        [complaintId, ...values],
      );
      return [201, { complaintId }, { Location: '/api/complaints/' + complaintId }];
    }
    if (method === 'PUT') {
      const { values } = await readComplaint(request);
      const [result] = await database.execute(
        'UPDATE Complaints SET CitizenID = ?, WorkerID = ?, EmployeeID = ?, ComplaintText = ?, Status = ? WHERE ComplaintID = ?',
        [...values, id],
      );
      return result.affectedRows ? [200, { complaintId: id }] : [404, { error: 'Complaint not found' }];
    }
    if (method === 'DELETE') {
      const [result] = await database.execute('DELETE FROM Complaints WHERE ComplaintID = ?', [id]);
      return result.affectedRows ? [200, { complaintId: id }] : [404, { error: 'Complaint not found' }];
    }

    const [rows] = await database.execute('SELECT ' + fields + ' FROM Complaints WHERE ComplaintID = ?' + (scope ? ' AND ' + scope : ''),
      [id, ...scopeValues],
    );
    return rows.length ? [200, rows[0]] : [404, { error: 'Complaint not found' }];
  } catch (error) {
    if (error instanceof RequestError) return [error.status, { error: error.message }];
    if (error.code === 'ER_NO_REFERENCED_ROW_2') return [400, { error: 'Unknown citizen, worker, or employee' }];
    if (error.code === 'ER_DUP_ENTRY') return [409, { error: 'Complaint ID already exists' }];
    if (error.code === 'ER_ROW_IS_REFERENCED_2') return [409, { error: 'Complaint has related records' }];
    console.error('Municipal API database operation failed.');
    return [500, { error: 'Database operation failed' }];
  }
}
