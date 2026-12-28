import {
  can,
  ids,
  name,
  complaintStatuses,
  repairStatuses,
  specializations,
  type AccountInput,
  type Database,
  type DataMap,
  type Entity,
  type Profile,
  type RoleName,
  type Session,
  type User,
} from "../../types/model";
import type { CityApi } from "../api/contract";
import { ServiceError } from "../api/contract";
import { demoAccounts, seed } from "./seed";
import { addDemoActivity } from "./demo-additions";
import * as stats from "./analytics";

const storeKey = "smartcity-modern-city-v2";
const sessionKey = "smartcity-modern-session-v2";
const subtypeKeys = {
  CITIZEN: "citizens",
  WORKER: "workers",
  EMPLOYEE: "employees",
} as const;
const subtypeIds = {
  CITIZEN: "CitizenID",
  WORKER: "WorkerID",
  EMPLOYEE: "EmployeeID",
} as const;
type State = {
  demoActivity?: true;
  db: Database;
  verifiers: Record<number, string>;
  counters: Partial<Record<Entity, number>>;
};
const now = () => new Date().toISOString();
const read = (): State => {
  const raw = localStorage.getItem(storeKey);
  if (!raw)
    return { db: seed(), verifiers: {}, counters: {}, demoActivity: true };
  const state = JSON.parse(raw) as State;
  if (!state.demoActivity) {
    addDemoActivity(state.db);
    state.demoActivity = true;
  }
  return state;
};
const save = (state: State) =>
  localStorage.setItem(storeKey, JSON.stringify(state));
function fail(status: number, message: string): never {
  throw new ServiceError(status, message);
}
function check(value: unknown, message: string): asserts value {
  if (!value) fail(422, message);
}
const signOut = () => {
  localStorage.removeItem(sessionKey);
  sessionStorage.removeItem(sessionKey);
};
export function resetDemo() {
  signOut();
  localStorage.removeItem(storeKey);
}
function signIn(id: number, remember = false) {
  signOut();
  const target = remember ? localStorage : sessionStorage;
  target.setItem(sessionKey, String(id));
}
function record<K extends Entity>(
  db: Database,
  key: K,
  id: number,
): DataMap[K] {
  return (
    (db[key] as DataMap[K][]).find(
      (row) => Reflect.get(row, ids[key]) === id,
    ) ?? fail(404, "Record not found.")
  );
}
function next(state: State, key: Entity) {
  const id =
    Math.max(
      state.counters[key] ?? 0,
      ...state.db[key].map((row) => Number(Reflect.get(row, ids[key]))),
    ) + 1;
  state.counters[key] = id;
  return id;
}
function session(db: Database): Session | null {
  const id = Number(
    sessionStorage.getItem(sessionKey) ?? localStorage.getItem(sessionKey),
  );
  const user = db.users.find((u) => u.UserID === id);
  const profile =
    user && db[subtypeKeys[user.Usertype]].find((p) => p.UserID === id);
  return user && profile
    ? { user, profile, role: user.Usertype, full_name: name(profile) }
    : null;
}
function actor(db: Database, management = false) {
  const user = session(db) ?? fail(401, "Sign in to continue.");
  if (management && !can(user.role, "management"))
    fail(403, "Management access is required.");
  return user;
}
const citizenId = (s: Session) =>
  "CitizenID" in s.profile ? s.profile.CitizenID : null;
const workerId = (s: Session) =>
  "WorkerID" in s.profile ? s.profile.WorkerID : null;
function scoped(db: Database, s: Session): Database {
  if (can(s.role, "management")) return db;
  const complaints = db.complaints.filter((c) =>
    s.role === "CITIZEN"
      ? c.CitizenID === citizenId(s)
      : c.WorkerID === workerId(s),
  );
  return {
    ...db,
    complaints,
    users: db.users.filter((u) => u.UserID === s.user.UserID),
    citizens: db.citizens.filter((p) => p.UserID === s.user.UserID),
    workers: db.workers.filter((p) => p.UserID === s.user.UserID),
    employees: db.employees.filter((p) => p.UserID === s.user.UserID),
    repairs: db.repairs.filter(
      (r) => s.role === "WORKER" && r.WorkerID === workerId(s),
    ),
    "complaint-categories": db["complaint-categories"].filter((l) =>
      complaints.some((c) => c.ComplaintID === l.ComplaintID),
    ),
  };
}
function profileFields(role: RoleName, input: object) {
  const v = input as Record<string, unknown>;
  const required = (key: string, max: number) => {
    const value = v[key];
    check(
      typeof value === "string" && value.trim() && value.length <= max,
      "Enter a valid " + key + ".",
    );
    return value.trim();
  };
  const optional = (key: string, max: number) =>
    v[key] == null || v[key] === "" ? null : required(key, max);
  const date = (key: string) => {
    const day = required(key, 10);
    const parsed = new Date(day);
    check(
      /^\d{4}-\d{2}-\d{2}$/.test(day) &&
        Number.isFinite(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === day,
      "Enter a valid date.",
    );
    return day;
  };
  const common = {
    FirstName: required("FirstName", 50),
    LastName: required("LastName", 50),
  };
  if (role === "CITIZEN")
    return {
      ...common,
      DateOfBirth: date("DateOfBirth"),
      Address: optional("Address", 255),
      PhoneNumber: optional("PhoneNumber", 15),
    };
  if (role === "EMPLOYEE")
    return {
      ...common,
      Position: optional("Position", 50),
      HireDate: date("HireDate"),
    };
  const specialization = optional("Specialization", 100);
  check(
    specialization === null ||
      specializations.some((s) => s === specialization),
    "Select a valid specialization.",
  );
  return {
    ...common,
    Department: optional("Department", 50),
    HireDate: date("HireDate"),
    Specialization: specialization,
  };
}
function accountFields(
  db: Database,
  input: Pick<User, "Username" | "Email">,
  id?: number,
) {
  const Username = input.Username.trim();
  const Email = input.Email.trim().toLowerCase();
  check(
    Username.length > 0 &&
      Username.length <= 50 &&
      Email.length <= 100 &&
      /^\S+@\S+\.\S+$/.test(Email),
    "Enter a valid username and email.",
  );
  if (db.users.some((u) => u.UserID !== id && u.Email.toLowerCase() === Email))
    fail(409, "This email is already in use.");
  return { Username, Email };
}
async function verifier(password: string) {
  const bytes = new TextEncoder().encode("smartcity-demo-v2\n" + password);
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
async function addAccount(input: AccountInput, management: boolean) {
  check(input.password.length >= 8, "Use at least eight characters.");
  const digest = await verifier(input.password);
  const state = read();
  if (management) actor(state.db, true);
  const { db } = state;
  const user: User = {
    ...accountFields(db, input),
    UserID: next(state, "users"),
    Usertype: input.Usertype,
    CreatedAt: now(),
    UpdatedAt: now(),
  };
  const key = subtypeKeys[user.Usertype];
  const profile = {
    ...profileFields(user.Usertype, input.profile),
    UserID: user.UserID,
    [subtypeIds[user.Usertype]]: next(state, key),
  } as Profile;
  db.users.push(user);
  (db[key] as Profile[]).push(profile);
  state.verifiers[user.UserID] = digest;
  save(state);
  return user;
}
const canCitizenChange = (row: DataMap["complaints"], s: Session) =>
  s.role === "CITIZEN" &&
  row.CitizenID === citizenId(s) &&
  row.Status === "Pending" &&
  row.WorkerID === null &&
  row.EmployeeID === null;
function managementQuery<T>(fn: (db: Database) => T, signal?: AbortSignal): T {
  signal?.throwIfAborted();
  const { db } = read();
  actor(db, true);
  return fn(db);
}

export const mock: CityApi = {
  async me(signal) {
    signal?.throwIfAborted();
    return session(read().db);
  },
  async login(input) {
    const state = read(),
      email = input.email.trim().toLowerCase();
    const demo = demoAccounts.find(
      (account) =>
        account.email === email && account.password === input.password,
    );
    const account = state.db.users.find((u) =>
      demo ? u.UserID === demo.userId : u.Email.toLowerCase() === email,
    );
    if (
      !account ||
      (!demo &&
        (!state.verifiers[account.UserID] ||
          state.verifiers[account.UserID] !== (await verifier(input.password))))
    )
      fail(401, "Email or password is incorrect.");
    signIn(account.UserID, input.remember);
    return session(read().db) ?? fail(403, "Account profile unavailable.");
  },
  async register(input) {
    const user = await addAccount(
      { ...input, Usertype: "CITIZEN", profile: input },
      false,
    );
    signIn(user.UserID);
    return session(read().db)!;
  },
  async logout() {
    signOut();
  },
  async list(key, options) {
    options?.signal?.throwIfAborted();
    const { db } = read(),
      items = scoped(db, actor(db))[key];
    return { items, total: items.length };
  },
  async get(key, id, signal) {
    signal?.throwIfAborted();
    const { db } = read(),
      s = actor(db);
    const row = record(db, key, id);
    if (!(scoped(db, s)[key] as DataMap[typeof key][]).includes(row))
      fail(403, "This record is outside your workspace.");
    return row;
  },
  async createAccount(input) {
    return addAccount(input, true);
  },
  async updateAccount(id, input) {
    const state = read();
    actor(state.db, true);
    const user = record(state.db, "users", id);
    const values = accountFields(state.db, input, id);
    Object.assign(user, values, { UpdatedAt: now() });
    save(state);
    return user;
  },
  async updateSubtype(key, id, input) {
    const state = read();
    actor(state.db, true);
    const row = record(state.db, key, id);
    const { Usertype } = record(state.db, "users", row.UserID);
    Object.assign(row, profileFields(Usertype, input));
    save(state);
    return row;
  },
  async profile(input) {
    const state = read(),
      s = actor(state.db);
    Object.assign(s.user, accountFields(state.db, input, s.user.UserID), {
      UpdatedAt: now(),
    });
    Object.assign(s.profile, profileFields(s.role, input));
    save(state);
    return session(state.db)!;
  },
  async saveCategory(input, id) {
    const state = read(),
      { db } = state;
    actor(db, true);
    const CategoryName = input.CategoryName.trim();
    check(
      CategoryName.length > 0 &&
        CategoryName.length <= 100 &&
        (input.Description?.length ?? 0) <= 200,
      "Enter a category name and a description within the field limits.",
    );
    if (
      db.categories.some(
        (c) =>
          c.CategoryID !== id &&
          c.CategoryName.toLowerCase() === CategoryName.toLowerCase(),
      )
    )
      fail(409, "A category with this name already exists.");
    const row =
      id === undefined
        ? {
            CategoryID: next(state, "categories"),
            CategoryName,
            Description: input.Description,
          }
        : record(db, "categories", id);
    Object.assign(row, { CategoryName, Description: input.Description });
    if (id === undefined) db.categories.push(row);
    save(state);
    return row;
  },
  async saveComplaint(input, id) {
    const state = read(),
      { db } = state,
      s = actor(db);
    if (!can(s.role, "complaintCreate"))
      fail(403, "Your role cannot write complaints.");
    const manager = can(s.role, "management");
    const row = id === undefined ? null : record(db, "complaints", id);
    if (row && !manager && !canCitizenChange(row, s))
      fail(403, "Only your unassigned pending complaints can be edited.");
    const ComplaintText = input.ComplaintText.trim();
    check(
      ComplaintText && new TextEncoder().encode(ComplaintText).length <= 65535,
      "Enter complaint text within the database field limit.",
    );
    const keys = [...new Set(input.CategoryIDs)];
    for (const key of keys) record(db, "categories", key);
    const CitizenID = manager
      ? input.CitizenID === undefined
        ? (row?.CitizenID ?? null)
        : input.CitizenID
      : citizenId(s);
    const WorkerID = manager
      ? input.WorkerID === undefined
        ? (row?.WorkerID ?? null)
        : input.WorkerID
      : null;
    const EmployeeID = manager
      ? input.EmployeeID === undefined
        ? (row?.EmployeeID ?? null)
        : input.EmployeeID
      : null;
    if (CitizenID !== null) record(db, "citizens", CitizenID);
    if (WorkerID !== null) record(db, "workers", WorkerID);
    if (EmployeeID !== null) record(db, "employees", EmployeeID);
    const Status =
      manager && input.Status !== undefined
        ? input.Status
        : row
          ? row.Status
          : "Pending";
    check(
      Status === null || complaintStatuses.includes(Status),
      "Invalid complaint status.",
    );
    const updated = {
      ComplaintID: row?.ComplaintID ?? next(state, "complaints"),
      ComplaintText,
      CitizenID,
      WorkerID,
      EmployeeID,
      Status,
      CreatedAt: row ? row.CreatedAt : now(),
      UpdatedAt: now(),
    };
    if (row) Object.assign(row, updated);
    else db.complaints.push(updated);
    db["complaint-categories"] = db["complaint-categories"]
      .filter((l) => l.ComplaintID !== updated.ComplaintID)
      .concat(
        keys.map((CategoryID) => ({
          ComplaintID: updated.ComplaintID,
          CategoryID,
        })),
      );
    save(state);
    return updated;
  },
  async saveRepair(input, id) {
    const state = read(),
      { db } = state,
      s = actor(db);
    const manager = can(s.role, "management");
    const row = id === undefined ? null : record(db, "repairs", id);
    if (
      !manager &&
      (!can(s.role, "repairWrite") || !row || row.WorkerID !== workerId(s))
    )
      fail(403, "You can only update your own repairs.");
    const WorkerID = manager ? input.WorkerID : row!.WorkerID;
    const ComplaintID = manager ? input.ComplaintID : row!.ComplaintID;
    record(db, "workers", WorkerID);
    if (ComplaintID !== null) record(db, "complaints", ComplaintID);
    const RepairDescription = input.RepairDescription.trim();
    check(
      RepairDescription &&
        new TextEncoder().encode(RepairDescription).length <= 65535,
      "Enter a repair description within the database field limit.",
    );
    const Status =
      input.Status === undefined
        ? row
          ? row.Status
          : "Pending"
        : input.Status;
    check(
      Status === null || repairStatuses.includes(Status),
      "Invalid repair status.",
    );
    if (!manager && Status !== row!.Status) {
      const current = row!.Status;
      check(
        ((current === null || current === "Pending") &&
          Status === "In Progress") ||
          (current === "In Progress" && Status === "Completed"),
        "Workers can start pending repairs and complete repairs in progress.",
      );
    }
    const updated = {
      RepairID: row?.RepairID ?? next(state, "repairs"),
      ComplaintID,
      WorkerID,
      RepairDescription,
      Status,
      CreatedAt: row ? row.CreatedAt : now(),
      UpdatedAt: now(),
    };
    if (row) Object.assign(row, updated);
    else db.repairs.push(updated);
    save(state);
    return updated;
  },
  async remove(key, id) {
    const state = read(),
      { db } = state,
      s = actor(db, key !== "complaints");
    const row = record(db, key, id);
    if (key === "complaints") {
      if (
        !can(s.role, "management") &&
        !canCitizenChange(record(db, "complaints", id), s)
      )
        fail(403, "Only your unassigned pending complaints can be deleted.");
      check(
        !db.repairs.some((r) => r.ComplaintID === id),
        "Remove or detach linked repairs before deleting this complaint.",
      );
      db["complaint-categories"] = db["complaint-categories"].filter(
        (l) => l.ComplaintID !== id,
      );
    }
    if (key === "categories")
      check(
        !db["complaint-categories"].some((l) => l.CategoryID === id),
        "This category is used by a complaint.",
      );
    if (key === "users") {
      check(s.user.UserID !== id, "You cannot delete your own account.");
      const u = record(db, "users", id),
        key = subtypeKeys[u.Usertype];
      const profile = db[key].find((p) => p.UserID === id)!;
      const profileId = Number(Reflect.get(profile, subtypeIds[u.Usertype]));
      check(
        !db.complaints.some(
          (c) => Reflect.get(c, subtypeIds[u.Usertype]) === profileId,
        ) &&
          !(
            u.Usertype === "WORKER" &&
            db.repairs.some((r) => r.WorkerID === profileId)
          ),
        "This account profile is used by complaints or repairs.",
      );
      db[key].splice(
        db[key].findIndex((p) => p.UserID === id),
        1,
      );
      delete state.verifiers[id];
    }
    const rows = db[key] as DataMap[typeof key][];
    rows.splice(rows.indexOf(row), 1);
    save(state);
  },
  async complaintRepairs(id, signal) {
    signal?.throwIfAborted();
    const { db } = read(),
      s = actor(db);
    const row = record(db, "complaints", id);
    if (!scoped(db, s).complaints.includes(row))
      fail(403, "This complaint is outside your workspace.");
    return db.repairs
      .filter(
        (r) =>
          r.ComplaintID === id &&
          (s.role !== "WORKER" || r.WorkerID === workerId(s)),
      )
      .map(({ RepairID, ComplaintID, Status, CreatedAt, UpdatedAt }) => ({
        RepairID,
        ComplaintID,
        Status,
        CreatedAt,
        UpdatedAt,
      }));
  },
  async overview(signal) {
    return managementQuery(stats.overview, signal);
  },
  async complaintsPerCategory(signal) {
    return managementQuery(stats.byCategory, signal);
  },
  async complaintsByStatus(signal) {
    return managementQuery(stats.byStatus, signal);
  },
  async completedRepairsPerWorker(signal) {
    return managementQuery(stats.completedPerWorker, signal);
  },
  async workersAboveAverage(signal) {
    return managementQuery(stats.aboveAverageWorkers, signal);
  },
  async complaintsPerEmployee(signal) {
    return managementQuery(stats.managedByEmployee, signal);
  },
  async complaintsPerCitizen(signal) {
    return managementQuery(stats.submittedByCitizen, signal);
  },
  async workersWithOpenRepairs(threshold, signal) {
    check(
      Number.isInteger(threshold) && threshold >= 0,
      "Enter a non-negative whole number.",
    );
    return managementQuery(
      (db) => stats.workersWithOpenRepairs(db, threshold),
      signal,
    );
  },
};
