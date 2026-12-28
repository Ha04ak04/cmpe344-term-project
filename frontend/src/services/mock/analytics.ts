import {
  complaintStatuses,
  repairStatuses,
  name,
  type Database,
  type Count,
  type Overview,
  type PersonCount,
  type StatusCount,
} from "../../types/model";

export const byCategory = (db: Database): Count[] =>
  db.categories
    .map((c) => ({
      name: c.CategoryName,
      value: new Set(
        db["complaint-categories"]
          .filter((link) => link.CategoryID === c.CategoryID)
          .map((link) => link.ComplaintID),
      ).size,
    }))
    .sort((a, b) => b.value - a.value);
export const byStatus = (db: Database): StatusCount[] =>
  [...complaintStatuses, null]
    .map((status) => {
      const value = db.complaints.filter((c) => c.Status === status).length;
      return {
        name: status ?? "Unset",
        value,
        percentage: db.complaints.length
          ? (100 * value) / db.complaints.length
          : 0,
      };
    })
    .filter((r) => r.name !== "Unset" || r.value > 0);

const ranked = (rows: PersonCount[]) =>
  rows.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
export const completedPerWorker = (db: Database) =>
  ranked(
    db.workers.map((w) => ({
      id: w.WorkerID,
      name: name(w),
      value: db.repairs.filter(
        (r) => r.WorkerID === w.WorkerID && r.Status === "Completed",
      ).length,
    })),
  );
export const workload = (db: Database) =>
  ranked(
    db.workers.map((w) => ({
      id: w.WorkerID,
      name: name(w),
      value: db.complaints.filter((c) => c.WorkerID === w.WorkerID).length,
    })),
  );
export const aboveAverageWorkers = (db: Database) => {
  const rows = workload(db);
  const average = rows.length
    ? rows.reduce((sum, row) => sum + row.value, 0) / rows.length
    : 0;
  return rows.filter((r) => r.value > average);
};
export const managedByEmployee = (db: Database) =>
  ranked(
    db.employees.map((e) => ({
      id: e.EmployeeID,
      name: name(e),
      value: db.complaints.filter((c) => c.EmployeeID === e.EmployeeID).length,
    })),
  );
export const submittedByCitizen = (db: Database) =>
  ranked(
    db.citizens.map((e) => ({
      id: e.CitizenID,
      name: name(e),
      value: db.complaints.filter((c) => c.CitizenID === e.CitizenID).length,
    })),
  );
export const workersWithOpenRepairs = (db: Database, threshold: number) =>
  ranked(
    db.workers
      .map((w) => ({
        id: w.WorkerID,
        name: name(w),
        value: db.repairs.filter(
          (r) =>
            r.WorkerID === w.WorkerID &&
            (r.Status === "Pending" || r.Status === "In Progress"),
        ).length,
      }))
      .filter((row) => row.value > threshold),
  );
export function overview(db: Database): Overview {
  const counts = byStatus(db);
  const monthly = new Map<string, number>();
  for (const complaint of db.complaints) {
    if (!complaint.CreatedAt) continue;
    const month = complaint.CreatedAt.slice(0, 7);
    monthly.set(month, (monthly.get(month) ?? 0) + 1);
  }
  return {
    complaints: db.complaints.length,
    pending: counts[0].value,
    inProgress: counts[1].value,
    resolved: counts[2].value,
    repairs: db.repairs.length,
    completed: db.repairs.filter((r) => r.Status === "Completed").length,
    citizens: db.citizens.length,
    workers: db.workers.length,
    trend: [...monthly]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, value]) => ({ name, value })),
    categories: byCategory(db),
    complaintStatuses: counts,
    repairStatuses: [...repairStatuses, null]
      .map((s) => ({
        name: s ?? "Unset",
        value: db.repairs.filter((r) => r.Status === s).length,
      }))
      .filter((r) => r.name !== "Unset" || r.value > 0),
    workload: workload(db),
    managed: managedByEmployee(db),
  };
}
