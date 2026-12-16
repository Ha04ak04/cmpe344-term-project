import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { workspaceItemsResponse } from '../src/workspace-items.js';
import { workspacePeopleResponse } from '../src/workspace-people.js';

const req = method => Object.assign(Readable.from([]), {method, headers:{}});
const employee = {Usertype:'EMPLOYEE', UserID:2, EmployeeID:2, IsAdmin:0};
const db = { execute() { throw new Error('Forbidden queries must not run'); } };
test('only admins may delete complaints and repairs or manage accounts', async () => {
  for (const route of ['/complaints/1', '/repairs/1']) {
    await assert.rejects(workspaceItemsResponse(req('DELETE'), route, db, employee), {status:403});
  }
  for (const route of ['/users/1', '/employees/1']) {
    await assert.rejects(workspacePeopleResponse(req('PATCH'), route, db, employee), {status:403});
  }
});

test('citizens can read only repairs linked to their complaints', async () => {
  const citizen = {Usertype:'CITIZEN', UserID:4, CitizenID:4};
  const database = { async execute(sql, values) {
    assert.match(sql, /ComplaintID IN \(SELECT ComplaintID FROM Complaints WHERE CitizenID = \?\)/);
    assert.deepEqual(values, [4]);
    return [[]];
  } };
  assert.deepEqual(await workspaceItemsResponse(req('GET'), '/repairs', database, citizen), [200, {items:[],total:0}]);
});
