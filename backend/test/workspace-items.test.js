import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import test from 'node:test';
import { workspaceItemsResponse } from '../src/workspace-items.js';

const citizen = { Usertype: 'CITIZEN', CitizenID: 2 };
const worker = { Usertype: 'WORKER', WorkerID: 8 };
const employee = { Usertype: 'EMPLOYEE', EmployeeID: 6 };

function request(method, body) {
  const stream = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
  return Object.assign(stream, { method, headers: { 'content-type': 'application/json' } });
}

function database(steps) {
  const lifecycle = [];
  const execute = async (sql, values) => {
    const step = steps.shift();
    assert.ok(step, sql);
    assert.match(sql.replaceAll(/\s+/g, ' '), step.sql);
    assert.deepEqual(values, step.values);
    if (step.error) throw step.error;
    return [step.result];
  };
  const db = {
    execute,
    async getConnection() {
      lifecycle.push('connect');
      return {
        execute,
        async beginTransaction() { lifecycle.push('begin'); },
        async commit() { lifecycle.push('commit'); },
        async rollback() { lifecycle.push('rollback'); },
        release() { lifecycle.push('release'); },
      };
    },
  };
  return { db, lifecycle };
}

test('citizen complaint uses session identity and writes deduplicated categories in the same transaction', async () => {
  const row = { ComplaintID: 10, CitizenID: 2, WorkerID: null, EmployeeID: null, ComplaintText: 'Broken streetlight', Status: 'Pending' };
  const steps = [
    { sql: /^INSERT INTO Complaints/, values: [2, null, null, 'Broken streetlight', 'Pending'], result: { insertId: 10 } },
    { sql: /ComplaintCategories .*VALUES \(\?, \?\), \(\?, \?\)$/, values: [10, 4, 10, 9], result: {} },
    { sql: /WHERE item.ComplaintID = \? AND item.CitizenID = \?$/, values: [10, 2], result: [row] },
  ];
  const { db, lifecycle } = database(steps);
  const response = await workspaceItemsResponse(request('POST', {
    CitizenID: 7, WorkerID: 35, EmployeeID: 1, Status: 'Resolved',
    ComplaintText: ' Broken streetlight ', CategoryIDs: [9, 4, 4],
  }), '/complaints', db, citizen);
  assert.deepEqual(response, [201, row]);
  assert.deepEqual(lifecycle, ['connect', 'begin', 'commit', 'release']);
  assert.equal(steps.length, 0);
});

test('worker can start an assigned repair without changing its assigned worker or complaint', async () => {
  const current = { RepairID: 5, ComplaintID: 10, WorkerID: 8, RepairDescription: 'Replace lamp', Status: 'Pending' };
  const updated = { ...current, Status: 'In Progress' };
  const steps = [
    { sql: /WHERE item.RepairID = \? AND item.WorkerID = \? FOR UPDATE$/, values: [5, 8], result: [current] },
    { sql: /^UPDATE Repairs SET ComplaintID = \?, WorkerID = \?/, values: [10, 8, 'Replace lamp', 'In Progress', 5], result: {} },
    { sql: /WHERE item.RepairID = \? AND item.WorkerID = \?$/, values: [5, 8], result: [updated] },
  ];
  const { db, lifecycle } = database(steps);
  const response = await workspaceItemsResponse(request('PATCH', { ComplaintID: 20, WorkerID: 9, Status: 'In Progress' }), '/repairs/5', db, worker);
  assert.deepEqual(response, [200, updated]);
  assert.deepEqual(lifecycle, ['connect', 'begin', 'commit', 'release']);
  assert.equal(steps.length, 0);
});

test('invalid worker status transition and complaint deletion conflicts roll back', async () => {
  const skipped = database([
    { sql: /item.WorkerID = \? FOR UPDATE$/, values: [5, 8], result: [{ WorkerID: 8, Status: 'Pending' }] },
  ]);
  await assert.rejects(workspaceItemsResponse(request('PATCH', { Status: 'Completed' }), '/repairs/5', skipped.db, worker), { status: 422 });
  assert.deepEqual(skipped.lifecycle, ['connect', 'begin', 'rollback', 'release']);

  const linked = database([
    { sql: /WHERE item.ComplaintID = \? AND 1 = 1 FOR UPDATE$/, values: [10], result: [{}] },
    { sql: /^DELETE FROM ComplaintCategories/, values: [10], result: {} },
    { sql: /^DELETE FROM Complaints/, values: [10], error: Object.assign(new Error('Referenced'), { code: 'ER_ROW_IS_REFERENCED_2' }) },
  ]);
  await assert.rejects(workspaceItemsResponse(request('DELETE'), '/complaints/10', linked.db, { ...employee, IsAdmin: 1 }), {
    status: 422, message: 'Remove or detach linked repairs before deleting this complaint.',
  });
  assert.deepEqual(linked.lifecycle, ['connect', 'begin', 'rollback', 'release']);
});

test('links and repair summaries are scoped to complaints the caller can see', async () => {
  const links = [{ ComplaintID: 10, CategoryID: 2 }];
  const summary = { RepairID: 5, ComplaintID: 10, Status: 'Pending', CreatedAt: null, UpdatedAt: null };
  const { db } = database([
    { sql: /JOIN Complaints c .*WHERE c.CitizenID = \?/, values: [2], result: links },
    { sql: /^SELECT r.RepairID, c.ComplaintID, r.Status, r.CreatedAt, r.UpdatedAt .*WHERE c.ComplaintID = \? AND c.CitizenID = \?/, values: [10, 2], result: [summary] },
    { sql: /LEFT JOIN Repairs r .*AND r.WorkerID = \? WHERE c.ComplaintID = \? AND c.WorkerID = \?/, values: [8, 11, 8], result: [] },
  ]);
  assert.deepEqual(await workspaceItemsResponse(request('GET'), '/complaint-categories', db, citizen), [200, { items: links, total: 1 }]);
  assert.deepEqual(await workspaceItemsResponse(request('GET'), '/complaints/10/repairs', db, citizen), [200, [summary]]);
  await assert.rejects(workspaceItemsResponse(request('GET'), '/complaints/11/repairs', db, worker), { status: 404 });
});
