export const userTypes = ["EMPLOYEE", "WORKER", "CITIZEN"] as const;
export const complaintStatuses = [
  "Pending",
  "In Progress",
  "Resolved",
  "Closed",
  "Rejected",
] as const;
export const repairStatuses = [
  "Pending",
  "In Progress",
  "Completed",
  "Cancelled",
] as const;
export const specializations = [
  "ELECTRICIAN",
  "PLUMBER",
  "ROAD MAINTENANCE",
  "STREET LIGHT MAINTENANCE",
  "GARBAGE COLLECTION",
] as const;
export type RoleName = (typeof userTypes)[number];
export const roleNames = {
  EMPLOYEE: "Employee",
  WORKER: "Worker",
  CITIZEN: "Citizen",
};
export const permissions = {
  management: ["EMPLOYEE"],
  complaintCreate: ["CITIZEN", "EMPLOYEE"],
  repairWrite: ["WORKER", "EMPLOYEE"],
} satisfies Record<string, RoleName[]>;
export const can = (role: RoleName, key: keyof typeof permissions) =>
  (permissions[key] as RoleName[]).includes(role);
export const label = (value: string) => value;
export const preview = (value: string) =>
  value.length > 72 ? value.slice(0, 69) + "…" : value;
type Timestamps = { CreatedAt: string | null; UpdatedAt: string | null };
type Name = { FirstName: string; LastName: string };
export interface User extends Timestamps {
  UserID: number;
  Username: string;
  Email: string;
  Usertype: RoleName;
}
export interface Citizen extends Name {
  CitizenID: number;
  UserID: number;
  DateOfBirth: string;
  Address: string | null;
  PhoneNumber: string | null;
}
export interface Worker extends Name {
  WorkerID: number;
  UserID: number;
  Department: string | null;
  HireDate: string;
  Specialization: (typeof specializations)[number] | null;
}
export interface Employee extends Name {
  EmployeeID: number;
  UserID: number;
  Position: string | null;
  HireDate: string;
}
export interface Complaint extends Timestamps {
  ComplaintID: number;
  CitizenID: number | null;
  WorkerID: number | null;
  EmployeeID: number | null;
  ComplaintText: string;
  Status: (typeof complaintStatuses)[number] | null;
}
export interface Category {
  CategoryID: number;
  CategoryName: string;
  Description: string | null;
}
export interface ComplaintCategory {
  ComplaintID: number;
  CategoryID: number;
}
export interface Repair extends Timestamps {
  RepairID: number;
  ComplaintID: number | null;
  WorkerID: number;
  RepairDescription: string;
  Status: (typeof repairStatuses)[number] | null;
}
export interface DataMap {
  users: User;
  citizens: Citizen;
  workers: Worker;
  employees: Employee;
  complaints: Complaint;
  categories: Category;
  "complaint-categories": ComplaintCategory;
  repairs: Repair;
}
export type Resource = keyof DataMap;
export type Database = { [K in Resource]: DataMap[K][] };
export const ids = {
  users: "UserID",
  citizens: "CitizenID",
  workers: "WorkerID",
  employees: "EmployeeID",
  complaints: "ComplaintID",
  categories: "CategoryID",
  repairs: "RepairID",
} as const;
export type Entity = keyof typeof ids;
export type CitizenInput = Omit<Citizen, "CitizenID" | "UserID">;
export type WorkerInput = Omit<Worker, "WorkerID" | "UserID">;
export type EmployeeInput = Omit<Employee, "EmployeeID" | "UserID">;
type Account = Pick<User, "Username" | "Email"> & { password: string };
export type Registration = Account & CitizenInput;
export type AccountInput = Account &
  (
    | { Usertype: "CITIZEN"; profile: CitizenInput }
    | { Usertype: "WORKER"; profile: WorkerInput }
    | { Usertype: "EMPLOYEE"; profile: EmployeeInput }
  );
export type ProfileInput = Pick<User, "Username" | "Email"> &
  (CitizenInput | WorkerInput | EmployeeInput);
export type ComplaintInput = Pick<Complaint, "ComplaintText"> &
  Partial<
    Pick<Complaint, "CitizenID" | "WorkerID" | "EmployeeID" | "Status">
  > & { CategoryIDs: number[] };
export type RepairInput = Pick<
  Repair,
  "ComplaintID" | "WorkerID" | "RepairDescription"
> &
  Partial<Pick<Repair, "Status">>;
export type CategoryInput = Pick<Category, "CategoryName" | "Description">;
export type Profile = Citizen | Worker | Employee;
export type Session = {
  user: User;
  profile: Profile;
  role: RoleName;
  full_name: string;
};
export const name = (p?: Name) =>
  p ? p.FirstName + " " + p.LastName : "Unassigned";
export interface Login {
  email: string;
  password: string;
  remember: boolean;
}
export interface Count {
  name: string;
  value: number;
}
export interface StatusCount extends Count {
  percentage: number;
}
export interface PersonCount extends Count {
  id: number;
}
export interface Overview {
  complaints: number;
  pending: number;
  inProgress: number;
  resolved: number;
  repairs: number;
  completed: number;
  citizens: number;
  workers: number;
  trend: Count[];
  categories: Count[];
  complaintStatuses: Count[];
  repairStatuses: Count[];
  workload: Count[];
  managed: Count[];
}
export type RepairSummary = Pick<
  Repair,
  "RepairID" | "ComplaintID" | "Status" | "CreatedAt" | "UpdatedAt"
>;
export const complaintCode = (id: number) => "CMP-" + id;
export const repairCode = (id: number) => "REP-" + id;
export function categoriesFor(
  db: Pick<Database, "categories" | "complaint-categories">,
  id: number,
) {
  const linked = new Set(
    db["complaint-categories"]
      .filter((link) => link.ComplaintID === id)
      .map((link) => link.CategoryID),
  );
  return db.categories.filter((category) => linked.has(category.CategoryID));
}
