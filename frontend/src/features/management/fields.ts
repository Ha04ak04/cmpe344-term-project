import type { FormField, Values } from "../../components/record-form";
import {
  specializations,
  type CitizenInput,
  type EmployeeInput,
  type RoleName,
  type WorkerInput,
} from "../../types/model";
export const identityFields: FormField[] = [
  { key: "Username", label: "Username", required: true, max: 50 },
  {
    key: "Email",
    label: "Email address",
    required: true,
    max: 100,
    type: "email",
  },
];
export const passwordField: FormField = {
  key: "password",
  label: "Password",
  required: true,
  type: "password",
};
const nameFields: FormField[] = [
  { key: "FirstName", label: "First name", required: true, max: 50 },
  { key: "LastName", label: "Last name", required: true, max: 50 },
];
const hire: FormField = {
  key: "HireDate",
  label: "Hire date",
  required: true,
  type: "date",
};
export const profileFields: Record<RoleName, FormField[]> = {
  CITIZEN: [
    ...nameFields,
    {
      key: "DateOfBirth",
      label: "Date of birth",
      required: true,
      type: "date",
    },
    { key: "Address", label: "Address", max: 255 },
    { key: "PhoneNumber", label: "Phone number", max: 15, type: "tel" },
  ],
  WORKER: [
    ...nameFields,
    { key: "Department", label: "Department", max: 50 },
    hire,
    {
      key: "Specialization",
      label: "Specialization",
      options: specializations.map((v) => [v, v]),
    },
  ],
  EMPLOYEE: [
    ...nameFields,
    { key: "Position", label: "Position", max: 50 },
    hire,
  ],
};
const personal = (v: Values) => ({
  FirstName: v.FirstName,
  LastName: v.LastName,
});
export const citizenInput = (v: Values): CitizenInput => ({
  ...personal(v),
  DateOfBirth: v.DateOfBirth,
  Address: v.Address || null,
  PhoneNumber: v.PhoneNumber || null,
});
export const workerInput = (v: Values): WorkerInput => ({
  ...personal(v),
  Department: v.Department || null,
  HireDate: v.HireDate,
  Specialization: (v.Specialization || null) as WorkerInput["Specialization"],
});
export const employeeInput = (v: Values): EmployeeInput => ({
  ...personal(v),
  Position: v.Position || null,
  HireDate: v.HireDate,
});
export const profileInput = (role: RoleName, v: Values) =>
  role === "CITIZEN"
    ? citizenInput(v)
    : role === "WORKER"
      ? workerInput(v)
      : employeeInput(v);
export const identity = (v: Values) => ({
  Username: v.Username,
  Email: v.Email,
});
