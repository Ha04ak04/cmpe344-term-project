import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { api } from "../../services/api";
import { useList, useRecord, useSession, useWrite } from "../../hooks/data";
import { Button } from "../../components/ui/button";
import { Confirm } from "../../components/ui/confirm";
import { DataTable, selectFilter } from "../../components/table";
import {
  Badge,
  PersonCell,
  Details,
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
} from "../../components/record-form";
import { date as defaultDate } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { operationsCatalog } from "../../lib/i18n-operations";
import {
  can,
  complaintCode,
  name,
  preview,
  repairCode,
  repairStatuses,
  type Complaint,
  type Repair,
  type RepairInput,
  type Worker,
} from "../../types/model";

const workerName = (workers: Worker[], id: number) =>
  workers.some((w) => w.WorkerID === id)
    ? name(workers.find((w) => w.WorkerID === id))
    : "#" + id;
export function repairColumns(
  workers: Worker[],
  compact = false,
  { t, date }: Pick<ReturnType<typeof useI18n>, "t" | "date"> = {
    t: (message) => message,
    date: defaultDate,
  },
): ColumnDef<Repair>[] {
  return [
    {
      header: t("ID"),
      accessorKey: "RepairID",
      cell: ({ row }) => (
        <Link className="record-link" to={"/repairs/" + row.original.RepairID}>
          {repairCode(row.original.RepairID)}
        </Link>
      ),
    },
    {
      header: t("Complaint"),
      accessorKey: "ComplaintID",
      cell: ({ row }) =>
        row.original.ComplaintID === null
          ? t("Unlinked")
          : complaintCode(row.original.ComplaintID),
    },
    {
      header: t("Worker"),
      id: "worker",
      accessorFn: (r) => workerName(workers, r.WorkerID),
      cell: ({ getValue }) => <PersonCell value={String(getValue())} />,
    },
    {
      header: t("Description"),
      accessorKey: "RepairDescription",
      cell: ({ row }) => (
        <span title={row.original.RepairDescription} dir="auto">
          {preview(row.original.RepairDescription)}
        </span>
      ),
    },
    {
      header: t("Status"),
      accessorKey: "Status",
      cell: ({ row }) => <Badge value={row.original.Status ?? "Unset"} />,
    },
    {
      header: t("Created"),
      accessorKey: "CreatedAt",
      cell: ({ row }) => date(row.original.CreatedAt),
    },
    {
      header: t("Updated"),
      accessorKey: "UpdatedAt",
      cell: ({ row }) => date(row.original.UpdatedAt),
    },
    ...(!compact
      ? ([
          {
            header: t("Actions"),
            id: "actions",
            cell: ({ row }) => (
              <PageLink to={"/repairs/" + row.original.RepairID}>
                {t("View")}
              </PageLink>
            ),
          },
        ] satisfies ColumnDef<Repair>[])
      : []),
  ];
}
export function RepairsPage() {
  const { t, date } = useI18n(operationsCatalog);
  const s = useSession().data!,
    manager = can(s.role, "management"),
    rows = useList("repairs"),
    workers = useList("workers");
  return (
    <>
      <PageHeader
        title={t(manager ? "Repairs" : "My Repairs")}
        description={t(
          "Track repair records, worker assignments, and field progress.",
        )}
      >
        {manager && (
          <Button asChild>
            <Link to="/repairs/new">
              <Plus size={17} /> {t("New repair")}
            </Link>
          </Button>
        )}
      </PageHeader>
      <Ready queries={[rows, workers]}>
        {(rows, workers) => (
          <Panel>
            <DataTable
              rows={[...rows].sort((a, b) =>
                (b.CreatedAt ?? "").localeCompare(a.CreatedAt ?? ""),
              )}
              columns={repairColumns(workers, false, { t, date })}
              search={(r) =>
                [
                  repairCode(r.RepairID),
                  r.ComplaintID !== null ? complaintCode(r.ComplaintID) : "",
                  r.RepairDescription,
                  workerName(workers, r.WorkerID),
                ].join(" ")
              }
              filters={[
                selectFilter<Repair>(
                  "status",
                  t("All statuses"),
                  [
                    ...repairStatuses.map((v) => [v, t(v)] as [string, string]),
                    ["Unset", t("Unset")],
                  ],
                  (r) => r.Status ?? "Unset",
                ),
                ...(manager
                  ? [
                      selectFilter<Repair>(
                        "worker",
                        t("All workers"),
                        workers.map((w) => [String(w.WorkerID), name(w)]),
                        (r) => r.WorkerID,
                      ),
                    ]
                  : []),
                selectFilter<Repair>(
                  "linked",
                  t("Complaint link"),
                  [
                    ["linked", t("Linked")],
                    ["none", t("Unlinked")],
                  ],
                  (r) => (r.ComplaintID === null ? "none" : "linked"),
                ),
              ]}
            />
          </Panel>
        )}
      </Ready>
    </>
  );
}
export function RepairFormPage({ edit = false }: { edit?: boolean }) {
  const id = Number(useParams().id);
  return edit ? <Edit id={id} /> : <RepairFormData />;
}
function Edit({ id }: { id: number }) {
  const row = useRecord("repairs", id);
  return <Ready queries={[row]}>{(row) => <RepairFormData row={row} />}</Ready>;
}
function RepairFormData({ row }: { row?: Repair }) {
  const workers = useList("workers"),
    complaints = useList("complaints");
  const [params] = useSearchParams();
  return (
    <Ready queries={[workers, complaints]}>
      {(workers, complaints) => (
        <RepairForm
          key={row?.RepairID ?? "new"}
          row={row}
          workers={workers}
          complaints={complaints}
          initial={params.get("complaint")}
        />
      )}
    </Ready>
  );
}
function RepairForm({
  row,
  workers,
  complaints,
  initial,
}: {
  row?: Repair;
  workers: Worker[];
  complaints: Complaint[];
  initial: string | null;
}) {
  const { t } = useI18n(operationsCatalog);
  const nav = useNavigate(),
    manager = can(useSession().data!.role, "management");
  const write = useWrite(
    (input: RepairInput) => api.saveRepair(input, row?.RepairID),
    t(row ? "Repair updated" : "Repair created"),
    (r) => nav("/repairs/" + r.RepairID),
  );
  const statuses = manager
    ? [...repairStatuses]
    : [
        ...new Set([
          row?.Status,
          ...(row?.Status === "In Progress"
            ? ["Completed" as const]
            : row?.Status === "Pending" || row?.Status === null
              ? ["In Progress" as const]
              : []),
        ]),
      ].filter((s) => s != null);
  const fields: FormField[] = [
    {
      key: "RepairDescription",
      label: t("Repair description"),
      type: "textarea",
      required: true,
      max: 65535,
    },
  ];
  if (manager)
    fields.push(
      {
        key: "ComplaintID",
        label: t("Associated complaint"),
        emptyLabel: t("Unlinked"),
        options: complaints.map((c) => [
          String(c.ComplaintID),
          complaintCode(c.ComplaintID) + " · " + preview(c.ComplaintText),
        ]),
      },
      {
        key: "WorkerID",
        label: t("Assigned worker"),
        required: true,
        options: workers.map((w) => [String(w.WorkerID), name(w)]),
      },
    );
  fields.push({
    key: "Status",
    label: t("Status"),
    required: !manager && row?.Status !== null,
    emptyLabel: t("Unset"),
    options: statuses.map((s) => [s, t(s)]),
  });
  return (
    <>
      <PageHeader
        title={t(row ? "Edit repair" : "Create repair")}
        description={t(
          "Record the work and track its status independently of the complaint.",
        )}
      />
      <Panel title={t("Repair information")} className="form-panel">
        <RecordForm
          fields={fields}
          initial={formValues(
            row ?? {
              ComplaintID: complaints.some(
                (c) => String(c.ComplaintID) === initial,
              )
                ? initial
                : null,
              Status: "Pending",
            },
          )}
          busy={write.isPending}
          cancel={() => nav(row ? "/repairs/" + row.RepairID : "/repairs")}
          submit={(v) =>
            write.mutate({
              ComplaintID: manager
                ? optionalId(v.ComplaintID)
                : row!.ComplaintID,
              WorkerID: manager ? Number(v.WorkerID) : row!.WorkerID,
              RepairDescription: v.RepairDescription,
              Status: (v.Status || null) as Repair["Status"],
            })
          }
        />
      </Panel>
    </>
  );
}
export function RepairDetailPage() {
  const id = Number(useParams().id),
    row = useRecord("repairs", id),
    workers = useList("workers"),
    complaints = useList("complaints");
  return (
    <Ready queries={[row, workers, complaints]}>
      {(row, workers, complaints) => (
        <RepairDetail row={row} workers={workers} complaints={complaints} />
      )}
    </Ready>
  );
}
function RepairDetail({
  row,
  workers,
  complaints,
}: {
  row: Repair;
  workers: Worker[];
  complaints: Complaint[];
}) {
  const { t, date } = useI18n(operationsCatalog);
  const nav = useNavigate(),
    manager = can(useSession().data!.role, "management");
  const remove = useWrite(
    () => api.remove("repairs", row.RepairID),
    t("Repair deleted"),
    () => nav("/repairs"),
  );
  return (
    <>
      <PageHeader
        title={repairCode(row.RepairID)}
        description={t("Repair details and assignment")}
      >
        <PageLink to={"/repairs/" + row.RepairID + "/edit"}>
          {t("Edit repair")}
        </PageLink>
        {manager && (
          <Confirm
            trigger={
              <Button variant="danger" disabled={remove.isPending}>
                {t("Delete repair")}
              </Button>
            }
            title={t("Delete repair?")}
            description={t("The repair record will be removed.")}
            accept={t("Delete repair")}
            onAccept={() => remove.mutate()}
          />
        )}
      </PageHeader>
      <Panel title={t("Repair details")}>
        <div className="panel-body">
          <Badge value={row.Status ?? "Unset"} />
          <p className="prose-copy" dir="auto">
            {row.RepairDescription}
          </p>
          <Details
            entries={[
              [
                t("Associated complaint"),
                row.ComplaintID === null ? (
                  t("Unlinked")
                ) : complaints.some(
                    (c) => c.ComplaintID === row.ComplaintID,
                  ) ? (
                  <Link
                    className="record-link"
                    to={"/complaints/" + row.ComplaintID}
                  >
                    {complaintCode(row.ComplaintID)}
                  </Link>
                ) : (
                  complaintCode(row.ComplaintID)
                ),
              ],
              [t("Assigned worker"), workerName(workers, row.WorkerID)],
              [t("Created"), date(row.CreatedAt, true)],
              [t("Updated"), date(row.UpdatedAt, true)],
            ]}
          />
        </div>
      </Panel>
    </>
  );
}
