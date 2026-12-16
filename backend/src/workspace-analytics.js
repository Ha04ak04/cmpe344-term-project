const complaintStatuses = ['Pending', 'In Progress', 'Resolved', 'Closed', 'Rejected'];
const repairStatuses = ['Pending', 'In Progress', 'Completed', 'Cancelled'];

const categoryCountsSql = `
  SELECT c.CategoryName AS Name, COUNT(cc.ComplaintID) AS Total
  FROM Categories c
  LEFT JOIN ComplaintCategories cc ON cc.CategoryID = c.CategoryID
  GROUP BY c.CategoryID, c.CategoryName
  ORDER BY Total DESC, c.CategoryID`;

const workerWorkloadSql = `
  SELECT w.WorkerID AS ID, CONCAT(w.FirstName, ' ', w.LastName) AS Name, COUNT(c.ComplaintID) AS Total
  FROM Workers w
  LEFT JOIN Complaints c ON c.WorkerID = w.WorkerID
  GROUP BY w.WorkerID, w.FirstName, w.LastName`;

const complaintsPerEmployeeSql = `
  SELECT e.EmployeeID AS ID, CONCAT(e.FirstName, ' ', e.LastName) AS Name, COUNT(c.ComplaintID) AS Total
  FROM Employees e
  LEFT JOIN Complaints c ON c.EmployeeID = e.EmployeeID
  GROUP BY e.EmployeeID, e.FirstName, e.LastName
  ORDER BY Total DESC, Name, ID`;

const complaintsPerCitizenSql = `
  SELECT ci.CitizenID AS ID, CONCAT(ci.FirstName, ' ', ci.LastName) AS Name, COUNT(c.ComplaintID) AS Total
  FROM Citizens ci
  LEFT JOIN Complaints c ON c.CitizenID = ci.CitizenID
  GROUP BY ci.CitizenID, ci.FirstName, ci.LastName
  ORDER BY Total DESC, Name, ID`;

const monthlyComplaintsSql = `
  SELECT DATE_FORMAT(CreatedAt, '%Y-%m') AS Name, COUNT(*) AS Total
  FROM Complaints
  WHERE CreatedAt IS NOT NULL
  GROUP BY DATE_FORMAT(CreatedAt, '%Y-%m')
  ORDER BY Name`;

const complaintStatusSql = 'SELECT Status, COUNT(*) AS Total FROM Complaints GROUP BY Status';
const repairStatusSql = 'SELECT Status, COUNT(*) AS Total FROM Repairs GROUP BY Status';
const directoryTotalsSql = `
  SELECT (SELECT COUNT(*) FROM Citizens) AS Citizens, (SELECT COUNT(*) FROM Workers) AS Workers`;

async function select(db, sql, values = []) {
  const [rows] = await db.execute(sql, values);
  return rows;
}

const count = row => ({ name: row.Name, value: Number(row.Total) });
const personCount = row => ({ id: Number(row.ID), ...count(row) });

async function complaintsPerCategory(db) {
  return (await select(db, categoryCountsSql)).map(count);
}

async function complaintsPerEmployee(db) {
  return (await select(db, complaintsPerEmployeeSql)).map(personCount);
}

function sumCounts(rows) {
  return rows.reduce((total, row) => total + Number(row.Total), 0);
}

function countsByStatus(rows, statusOrder) {
  const totals = new Map(rows.map(row => [row.Status, Number(row.Total)]));
  const counts = statusOrder.map(name => ({ name, value: totals.get(name) ?? 0 }));
  const unset = totals.get(null) ?? 0;
  if (unset > 0) counts.push({ name: 'Unset', value: unset });
  return counts;
}

function complaintShares(rows, total = sumCounts(rows)) {
  return countsByStatus(rows, complaintStatuses).map(row => ({
    ...row,
    percentage: total ? 100 * row.value / total : 0,
  }));
}

async function workersWithRepairs(db, statuses, threshold) {
  const placeholders = statuses.map(() => '?').join(', ');
  const minimum = threshold === undefined ? '' : 'HAVING COUNT(r.RepairID) > ?';
  const values = threshold === undefined ? statuses : [...statuses, threshold];
  const rows = await select(db, `
    SELECT w.WorkerID AS ID, CONCAT(w.FirstName, ' ', w.LastName) AS Name, COUNT(r.RepairID) AS Total
    FROM Workers w
    LEFT JOIN Repairs r ON r.WorkerID = w.WorkerID AND r.Status IN (${placeholders})
    GROUP BY w.WorkerID, w.FirstName, w.LastName
    ${minimum}
    ORDER BY Total DESC, Name, ID`, values);
  return rows.map(personCount);
}

async function workersAboveAverage(db) {
  const rows = await select(db, `
    WITH Workload AS (${workerWorkloadSql})
    SELECT ID, Name, Total FROM Workload
    WHERE Total > (SELECT AVG(Total) FROM Workload)
    ORDER BY Total DESC, Name, ID`);
  return rows.map(personCount);
}

async function overview(db) {
  const [complaintRows, repairRows, directoryRows, trend, categories, workload, managed] = await Promise.all([
    select(db, complaintStatusSql),
    select(db, repairStatusSql),
    select(db, directoryTotalsSql),
    select(db, monthlyComplaintsSql),
    complaintsPerCategory(db),
    select(db, workerWorkloadSql + ' ORDER BY Total DESC, Name, ID'),
    complaintsPerEmployee(db),
  ]);
  const complaints = sumCounts(complaintRows);
  const complaintCounts = new Map(complaintRows.map(row => [row.Status, Number(row.Total)]));
  const repairCounts = new Map(repairRows.map(row => [row.Status, Number(row.Total)]));
  const [directory] = directoryRows;
  return {
    complaints,
    pending: complaintCounts.get('Pending') ?? 0,
    inProgress: complaintCounts.get('In Progress') ?? 0,
    resolved: complaintCounts.get('Resolved') ?? 0,
    repairs: sumCounts(repairRows),
    completed: repairCounts.get('Completed') ?? 0,
    citizens: Number(directory.Citizens),
    workers: Number(directory.Workers),
    trend: trend.map(count),
    categories,
    complaintStatuses: complaintShares(complaintRows, complaints),
    repairStatuses: countsByStatus(repairRows, repairStatuses),
    workload: workload.map(personCount),
    managed,
  };
}

const openRepairsPath = '/analytics/workers-with-open-repairs';
const reports = new Map([
  ['/analytics/overview', overview],
  ['/analytics/complaints-per-category', complaintsPerCategory],
  ['/analytics/complaints-by-status', async db => complaintShares(await select(db, complaintStatusSql))],
  ['/analytics/completed-repairs-per-worker', db => workersWithRepairs(db, ['Completed'])],
  ['/analytics/workers-above-average', workersAboveAverage],
  ['/analytics/complaints-per-employee', complaintsPerEmployee],
  ['/analytics/complaints-per-citizen', async db => (await select(db, complaintsPerCitizenSql)).map(personCount)],
  [openRepairsPath, (db, threshold) => workersWithRepairs(db, ['Pending', 'In Progress'], threshold)],
]);

function openRepairThreshold(url) {
  const separator = url.indexOf('?');
  const query = separator < 0 ? '' : url.slice(separator + 1);
  const candidates = new URLSearchParams(query).getAll('threshold');
  if (candidates.length !== 1 || !/^\d+$/.test(candidates[0])) return null;
  const value = Number(candidates[0]);
  return Number.isSafeInteger(value) ? value : null;
}

export async function workspaceAnalyticsResponse(request, path, db, user) {
  const [reportPath] = path.split('?', 1);
  const report = reports.get(reportPath);
  if (!report) return null;
  if (user?.Usertype !== 'EMPLOYEE') return [403, { error: 'Permission denied' }];
  if (request.method !== 'GET') return [405, { error: 'Method not allowed' }, { Allow: 'GET' }];

  const threshold = reportPath === openRepairsPath ? openRepairThreshold(request.url ?? path) : undefined;
  if (threshold === null) return [400, { error: 'Enter a non-negative whole number.' }];
  return [200, await report(db, threshold)];
}
