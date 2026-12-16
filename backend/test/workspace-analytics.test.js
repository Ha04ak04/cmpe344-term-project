import assert from 'node:assert/strict';
import test from 'node:test';
import { workspaceAnalyticsResponse } from '../src/workspace-analytics.js';

const employee = { Usertype: 'EMPLOYEE' };
const openRepairsPath = '/analytics/workers-with-open-repairs';

test('workspace reports are employee-only and validate open-repair thresholds before querying', async () => {
  const path = '/analytics/overview';
  const request = { method: 'GET', url: '/api/workspace' + path };
  assert.equal((await workspaceAnalyticsResponse(request, path, null, { Usertype: 'CITIZEN' }))[0], 403);
  assert.equal((await workspaceAnalyticsResponse(request, path, null, { Usertype: 'WORKER' }))[0], 403);
  assert.equal((await workspaceAnalyticsResponse(request, '/not-an-analytics-route', null, employee)), null);
  assert.deepEqual(await workspaceAnalyticsResponse({ method: 'POST' }, path, null, employee), [
    405, { error: 'Method not allowed' }, { Allow: 'GET' },
  ]);
  for (const query of ['', '?threshold=-1', '?threshold=1.5', '?threshold=2&threshold=3', '?threshold=9007199254740992']) {
    const url = '/api/workspace' + openRepairsPath + query;
    assert.equal((await workspaceAnalyticsResponse({ method: 'GET', url }, openRepairsPath, null, employee))[0], 400);
  }

  const db = {
    async execute(sql, values) {
      assert.match(sql, /HAVING COUNT\(r\.RepairID\) > \?/);
      assert.deepEqual(values, ['Pending', 'In Progress', 2]);
      return [[{ ID: 16, Name: 'Deniz Kaya', Total: '3' }]];
    },
  };
  const url = '/api/workspace' + openRepairsPath + '?threshold=2';
  assert.deepEqual(await workspaceAnalyticsResponse({ method: 'GET', url }, openRepairsPath, db, employee), [
    200, [{ id: 16, name: 'Deniz Kaya', value: 3 }],
  ]);
});

test('overview reports use numeric totals, ordered status shares and stable dashboard series', async () => {
  const worker = { ID: 16, Name: 'Deniz Kaya', Total: '2' };
  const manager = { ID: 33, Name: 'Ibrahim Amin', Total: '0' };
  const db = {
    async execute(sql) {
      if (sql.includes('FROM Complaints GROUP BY Status')) {
        return [[{ Status: null, Total: '1' }, { Status: 'Pending', Total: '2' }, { Status: 'Resolved', Total: '1' }]];
      }
      if (sql.includes('FROM Repairs GROUP BY Status')) {
        return [[{ Status: 'Completed', Total: '4' }]];
      }
      if (sql.includes('AS Citizens')) return [[{ Citizens: '5', Workers: '3' }]];
      if (sql.includes('DATE_FORMAT')) return [[{ Name: '2026-02', Total: '3' }]];
      if (sql.includes('FROM Categories')) return [[{ Name: 'Street lights', Total: '2' }, { Name: 'Waste', Total: '0' }]];
      if (sql.includes('FROM Workers')) return [[worker]];
      if (sql.includes('FROM Employees')) return [[manager]];
      assert.fail('Unexpected SQL: ' + sql);
    },
  };
  const path = '/analytics/overview';
  const [status, dashboard] = await workspaceAnalyticsResponse({ method: 'GET' }, path, db, employee);
  assert.equal(status, 200);
  assert.deepEqual(dashboard, {
    complaints: 4, pending: 2, inProgress: 0, resolved: 1, repairs: 4, completed: 4, citizens: 5, workers: 3,
    trend: [{ name: '2026-02', value: 3 }],
    categories: [{ name: 'Street lights', value: 2 }, { name: 'Waste', value: 0 }],
    complaintStatuses: [
      { name: 'Pending', value: 2, percentage: 50 },
      { name: 'In Progress', value: 0, percentage: 0 },
      { name: 'Resolved', value: 1, percentage: 25 },
      { name: 'Closed', value: 0, percentage: 0 },
      { name: 'Rejected', value: 0, percentage: 0 },
      { name: 'Unset', value: 1, percentage: 25 },
    ],
    repairStatuses: [
      { name: 'Pending', value: 0 },
      { name: 'In Progress', value: 0 },
      { name: 'Completed', value: 4 },
      { name: 'Cancelled', value: 0 },
    ],
    workload: [{ id: 16, name: 'Deniz Kaya', value: 2 }],
    managed: [{ id: 33, name: 'Ibrahim Amin', value: 0 }],
  });
});
