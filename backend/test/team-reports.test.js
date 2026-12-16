import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teamReportsResponse } from '../src/team-reports.js';

test('team reports enforce employee access and execute their SQL', async () => {
  const paths = ["/reports/complaint-details", "/reports/complaints-by-status", "/reports/complaints-by-category", "/reports/worker-assignments", "/reports/repair-details", "/reports/open-complaints", "/reports/citizens-above-average", "/reports/employee-assignments", "/reports/workers-without-repairs", "/reports/complaints-with-multiple-categories"];
  const db = { execute: async sql => { assert.match(sql, /^SELECT/i); return [[{ ok: 1 }]]; } };
  for (const path of paths) {
    assert.equal((await teamReportsResponse({ method: 'GET' }, path, db, { Usertype: 'CITIZEN' }))[0], 403);
    assert.equal((await teamReportsResponse({ method: 'GET' }, path, db, { Usertype: 'WORKER' }))[0], 403);
    assert.equal((await teamReportsResponse({ method: 'POST' }, path, db, { Usertype: 'EMPLOYEE' }))[0], 405);
    assert.deepEqual(await teamReportsResponse({ method: 'GET' }, path, db, { Usertype: 'EMPLOYEE' }), [200, [{ ok: 1 }]]);
  }
});
