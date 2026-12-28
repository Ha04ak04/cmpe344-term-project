import { webcrypto } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mock, resetDemo } from "./service";
import { demoAccounts, seed, sourceFixture } from "./seed";

const sign = (index: number, remember = false) =>
  mock.login({ ...demoAccounts[index], remember });
const input = {
  ComplaintText: "New pavement complaint",
  CategoryIDs: [30, 74],
};
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetDemo();
});
afterEach(() => vi.unstubAllGlobals());

describe("DML fixture and accounts", () => {
  it("preserves actual counts, composite keys, profile membership and all foreign keys", () => {
    const db = sourceFixture(),
      keys = (rows: object[], field: string) =>
        new Set(rows.map((r) => Reflect.get(r, field)));
    expect(Object.values(db).map((rows) => rows.length)).toEqual([
      40, 20, 12, 8, 30, 8, 45, 22,
    ]);
    expect(JSON.stringify(db)).not.toContain("PasswordHash");
    const profiles = [...db.citizens, ...db.workers, ...db.employees];
    expect(new Set(profiles.map((p) => p.UserID)).size).toBe(40);
    for (const user of db.users) {
      const subtype = {
        CITIZEN: db.citizens,
        WORKER: db.workers,
        EMPLOYEE: db.employees,
      }[user.Usertype];
      expect(subtype.filter((p) => p.UserID === user.UserID)).toHaveLength(1);
    }
    const complaintIds = keys(db.complaints, "ComplaintID"),
      categoryIds = keys(db.categories, "CategoryID"),
      citizenIds = keys(db.citizens, "CitizenID"),
      workerIds = keys(db.workers, "WorkerID"),
      employeeIds = keys(db.employees, "EmployeeID");
    expect(
      new Set(
        db["complaint-categories"].map(
          (l) => l.ComplaintID + ":" + l.CategoryID,
        ),
      ).size,
    ).toBe(45);
    expect(
      db["complaint-categories"].every(
        (l) => complaintIds.has(l.ComplaintID) && categoryIds.has(l.CategoryID),
      ),
    ).toBe(true);
    expect(
      db.repairs.every(
        (r) =>
          workerIds.has(r.WorkerID) &&
          (r.ComplaintID === null || complaintIds.has(r.ComplaintID)),
      ),
    ).toBe(true);
    expect(
      db.complaints.every(
        (c) =>
          (c.CitizenID === null || citizenIds.has(c.CitizenID)) &&
          (c.WorkerID === null || workerIds.has(c.WorkerID)) &&
          (c.EmployeeID === null || employeeIds.has(c.EmployeeID)),
      ),
    ).toBe(true);
  });
  it.each([
    [0, "EMPLOYEE", "EmployeeID", 828],
    [1, "WORKER", "WorkerID", 499],
    [2, "CITIZEN", "CitizenID", 507],
  ] as const)("authenticates demo index %s", async (index, role, key, id) => {
    const session = await sign(index, true);
    expect(session).toMatchObject({
      role,
      profile: { [key]: id, UserID: demoAccounts[index].userId },
    });
    sessionStorage.clear();
    expect(await mock.me()).toEqual(session);
    await mock.logout();
    expect(await mock.me()).toBeNull();
  });
  it("registers a citizen with its subtype and authenticates the new account", async () => {
    vi.stubGlobal("crypto", webcrypto);
    const account = {
      Username: "new-resident",
      Email: "resident@example.test",
      password: "ExampleDemo123!",
      FirstName: "Test",
      LastName: "Resident",
      DateOfBirth: "2000-01-01",
      Address: null,
      PhoneNumber: null,
    };
    const session = await mock.register(account);
    expect(session.role).toBe("CITIZEN");
    expect(session.profile.UserID).toBe(session.user.UserID);
    expect(session.profile).toHaveProperty("CitizenID");
    expect(localStorage.getItem("smartcity-modern-city-v2")).not.toContain(
      account.password,
    );
    await mock.logout();
    expect(
      (
        await mock.login({
          email: account.Email,
          password: account.password,
          remember: false,
        })
      ).user.UserID,
    ).toBe(session.user.UserID);
    await expect(mock.register(account)).rejects.toMatchObject({ status: 409 });
  });
  it("adds sample activity to existing saves once while preserving edits", async () => {
    const db = sourceFixture();
    db.complaints[0].ComplaintText = "Existing local change";
    localStorage.setItem(
      "smartcity-modern-city-v2",
      JSON.stringify({ db, verifiers: {}, counters: { complaints: 9280 } }),
    );
    await sign(0);
    expect((await mock.list("complaints")).total).toBe(38);
    expect((await mock.get("complaints", 5110)).ComplaintText).toBe(
      "Existing local change",
    );
    await mock.remove("complaints", 50002);
    expect((await mock.list("complaints")).total).toBe(37);
    const created = await mock.saveComplaint(input);
    expect(created.ComplaintID).toBeGreaterThan(50008);
  });
  it("isolates the old fixture and session, then persists new writes across sign-in", async () => {
    localStorage.setItem("smartcity-demo-v1", '{"db":{"reports":[]}}');
    localStorage.setItem("smartcity-session", "admin-1");
    expect(await mock.me()).toBeNull();
    await sign(0);
    expect((await mock.list("complaints")).total).toBe(38);
    const row = await mock.saveComplaint(input);
    await mock.logout();
    await sign(0);
    expect(await mock.get("complaints", row.ComplaintID)).toEqual(row);
  });
});

describe("complaint and repair rules", () => {
  it("creates a citizen complaint and replaces junction rows without duplicates", async () => {
    await sign(2);
    const row = await mock.saveComplaint({
      ...input,
      CategoryIDs: [30, 30, 74],
      WorkerID: 499,
      Status: "Closed",
    });
    expect(row).toMatchObject({
      CitizenID: 507,
      WorkerID: null,
      EmployeeID: null,
      Status: "Pending",
    });
    expect(
      (await mock.list("complaint-categories")).items.filter(
        (l) => l.ComplaintID === row.ComplaintID,
      ),
    ).toHaveLength(2);
    await mock.saveComplaint({ ...input, CategoryIDs: [90] }, row.ComplaintID);
    expect(
      (await mock.list("complaint-categories")).items.filter(
        (l) => l.ComplaintID === row.ComplaintID,
      ),
    ).toEqual([{ ComplaintID: row.ComplaintID, CategoryID: 90 }]);
    await mock.remove("complaints", row.ComplaintID);
    await expect(mock.get("complaints", row.ComplaintID)).rejects.toMatchObject(
      { status: 404 },
    );
  });
  it("supports nullable links, independent worker assignments, and multiple active repairs", async () => {
    await sign(0);
    const row = await mock.saveComplaint(input);
    expect(row).toMatchObject({
      CitizenID: null,
      WorkerID: null,
      EmployeeID: null,
    });
    await mock.saveComplaint(
      { ...input, WorkerID: 394, EmployeeID: 828, CitizenID: 507 },
      row.ComplaintID,
    );
    const repair = await mock.saveRepair({
      ComplaintID: row.ComplaintID,
      WorkerID: 499,
      RepairDescription: "Check paving",
    });
    const second = await mock.saveRepair({
      ComplaintID: row.ComplaintID,
      WorkerID: 394,
      RepairDescription: "Clear debris",
    });
    expect(second.RepairID).not.toBe(repair.RepairID);
    expect(await mock.complaintRepairs(row.ComplaintID)).toHaveLength(2);
    expect(
      (
        await mock.saveRepair({
          ComplaintID: null,
          WorkerID: 499,
          RepairDescription: "Routine maintenance",
        })
      ).ComplaintID,
    ).toBeNull();
    await expect(
      mock.remove("complaints", row.ComplaintID),
    ).rejects.toMatchObject({ status: 422 });
    await sign(1);
    await expect(mock.get("repairs", second.RepairID)).rejects.toMatchObject({
      status: 403,
    });
    await expect(mock.get("complaints", row.ComplaintID)).rejects.toMatchObject(
      { status: 403 },
    );
    await mock.saveRepair(
      { ...repair, Status: "In Progress" },
      repair.RepairID,
    );
    await mock.saveRepair({ ...repair, Status: "Completed" }, repair.RepairID);
    await sign(2);
    expect(await mock.get("complaints", row.ComplaintID)).toMatchObject({
      WorkerID: 394,
      EmployeeID: 828,
      Status: "Pending",
    });
    const summaries = await mock.complaintRepairs(row.ComplaintID);
    expect(summaries.map((r) => r.Status)).toEqual(["Completed", "Pending"]);
    expect(summaries[0]).not.toHaveProperty("WorkerID");
    await expect(
      mock.remove("complaints", row.ComplaintID),
    ).rejects.toMatchObject({ status: 403 });
  });
  it("guards dependent categories, accounts and invalid foreign keys", async () => {
    await sign(0);
    await expect(mock.remove("categories", 30)).rejects.toMatchObject({
      status: 422,
    });
    await expect(mock.remove("users", 5657)).rejects.toMatchObject({
      status: 422,
    });
    await expect(
      mock.saveComplaint({ ...input, CategoryIDs: [999999] }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      mock.saveRepair({
        ComplaintID: null,
        WorkerID: 999999,
        RepairDescription: "Invalid",
      }),
    ).rejects.toMatchObject({ status: 404 });
  });
  it("computes all seven analytics from the rows and checks management permission", async () => {
    await sign(0);
    const [categories, status, completed, above, employees, citizens, open] =
      await Promise.all([
        mock.complaintsPerCategory(),
        mock.complaintsByStatus(),
        mock.completedRepairsPerWorker(),
        mock.workersAboveAverage(),
        mock.complaintsPerEmployee(),
        mock.complaintsPerCitizen(),
        mock.workersWithOpenRepairs(1),
      ]);
    const total = (rows: { value: number }[]) =>
      rows.reduce((sum, r) => sum + r.value, 0);
    expect(total(categories)).toBe(seed()["complaint-categories"].length);
    expect(total(status)).toBe(38);
    expect(status.reduce((sum, r) => sum + r.percentage, 0)).toBeCloseTo(100);
    expect(total(completed)).toBe(
      seed().repairs.filter((r) => r.Status === "Completed").length,
    );
    expect(above.length).toBeGreaterThan(0);
    expect(total(employees)).toBe(35);
    expect(total(citizens)).toBe(38);
    expect(open.length).toBeGreaterThan(0);
    expect(open.every((r) => r.value > 1)).toBe(true);
    await sign(1);
    await expect(mock.complaintsPerCitizen()).rejects.toMatchObject({
      status: 403,
    });
  });
});
