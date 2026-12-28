import { Route, Routes } from "react-router-dom";
import { Auth } from "./auth";
import { Gate } from "./layout";
import { Dashboard, PersonalDashboard } from "../features/dashboard/pages";
import { AnalyticsPage } from "../features/analytics/page";
import {
  ComplaintDetailPage,
  ComplaintFormPage,
  ComplaintsPage,
} from "../features/complaints/pages";
import {
  RepairDetailPage,
  RepairFormPage,
  RepairsPage,
} from "../features/repairs/pages";
import { ManagementPage } from "../features/management/pages";
import { ProfilePage } from "../features/profile/page";
import { Problem } from "../components/shared";
import { ServiceError } from "../services/api/contract";
import { permissions } from "../types/model";
import { useI18n } from "../lib/i18n";
import { shellCatalog } from "../lib/i18n-shell";
export function AppRoutes() {
  const { t } = useI18n(shellCatalog);
  return (
    <Routes>
      <Route path="/login" element={<Auth />} />
      <Route path="/register" element={<Auth register />} />
      <Route element={<Gate />}>
        <Route index element={<Dashboard />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="complaints" element={<ComplaintsPage />} />
        <Route path="complaints/:id" element={<ComplaintDetailPage />} />
        <Route element={<Gate roles={permissions.complaintCreate} />}>
          <Route path="complaints/new" element={<ComplaintFormPage />} />
          <Route
            path="complaints/:id/edit"
            element={<ComplaintFormPage edit />}
          />
        </Route>
        <Route element={<Gate roles={permissions.repairWrite} />}>
          <Route path="repairs" element={<RepairsPage />} />
          <Route path="repairs/:id" element={<RepairDetailPage />} />
          <Route path="repairs/:id/edit" element={<RepairFormPage edit />} />
        </Route>
        <Route element={<Gate roles={permissions.management} />}>
          <Route path="repairs/new" element={<RepairFormPage />} />
          {(
            ["citizens", "workers", "employees", "users", "categories"] as const
          ).map((key) => (
            <Route
              key={key}
              path={key}
              element={<ManagementPage key={key} resource={key} />}
            />
          ))}
          <Route path="analytics" element={<AnalyticsPage />} />
        </Route>
        <Route element={<Gate roles={["WORKER"]} />}>
          <Route
            path="performance"
            element={<PersonalDashboard performance />}
          />
        </Route>
        <Route
          path="403"
          element={
            <Problem
              error={
                new ServiceError(403, t("You do not have access to this page."))
              }
            />
          }
        />
        <Route
          path="*"
          element={
            <Problem
              error={
                new ServiceError(
                  404,
                  t("The address does not match a SmartCity page."),
                )
              }
            />
          }
        />
      </Route>
    </Routes>
  );
}
