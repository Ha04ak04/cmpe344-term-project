import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { Confirm } from "../../components/ui/confirm";
import { DataTable, selectFilter, type Filter } from "../../components/table";
import {
  Badge,
  CategoryChip,
  PersonCell,
  Details,
  Empty,
  PageHeader,
  PageLink,
  Panel,
} from "../../components/shared";
import { Ready } from "../../components/ready";
import {
  RecordForm,
  formValues,
  optionalId,
  type FormField,
  type Values,
} from "../../components/record-form";
import { useList, useRecord, useSession, useWrite } from "../../hooks/data";
import { date as defaultDate } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { operationsCatalog } from "../../lib/i18n-operations";
import { api } from "../../services/api";
import {
  can,
  categoriesFor,
  complaintCode,
  complaintStatuses,
  name,
  preview,
  repairCode,
  type Category,
  type Complaint,
  type ComplaintInput,
  type Database,
  type RepairSummary,
  type Session,
} from "../../types/model";

type Lookups = Pick<
  Database,
  "categories" | "complaint-categories" | "citizens" | "workers" | "employees"
>;
const useLookups = () => {
  const categories = useList("categories"),
    links = useList("complaint-categories"),
    citizens = useList("citizens"),
    workers = useList("workers"),
    employees = useList("employees");
  return [categories, links, citizens, workers, employees] as const;
};
const dataFor = ([categories, links, citizens, workers, employees]: [
  Lookups["categories"],
  Lookups["complaint-categories"],
  Lookups["citizens"],
  Lookups["workers"],
  Lookups["employees"],
]): Lookups => ({
  categories,
  "complaint-categories": links,
  citizens,
  workers,
  employees,
});
const person = (
  d: Lookups,
  key: "citizens" | "workers" | "employees",
  id: number | null,
) => {
  if (id === null) return "Unassigned";
  const field = {
    citizens: "CitizenID",
    workers: "WorkerID",
    employees: "EmployeeID",
  }[key];
  const profile = d[key].find((p) => Reflect.get(p, field) === id);
  return profile ? name(profile) : "#" + id;
};
const personOptions = (
  d: Lookups,
  key: "citizens" | "workers" | "employees",
): [string, string][] => {
  const field = {
    citizens: "CitizenID",
    workers: "WorkerID",
    employees: "EmployeeID",
  }[key];
  return d[key].map((p) => [String(Reflect.get(p, field)), name(p)]);
};
const eligible = (r: Complaint, s: Session) =>
  can(s.role, "management") ||
  ("CitizenID" in s.profile &&
    r.CitizenID === s.profile.CitizenID &&
    r.Status === "Pending" &&
    r.WorkerID === null &&
    r.EmployeeID === null);
function Chips({ categories }: { categories: Category[] }) {
  return categories.length ? (
    <span className="category-chips">
      {categories.map((c) => (
        <CategoryChip key={c.CategoryID} name={c.CategoryName} />
      ))}
    </span>
  ) : (
    <span>—</span>
  );
}
export function complaintColumns(
  data: Lookups,
  manager: boolean,
  compact = false,
  { t, date }: Pick<ReturnType<typeof useI18n>, "t" | "date"> = {
    t: (message) => message,
    date: defaultDate,
  },
): ColumnDef<Complaint>[] {
  return [
    {
      header: t("ID"),
      accessorKey: "ComplaintID",
      cell: ({ row }) => (
        <Link
          className="record-link"
          to={"/complaints/" + row.original.ComplaintID}
        >
          {complaintCode(row.original.ComplaintID)}
        </Link>
      ),
    },
    {
      header: t("Complaint"),
      accessorKey: "ComplaintText",
      cell: ({ row }) => (
        <span
          className="complaint-preview"
          title={row.original.ComplaintText}
          dir="auto"
        >
          {preview(row.original.ComplaintText)}
        </span>
      ),
    },
    {
      header: t("Status"),
      accessorKey: "Status",
      cell: ({ row }) => <Badge value={row.original.Status ?? "Unset"} />,
    },
    ...(manager && !compact
      ? ([
          {
            header: t("Citizen"),
            id: "citizen",
            accessorFn: (r) => person(data, "citizens", r.CitizenID),
            cell: ({ getValue }) => <PersonCell value={String(getValue())} />,
          },
          {
            header: t("Worker"),
            id: "worker",
            accessorFn: (r) => person(data, "workers", r.WorkerID),
            cell: ({ getValue }) => <PersonCell value={String(getValue())} />,
          },
          {
            header: t("Managing employee"),
            id: "employee",
            accessorFn: (r) => person(data, "employees", r.EmployeeID),
            cell: ({ getValue }) => <PersonCell value={String(getValue())} />,
          },
        ] satisfies ColumnDef<Complaint>[])
      : []),
    {
      header: t("Categories"),
      id: "categories",
      accessorFn: (r) =>
        categoriesFor(data, r.ComplaintID)
          .map((c) => c.CategoryName)
          .join(", "),
      cell: ({ row }) => (
        <Chips categories={categoriesFor(data, row.original.ComplaintID)} />
      ),
    },
    {
      header: t("Created"),
      accessorKey: "CreatedAt",
      cell: ({ row }) => date(row.original.CreatedAt),
    },
    ...(!compact
      ? ([
          {
            header: t("Updated"),
            accessorKey: "UpdatedAt",
            cell: ({ row }) => date(row.original.UpdatedAt),
          },
          {
            header: t("Actions"),
            id: "actions",
            cell: ({ row }) => (
              <PageLink to={"/complaints/" + row.original.ComplaintID}>
                {t("View")}
              </PageLink>
            ),
          },
        ] satisfies ColumnDef<Complaint>[])
      : []),
  ];
}
export function ComplaintsPage() {
  const { t, date } = useI18n(operationsCatalog);
  const s = useSession().data!,
    manager = can(s.role, "management");
  const rows = useList("complaints"),
    lookups = useLookups();
  return (
    <>
      <PageHeader
        title={t(
          manager
            ? "Complaints"
            : s.role === "WORKER"
              ? "Assigned Complaints"
              : "My Complaints",
        )}
        description={t(
          "Review municipal complaints, classifications, and progress.",
        )}
      >
        {can(s.role, "complaintCreate") && (
          <Button asChild>
            <Link to="/complaints/new">
              <Plus size={17} />{" "}
              {t(manager ? "New complaint" : "Submit complaint")}
            </Link>
          </Button>
        )}
      </PageHeader>
      <Ready queries={[rows, ...lookups]}>
        {(rows, ...lookup) => {
          const data = dataFor(lookup);
          const filters: Filter[] = [
            selectFilter<Complaint>(
              "status",
              t("All statuses"),
              [
                ...complaintStatuses.map((v) => [v, t(v)] as [string, string]),
                ["Unset", t("Unset")],
              ],
              (r) => r.Status ?? "Unset",
            ),
            {
              id: "category",
              name: t("All categories"),
              options: data.categories.map((c) => [
                String(c.CategoryID),
                c.CategoryName,
              ]),
              matches: (v, r) =>
                categoriesFor(data, (r as Complaint).ComplaintID).some(
                  (c) => String(c.CategoryID) === v,
                ),
            },
            ...(manager
              ? [
                  selectFilter<Complaint>(
                    "worker",
                    t("All workers"),
                    [
                      ["null", t("Unassigned")],
                      ...personOptions(data, "workers"),
                    ],
                    (r) => r.WorkerID,
                  ),
                  selectFilter<Complaint>(
                    "employee",
                    t("All managing employees"),
                    [
                      ["null", t("Unassigned")],
                      ...personOptions(data, "employees"),
                    ],
                    (r) => r.EmployeeID,
                  ),
                ]
              : []),
            {
              id: "from",
              name: t("From"),
              type: "date",
              matches: (v, r) =>
                ((r as Complaint).CreatedAt ?? "").slice(0, 10) >= v,
            },
            {
              id: "to",
              name: t("To"),
              type: "date",
              matches: (v, r) =>
                Boolean(
                  (r as Complaint).CreatedAt &&
                  (r as Complaint).CreatedAt!.slice(0, 10) <= v,
                ),
            },
          ];
          return (
            <Panel>
              <DataTable
                rows={[...rows].sort((a, b) =>
                  (b.CreatedAt ?? "").localeCompare(a.CreatedAt ?? ""),
                )}
                columns={complaintColumns(data, manager, false, { t, date })}
                filters={filters}
                search={(r) =>
                  [
                    complaintCode(r.ComplaintID),
                    r.ComplaintText,
                    person(data, "citizens", r.CitizenID),
                    person(data, "workers", r.WorkerID),
                    person(data, "employees", r.EmployeeID),
                    ...categoriesFor(data, r.ComplaintID).map(
                      (c) => c.CategoryName,
                    ),
                  ].join(" ")
                }
              />
            </Panel>
          );
        }}
      </Ready>
    </>
  );
}
export function ComplaintFormPage({ edit = false }: { edit?: boolean }) {
  const { id } = useParams();
  return edit ? <Edit id={Number(id)} /> : <ComplaintFormData />;
}
function Edit({ id }: { id: number }) {
  const { t } = useI18n(operationsCatalog);
  const row = useRecord("complaints", id),
    s = useSession().data!;
  return (
    <Ready queries={[row]}>
      {(row) =>
        eligible(row, s) ? (
          <ComplaintFormData row={row} />
        ) : (
          <Empty
            title={t("This complaint is locked")}
            description={t(
              "Citizens can edit their own unassigned pending complaints.",
            )}
          />
        )
      }
    </Ready>
  );
}
function ComplaintFormData({ row }: { row?: Complaint }) {
  const lookups = useLookups();
  return (
    <Ready queries={lookups}>
      {(...list) => (
        <ComplaintForm
          key={row?.ComplaintID ?? "new"}
          row={row}
          data={dataFor(list)}
        />
      )}
    </Ready>
  );
}
function ComplaintForm({ row, data }: { row?: Complaint; data: Lookups }) {
  const { t } = useI18n(operationsCatalog);
  const s = useSession().data!,
    manager = can(s.role, "management"),
    nav = useNavigate();
  const [selected, setSelected] = useState(
    categoriesFor(data, row?.ComplaintID ?? 0).map((c) => c.CategoryID),
  );
  const write = useWrite(
    (values: ComplaintInput) => api.saveComplaint(values, row?.ComplaintID),
    t(row ? "Complaint updated" : "Complaint submitted"),
    (r) => nav("/complaints/" + r.ComplaintID),
  );
  const fields: FormField[] = [
    {
      key: "ComplaintText",
      label: t("Complaint text"),
      type: "textarea",
      required: true,
      max: 65535,
    },
  ];
  if (manager)
    fields.push(
      {
        key: "CitizenID",
        label: t("Citizen"),
        emptyLabel: t("Unassigned"),
        options: personOptions(data, "citizens"),
      },
      {
        key: "WorkerID",
        label: t("Assigned worker"),
        emptyLabel: t("Unassigned"),
        options: personOptions(data, "workers"),
      },
      {
        key: "EmployeeID",
        label: t("Managing employee"),
        emptyLabel: t("Unassigned"),
        options: personOptions(data, "employees"),
      },
      {
        key: "Status",
        label: t("Status"),
        emptyLabel: t("Unset"),
        options: complaintStatuses.map((v) => [v, t(v)]),
      },
    );
  const submit = (v: Values) =>
    write.mutate({
      ComplaintText: v.ComplaintText,
      CategoryIDs: selected,
      ...(manager
        ? {
            CitizenID: optionalId(v.CitizenID),
            WorkerID: optionalId(v.WorkerID),
            EmployeeID: optionalId(v.EmployeeID),
            Status: (v.Status || null) as Complaint["Status"],
          }
        : {}),
    });
  return (
    <>
      <PageHeader
        title={t(row ? "Edit complaint" : "Submit a complaint")}
        description={t(
          "Describe the issue and select any relevant categories.",
        )}
      />
      <Panel title={t("Complaint information")} className="form-panel">
        <RecordForm
          fields={fields}
          initial={formValues(row ?? { Status: "Pending" })}
          busy={write.isPending}
          submit={submit}
          cancel={() => nav("/complaints" + (row ? "/" + row.ComplaintID : ""))}
          label={t(row ? "Save changes" : "Submit complaint")}
        >
          <fieldset className="category-field">
            <legend>{t("Categories")}</legend>
            <div className="category-chips">
              {data.categories
                .filter((c) => selected.includes(c.CategoryID))
                .map((c) => (
                  <button
                    type="button"
                    className="category-chip"
                    key={c.CategoryID}
                    aria-label={t("Remove {category}", {
                      category: c.CategoryName,
                    })}
                    onClick={() =>
                      setSelected(selected.filter((id) => id !== c.CategoryID))
                    }
                  >
                    {c.CategoryName}
                    <X size={13} />
                  </button>
                ))}
            </div>
            <label className="field">
              {t("Add category")}
              <select
                value=""
                onChange={(e) => {
                  const id = Number(e.target.value);
                  if (id && !selected.includes(id))
                    setSelected([...selected, id]);
                }}
              >
                <option value="">{t("Select a category")}</option>
                {data.categories
                  .filter((c) => !selected.includes(c.CategoryID))
                  .map((c) => (
                    <option key={c.CategoryID} value={c.CategoryID}>
                      {c.CategoryName}
                    </option>
                  ))}
              </select>
            </label>
          </fieldset>
        </RecordForm>
      </Panel>
    </>
  );
}
export function ComplaintDetailPage() {
  const id = Number(useParams().id),
    query = useRecord("complaints", id),
    lookups = useLookups();
  const repairs = useQuery({
    queryKey: ["complaint-repairs", id],
    queryFn: ({ signal }) => api.complaintRepairs(id, signal),
  });
  return (
    <Ready queries={[query, repairs, ...lookups]}>
      {(row, repairs, ...lookup) => (
        <ComplaintDetail row={row} repairs={repairs} data={dataFor(lookup)} />
      )}
    </Ready>
  );
}
function ComplaintDetail({
  row,
  repairs,
  data,
}: {
  row: Complaint;
  repairs: RepairSummary[];
  data: Lookups;
}) {
  const { t, date } = useI18n(operationsCatalog);
  const s = useSession().data!,
    nav = useNavigate(),
    manager = can(s.role, "management");
  const remove = useWrite(
    () => api.remove("complaints", row.ComplaintID),
    t("Complaint deleted"),
    () => nav("/complaints"),
  );
  const assignment = (
    key: "citizens" | "workers" | "employees",
    id: number | null,
  ) => (id === null ? t("Unassigned") : person(data, key, id));
  return (
    <>
      <PageHeader
        title={complaintCode(row.ComplaintID)}
        description={t("Complaint details and repair progress")}
      >
        {eligible(row, s) && (
          <PageLink to={"/complaints/" + row.ComplaintID + "/edit"}>
            {t("Edit complaint")}
          </PageLink>
        )}
        {manager && (
          <Button asChild>
            <Link to={"/repairs/new?complaint=" + row.ComplaintID}>
              {t("Add repair")}
            </Link>
          </Button>
        )}
        {eligible(row, s) && !repairs.length && (
          <Confirm
            trigger={
              <Button variant="danger" disabled={remove.isPending}>
                {t("Delete complaint")}
              </Button>
            }
            title={t("Delete complaint?")}
            description={t("Its category associations will also be removed.")}
            accept={t("Delete complaint")}
            onAccept={() => remove.mutate()}
          />
        )}
      </PageHeader>
      <Panel title={t("Complaint details")}>
        <div className="panel-body">
          <Badge value={row.Status ?? "Unset"} />
          <p className="prose-copy" dir="auto">
            {row.ComplaintText}
          </p>
          <Details
            entries={[
              [
                t("Categories"),
                <Chips categories={categoriesFor(data, row.ComplaintID)} />,
              ],
              [t("Citizen"), assignment("citizens", row.CitizenID)],
              [t("Assigned worker"), assignment("workers", row.WorkerID)],
              [t("Managing employee"), assignment("employees", row.EmployeeID)],
              [t("Created"), date(row.CreatedAt, true)],
              [t("Updated"), date(row.UpdatedAt, true)],
            ]}
          />
        </div>
      </Panel>
      <Panel title={t("Repair progress")}>
        <DataTable
          compact
          rows={repairs}
          columns={[
            {
              header: t("Repair"),
              accessorKey: "RepairID",
              cell: ({ row }) =>
                s.role === "CITIZEN" ? (
                  repairCode(row.original.RepairID)
                ) : (
                  <Link
                    className="record-link"
                    to={"/repairs/" + row.original.RepairID}
                  >
                    {repairCode(row.original.RepairID)}
                  </Link>
                ),
            },
            {
              header: t("Status"),
              accessorKey: "Status",
              cell: ({ row }) => (
                <Badge value={row.original.Status ?? "Unset"} />
              ),
            },
            {
              header: t("Updated"),
              accessorKey: "UpdatedAt",
              cell: ({ row }) => date(row.original.UpdatedAt, true),
            },
          ]}
        />
      </Panel>
    </>
  );
}
