import { readJson, RequestError, validId } from './http.js';

const complaints = {
  table: 'Complaints',
  id: 'ComplaintID',
  fields: ['ComplaintID', 'CitizenID', 'WorkerID', 'EmployeeID', 'ComplaintText', 'Status', 'CreatedAt', 'UpdatedAt'],
};
const repairs = {
  table: 'Repairs',
  id: 'RepairID',
  fields: ['RepairID', 'ComplaintID', 'WorkerID', 'RepairDescription', 'Status', 'CreatedAt', 'UpdatedAt'],
};
const categories = {
  table: 'Categories',
  id: 'CategoryID',
  fields: ['CategoryID', 'CategoryName', 'Description'],
};
const resources = { complaints, repairs, categories };
const complaintStatuses = new Set(['Pending', 'In Progress', 'Resolved', 'Closed', 'Rejected']);
const repairStatuses = new Set(['Pending', 'In Progress', 'Completed', 'Cancelled']);
const deleted = [204, null];
const unrestricted = { clause: '1 = 1', values: [] };

function assert(condition, status, message) {
  if (!condition) throw new RequestError(status, message);
}

function allow(method, methods) {
  if (methods.includes(method)) return null;
  return [405, { error: 'Method not allowed' }, { Allow: methods.join(', ') }];
}

function isManager(user) {
  return user.Usertype === 'EMPLOYEE';
}

function validateProfile(user) {
  const profileIds = { EMPLOYEE: user.EmployeeID, CITIZEN: user.CitizenID, WORKER: user.WorkerID };
  assert(Object.hasOwn(profileIds, user.Usertype) && validId(profileIds[user.Usertype]),
    403, 'Account profile unavailable.');
}

function complaintScope(user, alias = 'c') {
  if (isManager(user)) return unrestricted;
  const citizen = user.Usertype === 'CITIZEN';
  return { clause: alias + (citizen ? '.CitizenID = ?' : '.WorkerID = ?'), values: [citizen ? user.CitizenID : user.WorkerID] };
}

function scopeFor(resource, user) {
  if (resource === complaints) return complaintScope(user, 'item');
  if (resource === repairs && user.Usertype === 'WORKER') return { clause: 'item.WorkerID = ?', values: [user.WorkerID] };
  if (resource === repairs && user.Usertype === 'CITIZEN') return { clause: 'item.ComplaintID IN (SELECT ComplaintID FROM Complaints WHERE CitizenID = ?)', values: [user.CitizenID] };
  return unrestricted;
}

async function fetchItem(db, resource, id, scope, lock = false) {
  const [rows] = await db.execute(
    `SELECT ${resource.fields.map(field => 'item.' + field).join(', ')}
     FROM ${resource.table} item WHERE item.${resource.id} = ? AND ${scope.clause}${lock ? ' FOR UPDATE' : ''}`,
    [id, ...scope.values],
  );
  assert(rows.length, 404, 'Record not found.');
  return rows[0];
}

async function transaction(db, work) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback().catch(() => undefined);
    throw error;
  } finally {
    connection.release();
  }
}

async function listItems(db, resource, scope) {
  const [items] = await db.execute(
    `SELECT ${resource.fields.map(field => 'item.' + field).join(', ')}
     FROM ${resource.table} item WHERE ${scope.clause} ORDER BY item.${resource.id}`, scope.values,
  );
  return [200, { items, total: items.length }];
}

function requiredText(value, message, limit, utf8 = false) {
  assert(typeof value === 'string', 422, message);
  const text = value.trim();
  const length = utf8 ? Buffer.byteLength(text) : [...text].length;
  assert(text && !text.includes('\0') && length <= limit, 422, message);
  return text;
}

function association(value) {
  assert(value === null || validId(value), 422, 'Select a valid linked record.');
  return value;
}

function itemStatus(value, valid, fallback) {
  if (value === undefined) return fallback;
  assert(value === null || valid.has(value), 422, 'Select a valid status.');
  return value;
}

function categoryIds(input, creating) {
  if (!creating && input === undefined) return undefined;
  assert(Array.isArray(input) && input.every(validId), 422, 'Select valid complaint categories.');
  return [...new Set(input)].sort((left, right) => left - right);
}

async function replaceComplaintCategories(db, complaintId, ids, creating) {
  if (ids === undefined) return;
  if (!creating) await db.execute('DELETE FROM ComplaintCategories WHERE ComplaintID = ?', [complaintId]);
  if (ids.length) {
    await db.execute(
      'INSERT INTO ComplaintCategories (ComplaintID, CategoryID) VALUES ' + ids.map(() => '(?, ?)').join(', '),
      ids.flatMap(id => [complaintId, id]),
    );
  }
}

function canCitizenChange(row) {
  return row.Status === 'Pending' && row.WorkerID === null && row.EmployeeID === null;
}

async function saveComplaint(db, user, id, input, scope) {
  const creating = id === null;
  const manager = isManager(user);
  const ids = categoryIds(input.CategoryIDs, creating);
  const complaintText = input.ComplaintText === undefined && !creating ? undefined :
    requiredText(input.ComplaintText, 'Enter complaint text within the database field limit.', 65_535, true);

  return transaction(db, async connection => {
    const current = creating ? null : await fetchItem(connection, complaints, id, scope, true);
    assert(!current || manager || canCitizenChange(current), 403, 'Only your unassigned pending complaints can be edited.');

    const text = complaintText ?? current?.ComplaintText;
    const citizenId = manager ? association(input.CitizenID === undefined ? current?.CitizenID ?? null : input.CitizenID) : user.CitizenID;
    const workerId = manager ? association(input.WorkerID === undefined ? current?.WorkerID ?? null : input.WorkerID) : null;
    const employeeId = manager ? association(input.EmployeeID === undefined ? current?.EmployeeID ?? null : input.EmployeeID) : null;
    const status = manager ? itemStatus(input.Status, complaintStatuses, current ? current.Status : 'Pending') : 'Pending';
    const values = [citizenId, workerId, employeeId, text, status];

    let complaintId = id;
    if (creating) {
      const [result] = await connection.execute(
        'INSERT INTO Complaints (CitizenID, WorkerID, EmployeeID, ComplaintText, Status) VALUES (?, ?, ?, ?, ?)', values,
      );
      complaintId = result.insertId;
    } else {
      await connection.execute(
        `UPDATE Complaints SET CitizenID = ?, WorkerID = ?, EmployeeID = ?, ComplaintText = ?,
         Status = ?, UpdatedAt = CURRENT_TIMESTAMP WHERE ComplaintID = ?`, [...values, id],
      );
    }

    await replaceComplaintCategories(connection, complaintId, ids, creating);
    return [creating ? 201 : 200, await fetchItem(connection, complaints, complaintId, scope)];
  });
}

async function deleteComplaint(db, user, id, scope) {
  return transaction(db, async connection => {
    const row = await fetchItem(connection, complaints, id, scope, true);
    assert(isManager(user) || canCitizenChange(row), 403, 'Only your unassigned pending complaints can be deleted.');
    await connection.execute('DELETE FROM ComplaintCategories WHERE ComplaintID = ?', [id]);
    try {
      await connection.execute('DELETE FROM Complaints WHERE ComplaintID = ?', [id]);
    } catch (error) {
      if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        throw new RequestError(422, 'Remove or detach linked repairs before deleting this complaint.');
      }
      throw error;
    }
    return deleted;
  });
}

function workerTransition(current, next) {
  return current === next ||
    ((current === null || current === 'Pending') && next === 'In Progress') ||
    (current === 'In Progress' && next === 'Completed');
}

async function saveRepair(db, user, id, input, scope) {
  const creating = id === null;
  const manager = isManager(user);
  const description = input.RepairDescription === undefined && !creating ? undefined :
    requiredText(input.RepairDescription, 'Enter a repair description within the database field limit.', 65_535, true);
  return transaction(db, async connection => {
    const current = creating ? null : await fetchItem(connection, repairs, id, scope, true);
    const complaintId = manager ? association(input.ComplaintID === undefined ? current?.ComplaintID ?? null : input.ComplaintID) : current.ComplaintID;
    const workerId = manager ? (input.WorkerID === undefined ? current?.WorkerID : input.WorkerID) : current.WorkerID;
    assert(validId(workerId), 422, 'Select a valid worker.');
    const status = itemStatus(input.Status, repairStatuses, current ? current.Status : 'Pending');
    assert(manager || workerTransition(current.Status, status), 422,
      'Workers can start pending repairs and complete repairs in progress.');
    const values = [complaintId, workerId, description ?? current?.RepairDescription, status];

    let repairId = id;
    if (creating) {
      const [result] = await connection.execute(
        'INSERT INTO Repairs (ComplaintID, WorkerID, RepairDescription, Status) VALUES (?, ?, ?, ?)', values,
      );
      repairId = result.insertId;
    } else {
      await connection.execute(
        `UPDATE Repairs SET ComplaintID = ?, WorkerID = ?, RepairDescription = ?, Status = ?,
         UpdatedAt = CURRENT_TIMESTAMP WHERE RepairID = ?`, [...values, id],
      );
    }
    return [creating ? 201 : 200, await fetchItem(connection, repairs, repairId, scope)];
  });
}

async function saveCategory(db, id, input, scope) {
  const creating = id === null;
  const message = 'Enter a category name and a description within the field limits.';
  const name = input.CategoryName === undefined && !creating ? undefined : requiredText(input.CategoryName, message, 100);
  const description = input.Description == null || input.Description === '' ? input.Description :
    requiredText(input.Description, message, 200);
  return transaction(db, async connection => {
    let categoryId = id;
    if (creating) {
      const [result] = await connection.execute(
        'INSERT INTO Categories (CategoryName, Description) VALUES (?, ?)', [name, description ?? null],
      );
      categoryId = result.insertId;
    } else {
      const current = await fetchItem(connection, categories, id, scope, true);
      await connection.execute(
        'UPDATE Categories SET CategoryName = ?, Description = ? WHERE CategoryID = ?',
        [name ?? current.CategoryName, description === undefined ? current.Description : description, id],
      );
    }
    return [creating ? 201 : 200, await fetchItem(connection, categories, categoryId, scope)];
  });
}

async function deleteItem(db, resource, id) {
  try {
    const [result] = await db.execute(`DELETE FROM ${resource.table} WHERE ${resource.id} = ?`, [id]);
    assert(result.affectedRows, 404, 'Record not found.');
    return deleted;
  } catch (error) {
    if (resource === categories && error.code === 'ER_ROW_IS_REFERENCED_2') {
      throw new RequestError(422, 'This category is used by a complaint.');
    }
    throw error;
  }
}

async function complaintLinks(db, user) {
  const scope = complaintScope(user);
  const [items] = await db.execute(
    `SELECT cc.ComplaintID, cc.CategoryID FROM ComplaintCategories cc
     JOIN Complaints c ON c.ComplaintID = cc.ComplaintID
     WHERE ${scope.clause} ORDER BY cc.ComplaintID, cc.CategoryID`, scope.values,
  );
  return [200, { items, total: items.length }];
}

async function complaintRepairs(db, user, id) {
  const scope = complaintScope(user);
  const worker = user.Usertype === 'WORKER';
  const [rows] = await db.execute(
    `SELECT r.RepairID, c.ComplaintID, r.Status, r.CreatedAt, r.UpdatedAt
     FROM Complaints c LEFT JOIN Repairs r ON r.ComplaintID = c.ComplaintID${worker ? ' AND r.WorkerID = ?' : ''}
     WHERE c.ComplaintID = ? AND ${scope.clause} ORDER BY r.RepairID`,
    [...(worker ? [user.WorkerID] : []), id, ...scope.values],
  );
  assert(rows.length, 404, 'Record not found.');
  return [200, rows.filter(row => row.RepairID !== null)];
}

async function entityResponse(request, db, user, resource, id) {
  const method = request.method;
  const rejected = allow(method, id === null ? ['GET', 'POST'] : ['GET', 'PATCH', 'DELETE']);
  if (rejected) return rejected;
  const scope = scopeFor(resource, user);
  if (method === 'GET') return id === null ? listItems(db, resource, scope) : [200, await fetchItem(db, resource, id, scope)];

  if (resource === complaints) {
    if (user.Usertype === 'WORKER' && method === 'PATCH') {
      const input = await readJson(request);
      const status = itemStatus(input.Status, complaintStatuses, undefined);
      assert(status !== undefined && status !== null, 422, 'Select a valid status.');
      return transaction(db, async connection => {
        await fetchItem(connection, complaints, id, scope, true);
        await connection.execute('UPDATE Complaints SET Status = ?, UpdatedAt = CURRENT_TIMESTAMP WHERE ComplaintID = ?', [status, id]);
        return [200, await fetchItem(connection, complaints, id, scope)];
      });
    }
    assert(isManager(user) || user.Usertype === 'CITIZEN', 403, 'Your role cannot write complaints.');
    if (method === 'DELETE') {
      assert(user.IsAdmin, 403, 'Administrator access is required.');
      return deleteComplaint(db, user, id, scope);
    }
    return saveComplaint(db, user, id, await readJson(request), scope);
  }

  if (resource === repairs) {
    assert(isManager(user) || (user.Usertype === 'WORKER' && method === 'PATCH'),
      403, 'You can only update your own repairs.');
    if (method === 'DELETE') {
      assert(user.IsAdmin, 403, 'Administrator access is required.');
      return deleteItem(db, repairs, id);
    }
    return saveRepair(db, user, id, await readJson(request), scope);
  }

  assert(isManager(user), 403, 'Management access is required.');
  if (method === 'DELETE') return deleteItem(db, categories, id);
  return saveCategory(db, id, await readJson(request), scope);
}

export async function workspaceItemsResponse(request, path, db, user) {
  const summary = /^\/complaints\/(\d+)\/repairs$/.exec(path);
  const entity = /^\/(complaints|repairs|categories)(?:\/(\d+))?$/.exec(path);
  if (path !== '/complaint-categories' && !summary && !entity) return null;
  validateProfile(user);
  if (path === '/complaint-categories') return allow(request.method, ['GET']) ?? complaintLinks(db, user);
  const rawId = summary?.[1] ?? entity?.[2];
  const id = rawId === undefined ? null : Number(rawId);
  assert(id === null || validId(id), 400, 'Invalid record ID.');
  if (summary) return allow(request.method, ['GET']) ?? complaintRepairs(db, user, id);

  const resource = resources[entity[1]];
  try {
    return await entityResponse(request, db, user, resource, id);
  } catch (error) {
    if (resource === categories && error.code === 'ER_DUP_ENTRY') {
      throw new RequestError(409, 'A category with this name already exists.');
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') throw new RequestError(422, 'A linked record no longer exists.');
    throw error;
  }
}
