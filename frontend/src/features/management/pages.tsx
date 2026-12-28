import { useState } from "react";
import { Plus } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { api } from "../../services/api";
import { useList, useSession, useWrite } from "../../hooks/data";
import { Button } from "../../components/ui/button";
import { Confirm } from "../../components/ui/confirm";
import {
  Badge,
  CategoryChip,
  Details,
  Field,
  PersonCell,
  PageHeader,
  Panel,
} from "../../components/shared";
import { Ready } from "../../components/ready";
import { DataTable, selectFilter, type Filter } from "../../components/table";
import {
  RecordForm,
  formValues,
  type FormField,
  type Values,
} from "../../components/record-form";
import { useI18n } from "../../lib/i18n";
import { managementCatalog } from "../../lib/i18n-management";
import {
  citizenInput,
  employeeInput,
  identity,
  identityFields,
  passwordField,
  profileFields,
  workerInput,
} from "./fields";
import {
  ids,
  name,
  roleNames,
  userTypes,
  type AccountInput,
  type Category,
  type Citizen,
  type Employee,
  type RoleName,
  type User,
  type Worker,
} from "../../types/model";

type Management = "users" | "citizens" | "workers" | "employees" | "categories";
type Config<T> = {
  title: string;
  singular: string;
  rows: T[];
  columns: ColumnDef<T>[];
  getId: (row: T) => number;
  fields: FormField[];
  filters?: Filter[];
  write?: (v: Values, id?: number) => Promise<unknown>;
  remove?: (id: number) => Promise<void>;
  create?: boolean;
  account?: boolean;
};
const column = <T,>(
  header: string,
  accessorKey: keyof T,
  format?: (value: string) => string,
): ColumnDef<T> => ({
  header,
  accessorKey: String(accessorKey),
  cell: ({ getValue }) => {
    const value = getValue();
    return (
      <span
        className={/ID$/.test(String(accessorKey)) ? "record-code" : undefined}
      >
        {value == null ? "—" : format ? format(String(value)) : String(value)}
      </span>
    );
  },
});
const personColumn = <T extends { FirstName: string; LastName: string }>(
  header: string,
): ColumnDef<T> => ({
  header,
  id: "name",
  accessorFn: name,
  cell: ({ getValue }) => <PersonCell value={String(getValue())} />,
});
const title = {
  users: "User Accounts",
  citizens: "Citizens",
  workers: "Workers",
  employees: "Employees",
  categories: "Categories",
};
export function ManagementPage({ resource }: { resource: Management }) {
  if (resource === "users") return <Users />;
  if (resource === "categories") return <Categories />;
  return <People resource={resource} />;
}
function Users() {
  const { t, date } = useI18n(managementCatalog);
  const records = useList("users");
  const s = useSession().data!;
  return (
    <Ready queries={[records]}>
      {(rows) => (
        <Directory<User>
          config={{
            title: t(title.users),
            singular: "account",
            rows,
            getId: (r) => r.UserID,
            fields: identityFields,
            account: true,
            create: true,
            columns: [
              column(t("User ID"), "UserID"),
              {
                header: t("Username"),
                accessorKey: "Username",
                cell: ({ row }) => <PersonCell value={row.original.Username} />,
              },
              column(t("Email"), "Email"),
              {
                header: t("User type"),
                accessorKey: "Usertype",
                cell: ({ row }) => (
                  <Badge value={roleNames[row.original.Usertype]} />
                ),
              },
              {
                header: t("Created"),
                accessorKey: "CreatedAt",
                cell: ({ row }) => date(row.original.CreatedAt),
              },
            ],
            filters: [
              selectFilter<User>(
                "role",
                t("All user types"),
                userTypes.map((r) => [r, t(roleNames[r])]),
                (r) => r.Usertype,
              ),
            ],
            write: async (v, id) => {
              if (id === undefined) throw new Error(t("Account ID required."));
              return api.updateAccount(id, identity(v));
            },
            remove: (id) =>
              id === s.user.UserID
                ? Promise.reject(
                    new Error(t("You cannot delete your own account.")),
                  )
                : api.remove("users", id),
          }}
          own={s.user.UserID}
        />
      )}
    </Ready>
  );
}
function Categories() {
  const { t } = useI18n(managementCatalog);
  const records = useList("categories");
  return (
    <Ready queries={[records]}>
      {(rows) => (
        <Directory<Category>
          config={{
            title: t(title.categories),
            singular: "category",
            rows,
            getId: (r) => r.CategoryID,
            create: true,
            columns: [
              column(t("ID"), "CategoryID"),
              {
                header: t("Category"),
                accessorKey: "CategoryName",
                cell: ({ row }) => (
                  <CategoryChip name={row.original.CategoryName} />
                ),
              },
              column(t("Description"), "Description"),
            ],
            fields: [
              {
                key: "CategoryName",
                label: t("Category name"),
                required: true,
                max: 100,
              },
              {
                key: "Description",
                label: t("Description"),
                type: "textarea",
                max: 200,
              },
            ],
            write: (v, id) =>
              api.saveCategory(
                {
                  CategoryName: v.CategoryName,
                  Description: v.Description || null,
                },
                id,
              ),
            remove: (id) => api.remove("categories", id),
          }}
        />
      )}
    </Ready>
  );
}
function People({
  resource,
}: {
  resource: "citizens" | "workers" | "employees";
}) {
  const { t, date, language } = useI18n(managementCatalog);
  const dateValue = (value: string) =>
    language === "en" ? value : date(value);
  const citizens = useList("citizens"),
    workers = useList("workers"),
    employees = useList("employees");
  return (
    <Ready queries={[citizens, workers, employees]}>
      {(citizens, workers, employees) => {
        if (resource === "citizens")
          return (
            <Directory<Citizen>
              key={resource}
              config={{
                title: t(title[resource]),
                singular: "citizen",
                rows: citizens,
                getId: (r) => r.CitizenID,
                fields: profileFields.CITIZEN,
                columns: [
                  column(t("Citizen ID"), ids.citizens),
                  column(t("User ID"), "UserID"),
                  personColumn(t("Name")),
                  column(t("Date of birth"), "DateOfBirth", dateValue),
                  column(t("Address"), "Address"),
                  column(t("Phone number"), "PhoneNumber"),
                ],
              }}
            />
          );
        if (resource === "employees")
          return (
            <Directory<Employee>
              key={resource}
              config={{
                title: t(title[resource]),
                singular: "employee",
                rows: employees,
                getId: (r) => r.EmployeeID,
                fields: profileFields.EMPLOYEE,
                columns: [
                  column(t("Employee ID"), ids.employees),
                  column(t("User ID"), "UserID"),
                  personColumn(t("Name")),
                  column(t("Position"), "Position"),
                  column(t("Hire date"), "HireDate", dateValue),
                ],
              }}
            />
          );
        return (
          <Directory<Worker>
            key={resource}
            config={{
              title: t(title[resource]),
              singular: "worker",
              rows: workers,
              getId: (r) => r.WorkerID,
              fields: profileFields.WORKER,
              columns: [
                column(t("Worker ID"), ids.workers),
                column(t("User ID"), "UserID"),
                personColumn(t("Name")),
                column(t("Department"), "Department"),
                column(t("Specialization"), "Specialization", t),
                column(t("Hire date"), "HireDate", dateValue),
              ],
              filters: [
                selectFilter<Worker>(
                  "department",
                  t("All departments"),
                  [
                    ...new Set(
                      workers.flatMap((w) =>
                        w.Department ? [w.Department] : [],
                      ),
                    ),
                  ].map((d) => [d, d]),
                  (r) => r.Department,
                ),
              ],
              write: (v, id) =>
                api.updateSubtype("workers", id!, workerInput(v)),
              create: true,
              account: true,
            }}
          />
        );
      }}
    </Ready>
  );
}
function Directory<T extends object>({
  config,
  own,
}: {
  config: Config<T>;
  own?: number;
}) {
  const { t, date, language } = useI18n(managementCatalog);
  const [selection, setSelection] = useState<{
    row?: T;
    detail?: boolean;
  } | null>(null);
  const close = () => setSelection(null);
  const write = useWrite(
    (values: Values) =>
      config.write!(
        values,
        selection?.row ? config.getId(selection.row) : undefined,
      ),
    t("Changes saved"),
    close,
  );
  const remove = useWrite(
    (id: number) => config.remove!(id),
    t("Record deleted"),
    close,
  );
  const columns: ColumnDef<T>[] = [
    ...config.columns,
    {
      header: t("Actions"),
      id: "actions",
      cell: ({ row }) => (
        <div className="actions">
          <Button
            size="small"
            variant="ghost"
            onClick={() => setSelection({ row: row.original, detail: true })}
          >
            {t("View")}
          </Button>
          {config.write && (
            <Button
              size="small"
              variant="outline"
              onClick={() => setSelection({ row: row.original })}
            >
              {t("Edit")}
            </Button>
          )}
          {config.remove && config.getId(row.original) !== own && (
            <Confirm
              trigger={
                <Button
                  size="small"
                  variant="ghost"
                  disabled={remove.isPending}
                >
                  {t("Delete")}
                </Button>
              }
              title={t("Delete " + config.singular + "?")}
              description={t(
                "Related complaints or repairs may prevent deletion.",
              )}
              accept={t("Delete record")}
              onAccept={() => remove.mutate(config.getId(row.original))}
            />
          )}
        </div>
      ),
    },
  ];
  function detailEntries(row: T): [string, string][] {
    return config.fields.map((field) => {
      const value = Reflect.get(row, field.key);
      const format =
        field.type === "date" && language !== "en"
          ? date
          : field.key === "Specialization"
            ? t
            : String;
      return [t(field.label), value == null ? "—" : format(String(value))];
    });
  }
  return (
    <>
      <PageHeader
        title={config.title}
        description={t(
          "Review municipal records and their linked information.",
        )}
      >
        {config.create && (
          <Button onClick={() => setSelection({})}>
            <Plus size={17} /> {t("Add " + config.singular)}
          </Button>
        )}
      </PageHeader>
      {selection && (
        <Panel
          title={t(
            (selection.detail ? "View " : selection.row ? "Edit " : "Add ") +
              config.singular,
          )}
          className="form-panel"
          action={
            <Button variant="ghost" onClick={close}>
              {t("Close")}
            </Button>
          }
        >
          {selection.detail && selection.row ? (
            <div className="panel-body">
              <Details entries={detailEntries(selection.row)} />
            </div>
          ) : config.account && !selection.row ? (
            <AccountForm
              close={close}
              lockedRole={config.singular === "worker" ? "WORKER" : undefined}
            />
          ) : (
            <RecordForm
              key={selection.row ? config.getId(selection.row) : "new"}
              fields={config.fields}
              initial={selection.row ? formValues(selection.row) : {}}
              busy={write.isPending}
              submit={(v) => write.mutate(v)}
              cancel={close}
            />
          )}
        </Panel>
      )}
      <Panel>
        <DataTable
          rows={config.rows}
          columns={columns}
          search={(row) => Object.values(row).filter(Boolean).join(" ")}
          filters={config.filters}
        />
      </Panel>
    </>
  );
}
function AccountForm({
  close,
  lockedRole,
}: {
  close: () => void;
  lockedRole?: RoleName;
}) {
  const { t } = useI18n(managementCatalog);
  const [role, setRole] = useState<RoleName>(lockedRole ?? "CITIZEN");
  const write = useWrite(
    (v: Values) => {
      const common = { ...identity(v), password: v.password };
      const input: AccountInput =
        role === "CITIZEN"
          ? { ...common, Usertype: role, profile: citizenInput(v) }
          : role === "WORKER"
            ? { ...common, Usertype: role, profile: workerInput(v) }
            : { ...common, Usertype: role, profile: employeeInput(v) };
      return api.createAccount(input);
    },
    t("Account and profile created"),
    close,
  );
  return (
    <>
      {!lockedRole && (
        <div className="panel-body">
          <Field label={t("User type")}>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as RoleName)}
            >
              {userTypes.map((r) => (
                <option key={r} value={r}>
                  {t(roleNames[r])}
                </option>
              ))}
            </select>
          </Field>
        </div>
      )}
      <RecordForm
        key={role}
        fields={[...identityFields, passwordField, ...profileFields[role]]}
        initial={{}}
        busy={write.isPending}
        submit={(v) => write.mutate(v)}
        cancel={close}
        label={t("Create account")}
      />
    </>
  );
}
