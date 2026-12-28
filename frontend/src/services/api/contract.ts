import type {
  AccountInput,
  Category,
  CategoryInput,
  CitizenInput,
  Complaint,
  ComplaintInput,
  Count,
  DataMap,
  EmployeeInput,
  Entity,
  Login,
  Overview,
  PersonCount,
  ProfileInput,
  Registration,
  Repair,
  RepairInput,
  RepairSummary,
  Resource,
  Session,
  StatusCount,
  User,
  WorkerInput,
} from "../../types/model";
export class ServiceError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}
export interface CityApi {
  me(signal?: AbortSignal): Promise<Session | null>;
  login(input: Login): Promise<Session>;
  register(input: Registration): Promise<Session>;
  logout(): Promise<void>;
  list<K extends Resource>(
    resource: K,
    options?: { signal?: AbortSignal },
  ): Promise<{ items: DataMap[K][]; total: number }>;
  get<K extends Entity>(
    resource: K,
    id: number,
    signal?: AbortSignal,
  ): Promise<DataMap[K]>;
  profile(input: ProfileInput): Promise<Session>;
  createAccount(input: AccountInput): Promise<User>;
  updateAccount(
    id: number,
    input: Pick<User, "Username" | "Email">,
  ): Promise<User>;
  updateSubtype<K extends "citizens" | "workers" | "employees">(
    key: K,
    id: number,
    input: {
      citizens: CitizenInput;
      workers: WorkerInput;
      employees: EmployeeInput;
    }[K],
  ): Promise<DataMap[K]>;
  saveCategory(input: CategoryInput, id?: number): Promise<Category>;
  saveComplaint(input: ComplaintInput, id?: number): Promise<Complaint>;
  saveRepair(input: RepairInput, id?: number): Promise<Repair>;
  remove(
    key: "users" | "categories" | "complaints" | "repairs",
    id: number,
  ): Promise<void>;
  complaintRepairs(id: number, signal?: AbortSignal): Promise<RepairSummary[]>;
  overview(signal?: AbortSignal): Promise<Overview>;
  complaintsPerCategory(signal?: AbortSignal): Promise<Count[]>;
  complaintsByStatus(signal?: AbortSignal): Promise<StatusCount[]>;
  completedRepairsPerWorker(signal?: AbortSignal): Promise<PersonCount[]>;
  workersAboveAverage(signal?: AbortSignal): Promise<PersonCount[]>;
  complaintsPerEmployee(signal?: AbortSignal): Promise<PersonCount[]>;
  complaintsPerCitizen(signal?: AbortSignal): Promise<PersonCount[]>;
  workersWithOpenRepairs(
    threshold: number,
    signal?: AbortSignal,
  ): Promise<PersonCount[]>;
}
