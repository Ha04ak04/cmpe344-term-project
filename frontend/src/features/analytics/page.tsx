import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../services/api";
import { Bars, StatusChart } from "../../components/charts";
import { Empty, Field, PageHeader, Panel } from "../../components/shared";
import { Ready } from "../../components/ready";
import { useI18n } from "../../lib/i18n";
import { operationsCatalog } from "../../lib/i18n-operations";
import type { Count, PersonCount, StatusCount } from "../../types/model";

const definitions = [
  {
    id: "category",
    title: "Complaints per category",
    description:
      "Distinct complaints linked to each category. A complaint may appear in multiple categories.",
    chart: true,
    load: api.complaintsPerCategory,
  },
  {
    id: "status",
    title: "Complaint status distribution",
    description: "Count and share of all complaints by status.",
    load: api.complaintsByStatus,
  },
  {
    id: "completed",
    title: "Completed repairs per worker",
    description: "Completed repairs credited to the worker on each repair.",
    load: api.completedRepairsPerWorker,
  },
  {
    id: "above-average",
    title: "Workers above average complaint load",
    description:
      "Workers above the mean assigned complaint count. The mean includes workers with zero assignments.",
    load: api.workersAboveAverage,
  },
  {
    id: "employees",
    title: "Complaints per managing employee",
    description: "Complaints grouped by the managing employee on each record.",
    load: api.complaintsPerEmployee,
  },
  {
    id: "citizens",
    title: "Complaints per citizen",
    description: "Submission counts for citizen profiles.",
    load: api.complaintsPerCitizen,
  },
] satisfies {
  id: string;
  title: string;
  description: string;
  chart?: boolean;
  load: (signal: AbortSignal) => Promise<Count[]>;
}[];
function Result({
  rows,
  chart = false,
}: {
  rows: (Count | StatusCount | PersonCount)[];
  chart?: boolean;
}) {
  const { t, number, language } = useI18n(operationsCatalog);
  if (!rows.length)
    return <Empty description={t("No records meet this query’s criteria.")} />;
  if (chart) return <Bars data={rows} name={t("Complaints")} />;
  const hasPercent = "percentage" in rows[0],
    hasId = "id" in rows[0];
  const percent = new Intl.NumberFormat(language, {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return (
    <div className="table-scroll analytics-scroll">
      <table>
        <thead>
          <tr>
            {hasId && <th scope="col">{t("ID")}</th>}
            <th scope="col">{t("Name")}</th>
            <th scope="col">{t("Count")}</th>
            {hasPercent && <th scope="col">{t("Share")}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const label = "percentage" in row ? t(row.name) : row.name;
            return (
              <tr key={row.name + index}>
                {"id" in row && <td className="record-code">{row.id}</td>}
                <td>{label}</td>
                <td className="metric-number">{number(row.value)}</td>
                {"percentage" in row && (
                  <td>
                    <span className="analytics-share">
                      <progress
                        aria-label={t("{label} share", { label })}
                        max={100}
                        value={row.percentage}
                      />
                      <span className="metric-number">
                        {percent.format(row.percentage / 100)}
                      </span>
                    </span>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
function AnalyticsSection({
  definition,
}: {
  definition: (typeof definitions)[number];
}) {
  const { t } = useI18n(operationsCatalog);
  const result = useQuery({
    queryKey: ["analytics", definition.id],
    queryFn: ({ signal }) => definition.load(signal),
  });
  return (
    <Panel title={t(definition.title)} description={t(definition.description)}>
      <Ready queries={[result]}>
        {(rows) => (
          <>
            {definition.id === "status" && <StatusChart data={rows} />}
            <Result rows={rows} chart={definition.chart} />
          </>
        )}
      </Ready>
    </Panel>
  );
}
function OpenRepairs() {
  const { t } = useI18n(operationsCatalog);
  const [threshold, setThreshold] = useState(1);
  const query = useQuery({
    queryKey: ["analytics", "open", threshold],
    queryFn: ({ signal }) => api.workersWithOpenRepairs(threshold, signal),
  });
  return (
    <Panel
      className="analytics-wide"
      title={t("Workers above open repair threshold")}
      description={t(
        "Only repairs marked Pending or In Progress count toward the threshold.",
      )}
    >
      <div className="panel-body">
        <Field label={t("More than this many open repairs")}>
          <input
            type="number"
            min="0"
            step="1"
            value={threshold}
            onChange={(e) =>
              setThreshold(Math.max(0, Math.floor(Number(e.target.value))))
            }
          />
        </Field>
      </div>
      <Ready queries={[query]}>{(rows) => <Result rows={rows} />}</Ready>
    </Panel>
  );
}
export function AnalyticsPage() {
  const { t } = useI18n(operationsCatalog);
  return (
    <>
      <PageHeader
        title={t("Management Analytics")}
        description={t(
          "Review seven measures of complaint volume, repair progress, and municipal workload.",
        )}
      />
      <div className="two-grid analytics-grid">
        {definitions.map((d) => (
          <AnalyticsSection key={d.id} definition={d} />
        ))}
        <OpenRepairs />
      </div>
    </>
  );
}
