import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Hourglass,
  Plus,
  Users,
  Wrench,
} from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import { useList, useSession } from "../../hooks/data";
import { PageLink, Panel, Stat } from "../../components/shared";
import { Ready } from "../../components/ready";
import { Button } from "../../components/ui/button";
import { DataTable } from "../../components/table";
import { Bars, StatusChart, Trend } from "../../components/charts";
import { complaintColumns } from "../complaints/pages";
import { repairColumns } from "../repairs/pages";
import { can } from "../../types/model";
import { useI18n } from "../../lib/i18n";
import { operationsCatalog } from "../../lib/i18n-operations";
import { shellCatalog } from "../../lib/i18n-shell";

const latest = <T extends { CreatedAt: string | null }>(rows: T[]) =>
  [...rows]
    .sort((a, b) => (b.CreatedAt ?? "").localeCompare(a.CreatedAt ?? ""))
    .slice(0, 5);
export function Dashboard() {
  return can(useSession().data!.role, "management") ? (
    <ManagementDashboard />
  ) : (
    <PersonalDashboard />
  );
}
function WorkspaceHero({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  const { locale } = useI18n();
  const today = new Date();
  return (
    <section className="workspace-hero">
      <div className="hero-copy">
        <time dateTime={today.toISOString()}>
          <CalendarDays size={15} />
          {new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(today)}
        </time>
        <h1>{title}</h1>
        <p>{description}</p>
        <div className="actions">{children}</div>
      </div>
      <img src="/city-grid.svg" alt="" />
    </section>
  );
}
function ManagementDashboard() {
  const { t, number } = useI18n(shellCatalog);
  const columnFormat = useI18n(operationsCatalog);
  const metrics = useQuery({
    queryKey: ["overview"],
    queryFn: ({ signal }) => api.overview(signal),
  });
  const complaints = useList("complaints"),
    repairs = useList("repairs"),
    categories = useList("categories"),
    links = useList("complaint-categories"),
    citizens = useList("citizens"),
    workers = useList("workers"),
    employees = useList("employees");
  return (
    <>
      <WorkspaceHero
        title={t("City Operations Overview")}
        description={t(
          "Monitor complaints, maintenance, and municipal workloads in one workspace.",
        )}
      >
        <Button asChild variant="outline">
          <Link to="/analytics">
            <BarChart3 size={17} /> {t("View analytics")}
          </Link>
        </Button>
        <Button asChild>
          <Link to="/complaints/new">
            <Plus size={17} /> {t("New complaint")}
          </Link>
        </Button>
      </WorkspaceHero>
      <Ready
        queries={[
          metrics,
          complaints,
          repairs,
          categories,
          links,
          citizens,
          workers,
          employees,
        ]}
      >
        {(
          m,
          complaints,
          repairs,
          categories,
          links,
          citizens,
          workers,
          employees,
        ) => (
          <>
            <div className="stat-grid">
              <Stat
                name={t("Total complaints")}
                value={number(m.complaints)}
                icon={ClipboardList}
                note={t("Across all statuses")}
              />
              <Stat
                name={t("Pending complaints")}
                value={number(m.pending)}
                icon={Hourglass}
                note={t("Awaiting action")}
                tone="amber"
              />
              <Stat
                name={t("In progress")}
                value={number(m.inProgress)}
                icon={Activity}
                note={t("Currently being addressed")}
              />
              <Stat
                name={t("Resolved complaints")}
                value={number(m.resolved)}
                icon={CheckCircle2}
                note={t("Marked resolved")}
                tone="green"
              />
              <Stat
                name={t("Active repairs")}
                value={number(
                  repairs.filter(
                    (r) => r.Status === "Pending" || r.Status === "In Progress",
                  ).length,
                )}
                icon={Wrench}
                note={t("Pending or in progress")}
              />
              <Stat
                name={t("Completed repairs")}
                value={number(m.completed)}
                icon={CheckCircle2}
                note={t("Marked completed")}
                tone="green"
              />
              <Stat
                name={t("Registered citizens")}
                value={number(m.citizens)}
                icon={Users}
                note={t("Citizen profiles")}
              />
              <Stat
                name={t("Municipal workers")}
                value={number(m.workers)}
                icon={Users}
                note={t("Worker profiles")}
                tone="violet"
              />
            </div>
            <div className="dashboard-grid">
              <Panel
                title={t("Complaint activity")}
                description={t("Complaints submitted by month")}
              >
                <Trend data={m.trend} />
              </Panel>
              <Panel
                title={t("Complaint status")}
                description={t("Distribution across all complaints")}
              >
                <StatusChart data={m.complaintStatuses} />
              </Panel>
            </div>
            <Panel
              title={t("Recent complaints")}
              action={
                <PageLink to="/complaints">{t("View complaints")}</PageLink>
              }
            >
              <DataTable
                compact
                rows={latest(complaints)}
                columns={complaintColumns(
                  {
                    categories,
                    "complaint-categories": links,
                    citizens,
                    workers,
                    employees,
                  },
                  true,
                  true,
                  columnFormat,
                )}
              />
            </Panel>
            <Panel
              title={t("Recent repairs")}
              action={<PageLink to="/repairs">{t("View repairs")}</PageLink>}
            >
              <DataTable
                compact
                rows={latest(repairs)}
                columns={repairColumns(workers, true, columnFormat)}
              />
            </Panel>
            <div className="two-grid operations-grid">
              <Panel title={t("Complaints by category")}>
                <Bars data={m.categories} name={t("Complaints")} />
              </Panel>
              <Panel title={t("Repairs by status")}>
                <StatusChart data={m.repairStatuses} />
              </Panel>
              <Panel title={t("Worker workload")}>
                <Bars data={m.workload} name={t("Assigned complaints")} />
              </Panel>
              <Panel title={t("Complaints by managing employee")}>
                <Bars data={m.managed} name={t("Complaints")} />
              </Panel>
            </div>
          </>
        )}
      </Ready>
    </>
  );
}
export function PersonalDashboard({
  performance = false,
}: {
  performance?: boolean;
}) {
  const { t, number } = useI18n(shellCatalog);
  const columnFormat = useI18n(operationsCatalog);
  const session = useSession().data!,
    worker = session.role === "WORKER";
  const complaints = useList("complaints"),
    repairs = useList("repairs"),
    categories = useList("categories"),
    links = useList("complaint-categories"),
    citizens = useList("citizens"),
    workers = useList("workers"),
    employees = useList("employees");
  return (
    <>
      <WorkspaceHero
        title={
          performance
            ? t("My Performance")
            : worker
              ? t("My Operations")
              : t("Welcome, {name}", { name: session.profile.FirstName })
        }
        description={t(
          worker
            ? "Review your assigned complaints and repair progress."
            : "Track your complaints and related repairs.",
        )}
      >
        {worker ? (
          <PageLink to="/repairs">{t("My repairs")}</PageLink>
        ) : (
          <Button asChild>
            <Link to="/complaints/new">
              <Plus size={17} /> {t("Submit complaint")}
            </Link>
          </Button>
        )}
      </WorkspaceHero>
      <Ready
        queries={[
          complaints,
          repairs,
          categories,
          links,
          citizens,
          workers,
          employees,
        ]}
      >
        {(
          complaints,
          repairs,
          categories,
          links,
          citizens,
          workers,
          employees,
        ) => {
          const completed = repairs.filter((r) => r.Status === "Completed");
          const rows = worker ? repairs : complaints;
          return (
            <>
              <div className="stat-grid">
                <Stat
                  name={t(worker ? "Assigned complaints" : "My complaints")}
                  value={number(complaints.length)}
                  icon={ClipboardList}
                />
                <Stat
                  name={t(worker ? "Pending repairs" : "Pending complaints")}
                  value={number(
                    rows.filter((r) => r.Status === "Pending").length,
                  )}
                  icon={Hourglass}
                  tone="amber"
                />
                <Stat
                  name={t("In progress")}
                  value={number(
                    rows.filter((r) => r.Status === "In Progress").length,
                  )}
                  icon={Activity}
                  tone="violet"
                />
                <Stat
                  name={t(worker ? "Completed repairs" : "Resolved complaints")}
                  value={number(
                    worker
                      ? completed.length
                      : complaints.filter((c) => c.Status === "Resolved")
                          .length,
                  )}
                  icon={CheckCircle2}
                  tone="green"
                />
              </div>
              {!performance && (
                <Panel
                  title={t("Recent complaints")}
                  action={
                    <PageLink to="/complaints">{t("View complaints")}</PageLink>
                  }
                >
                  <DataTable
                    compact
                    rows={latest(complaints)}
                    columns={complaintColumns(
                      {
                        categories,
                        "complaint-categories": links,
                        citizens,
                        workers,
                        employees,
                      },
                      false,
                      true,
                      columnFormat,
                    )}
                  />
                </Panel>
              )}
              {worker && (
                <Panel
                  title={t(
                    performance ? "Completed repairs" : "Recent repairs",
                  )}
                >
                  <DataTable
                    compact
                    rows={latest(performance ? completed : repairs)}
                    columns={repairColumns(workers, true, columnFormat)}
                  />
                </Panel>
              )}
            </>
          );
        }}
      </Ready>
    </>
  );
}
