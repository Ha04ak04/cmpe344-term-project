import fixture from "./fixture.json";
import { addDemoActivity } from "./demo-additions";
import type { Database } from "../../types/model";

export const demoAccounts = [
  {
    role: "Employee",
    email: "employee@smartcity.example",
    password: "Employee123!",
    userId: 2684,
  },
  {
    role: "Worker",
    email: "worker@smartcity.example",
    password: "Worker123!",
    userId: 5657,
  },
  {
    role: "Citizen",
    email: "citizen@smartcity.example",
    password: "Citizen123!",
    userId: 2924,
  },
] as const;

export function sourceFixture(): Database {
  // The committed fixture preserves the supplied rows and omits the credential column.
  return structuredClone({
    users: fixture.Users,
    citizens: fixture.Citizens,
    workers: fixture.Workers,
    employees: fixture.Employees,
    complaints: fixture.Complaints,
    categories: fixture.Categories,
    "complaint-categories": fixture.ComplaintCategories,
    repairs: fixture.Repairs,
  }) as Database;
}

export const seed = () => addDemoActivity(sourceFixture());
