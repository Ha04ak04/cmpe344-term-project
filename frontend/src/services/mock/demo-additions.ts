import type { Complaint, Database, Repair } from "../../types/model";

const examples = [
  {
    text: "The pedestrian signal at the market crossing stays dark after sunset.",
    citizen: 507,
    worker: 499,
    employee: 828,
    status: "In Progress",
    categories: [23, 68],
    repair: "Inspect the signal controller and replace the faulty indicator.",
    repairStatus: "In Progress",
  },
  {
    text: "Rainwater is pooling across the library entrance after heavy rain.",
    citizen: 507,
    worker: null,
    employee: null,
    status: "Pending",
    categories: [90],
    repair: null,
    repairStatus: null,
  },
  {
    text: "Two streetlights on the footpath beside the community centre have gone out.",
    citizen: 200,
    worker: 383,
    employee: 809,
    status: "Resolved",
    categories: [74],
    repair: "Replaced two lamps and verified the evening timer.",
    repairStatus: "Completed",
  },
  {
    text: "Broken paving beside the playground makes the approach difficult for wheelchair users.",
    citizen: 685,
    worker: 483,
    employee: 760,
    status: "In Progress",
    categories: [30, 32],
    repair: "Marked the damaged section and ordered replacement paving.",
    repairStatus: "Pending",
  },
  {
    text: "The recycling bins behind the sports hall are overflowing.",
    citizen: 969,
    worker: 964,
    employee: 828,
    status: "Closed",
    categories: [43],
    repair: "Cleared the overflow and checked the next collection slot.",
    repairStatus: "Completed",
  },
  {
    text: "A leaking water connection is leaving the bus shelter pavement wet.",
    citizen: 490,
    worker: 489,
    employee: 773,
    status: "In Progress",
    categories: [10, 90],
    repair: "Isolated the leak and scheduled a joint replacement.",
    repairStatus: "In Progress",
  },
  {
    text: "A storm drain near the school entrance is blocked with leaves.",
    citizen: 507,
    worker: 499,
    employee: 828,
    status: "Resolved",
    categories: [90],
    repair: "Cleared the grate and verified that water flows freely.",
    repairStatus: "Completed",
  },
  {
    text: "The drinking fountain in the park has stopped working.",
    citizen: 763,
    worker: null,
    employee: null,
    status: "Pending",
    categories: [10, 32],
    repair: null,
    repairStatus: null,
  },
] as const satisfies readonly {
  text: string;
  citizen: number;
  worker: number | null;
  employee: number | null;
  status: Complaint["Status"];
  categories: readonly number[];
  repair: string | null;
  repairStatus: Repair["Status"];
}[];

export function addDemoActivity(db: Database) {
  for (const [index, example] of examples.entries()) {
    const ComplaintID = 50_001 + index;
    if (db.complaints.some((row) => row.ComplaintID === ComplaintID)) continue;
    const CreatedAt = new Date(
      Date.UTC(2026, 10, 5 + index * 3, 9),
    ).toISOString();
    const UpdatedAt = new Date(
      Date.UTC(2026, 10, 6 + index * 3, 11),
    ).toISOString();
    const CitizenID = db.citizens.some(
      (row) => row.CitizenID === example.citizen,
    )
      ? example.citizen
      : null;
    const WorkerID = db.workers.some((row) => row.WorkerID === example.worker)
      ? example.worker
      : null;
    const EmployeeID = db.employees.some(
      (row) => row.EmployeeID === example.employee,
    )
      ? example.employee
      : null;
    db.complaints.push({
      ComplaintID,
      CitizenID,
      WorkerID,
      EmployeeID,
      ComplaintText: example.text,
      Status: example.status,
      CreatedAt,
      UpdatedAt,
    });
    for (const CategoryID of example.categories) {
      if (db.categories.some((row) => row.CategoryID === CategoryID))
        db["complaint-categories"].push({ ComplaintID, CategoryID });
    }
    const RepairID = 50_101 + index;
    if (
      example.repair &&
      WorkerID !== null &&
      !db.repairs.some((row) => row.RepairID === RepairID)
    ) {
      db.repairs.push({
        RepairID,
        ComplaintID,
        WorkerID,
        RepairDescription: example.repair,
        Status: example.repairStatus,
        CreatedAt: UpdatedAt,
        UpdatedAt,
      });
    }
  }
  return db;
}
