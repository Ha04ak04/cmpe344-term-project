import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  Gauge,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Tag,
  UserRound,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { api, mockMode } from "../services/api";
import { resetDemo } from "../services/mock/service";
import { ServiceError } from "../services/api/contract";
import { sessionKey, useSession } from "../hooks/data";
import { errorMessage, initials } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { shellCatalog } from "../lib/i18n-shell";
import { roleNames, type RoleName, type Session } from "../types/model";
import { Button } from "../components/ui/button";
import { Confirm } from "../components/ui/confirm";
import { Loading, Problem } from "../components/shared";
import { Brand } from "./auth";
import { ThemeToggle } from "../components/theme-toggle";
import { ChatLanguageSelect } from "../components/chat-language-select";

type Item = { to: string; label: string; icon: LucideIcon };
const home = { to: "/", label: "Dashboard", icon: LayoutDashboard };
const reports = { to: "/complaints", label: "Complaints", icon: ClipboardList };
const orders = { to: "/repairs", label: "Repairs", icon: Wrench };
const profile = { to: "/profile", label: "Profile", icon: UserRound };
const groups: Record<RoleName, [string, Item[]][]> = {
  EMPLOYEE: [
    ["Overview", [home]],
    ["Operations", [reports, orders]],
    [
      "People",
      [
        { to: "/citizens", label: "Citizens", icon: Users },
        { to: "/workers", label: "Workers", icon: Wrench },
        { to: "/employees", label: "Employees", icon: Users },
        { to: "/users", label: "User Accounts", icon: UserRound },
      ],
    ],
    ["Configuration", [{ to: "/categories", label: "Categories", icon: Tag }]],
    ["Reporting", [{ to: "/analytics", label: "Analytics", icon: BarChart3 }]],
    ["Account", [profile]],
  ],
  WORKER: [
    [
      "Workspace",
      [
        home,
        { ...reports, label: "Assigned Complaints" },
        { ...orders, label: "My Repairs" },
        { to: "/performance", label: "Performance", icon: Gauge },
      ],
    ],
    ["Account", [profile]],
  ],
  CITIZEN: [
    [
      "Workspace",
      [
        home,
        { to: "/complaints/new", label: "Submit Complaint", icon: Plus },
        { ...reports, label: "My Complaints" },
      ],
    ],
    ["Account", [profile]],
  ],
};
export function Gate({ roles }: { roles?: RoleName[] }) {
  const { t } = useI18n(shellCatalog);
  const session = useSession();
  const location = useLocation();
  if (session.isPending) return <Loading />;
  if (session.isError)
    return (
      <Problem error={session.error} retry={() => void session.refetch()} />
    );
  if (!session.data)
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname + location.search }}
        replace
      />
    );
  if (roles && !roles.includes(session.data.role))
    return (
      <Problem
        error={
          new ServiceError(
            403,
            t("Your role does not have access to this page."),
          )
        }
      />
    );
  return roles ? <Outlet /> : <Layout user={session.data} />;
}
function Layout({ user }: { user: Session }) {
  const { t } = useI18n(shellCatalog);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: exit,
    onError: (error) => toast.error(t(errorMessage(error))),
  });
  function exit() {
    void client.cancelQueries();
    client.removeQueries({ predicate: (q) => q.queryKey[0] !== "session" });
    client.setQueryData(sessionKey, null);
    navigate("/login", { replace: true });
  }
  const segments = location.pathname.split("/").filter(Boolean);
  const section = groups[user.role]
    .flatMap(([, items]) => items)
    .find((i) => i.to === "/" + segments[0]);
  const context = {
    EMPLOYEE: "Municipal operations",
    WORKER: "Field operations",
    CITIZEN: "Resident services",
  }[user.role];
  const title = section?.label ?? (segments.length ? "Workspace" : "Dashboard");
  const sub =
    segments.length > 1
      ? segments.at(-1) === "new"
        ? segments[0] === "complaints"
          ? "Submit complaint"
          : "Create repair"
        : segments.at(-1) === "edit"
          ? "Edit record"
          : "Details"
      : null;
  const role = t(roleNames[user.role]);
  const sidebarToggle = t(collapsed ? "Expand sidebar" : "Collapse sidebar");
  return (
    <div
      className={"shell" + (collapsed ? " collapsed" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") setDrawer(false);
      }}
    >
      <a className="skip" href="#main">
        {t("Skip to content")}
      </a>
      {drawer && (
        <button
          className="drawer-cover"
          aria-label={t("Close navigation")}
          onClick={() => setDrawer(false)}
        />
      )}
      <aside
        className={"sidebar" + (drawer ? " drawer-open" : "")}
        aria-label={t("Workspace navigation")}
        id="workspace-navigation"
      >
        <Link
          to="/"
          aria-label={t("SmartCity dashboard")}
          className="brand-link"
          onClick={() => setDrawer(false)}
        >
          <Brand />
        </Link>
        <button
          className="icon-plain drawer-close"
          onClick={() => setDrawer(false)}
          aria-label={t("Close menu")}
        >
          <X size={20} />
        </button>
        <nav>
          {groups[user.role].map(([group, items]) => (
            <section key={group}>
              <span className="nav-heading">{t(group)}</span>
              {items.map((i) => (
                <NavLink
                  key={i.to}
                  to={i.to}
                  end={
                    i.to === "/" ||
                    (i.to === "/complaints" &&
                      location.pathname === "/complaints/new")
                  }
                  title={t(i.label)}
                  onClick={() => setDrawer(false)}
                >
                  <i.icon size={18} />
                  <span>{t(i.label)}</span>
                </NavLink>
              ))}
              {group === "Account" && (
                <button
                  className="nav-logout"
                  type="button"
                  title={t("Log out")}
                  disabled={logout.isPending}
                  onClick={() => logout.mutate()}
                >
                  <LogOut size={18} />
                  <span>{t("Log out")}</span>
                </button>
              )}
            </section>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="avatar">{initials(user.full_name)}</span>
          <div>
            <strong>{user.full_name}</strong>
            <small>{role}</small>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="top-start">
            <Button
              variant="ghost"
              size="icon"
              className="desktop-toggle"
              aria-label={sidebarToggle}
              title={sidebarToggle}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? (
                <PanelLeftOpen size={19} />
              ) : (
                <PanelLeftClose size={19} />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="mobile-toggle"
              aria-label={t("Open menu")}
              aria-controls="workspace-navigation"
              aria-expanded={drawer}
              onClick={() => setDrawer(!drawer)}
            >
              <Menu size={21} />
            </Button>
            <nav aria-label={t("Breadcrumb")} className="crumb">
              <Link to="/">{t(context)}</Link>
              <ChevronRight size={14} />
              {sub && section ? (
                <>
                  <Link to={section.to}>{t(title)}</Link>
                  <ChevronRight size={14} />
                  <strong>{t(sub)}</strong>
                </>
              ) : (
                <strong>{t(title)}</strong>
              )}
            </nav>
          </div>
          <div className="top-end">
            <ThemeToggle />
            {mockMode && (
              <span className="demo-tag">
                <FlaskConical size={14} /> {t("Demo mode")}
              </span>
            )}
            <div className="top-chat-language">
              <Globe size={15} aria-hidden="true" />
              <ChatLanguageSelect
                className="top-chat-language__select"
                label={t("Language")}
                autoLabel={t("Auto")}
              />
            </div>
            <details className="account-menu">
              <summary title={t("Account menu")}>
                <span className="avatar">{initials(user.full_name)}</span>
                <span className="account-name">
                  {user.full_name}
                  <small>{role}</small>
                </span>
                <ChevronDown size={14} />
              </summary>
              <div className="account-popup">
                <Button asChild variant="ghost">
                  <Link to="/profile">{t("Profile")}</Link>
                </Button>
                {mockMode && (
                  <Confirm
                    trigger={
                      <Button variant="ghost">{t("Reset demo data")}</Button>
                    }
                    title={t("Reset demo data?")}
                    description={t(
                      "This clears the changes made in this browser and signs you out.",
                    )}
                    accept={t("Reset data")}
                    onAccept={() => {
                      resetDemo();
                      exit();
                      toast.success(t("Demo data reset"));
                    }}
                  />
                )}
                <Button
                  variant="ghost"
                  disabled={logout.isPending}
                  onClick={() => logout.mutate()}
                >
                  {t("Log out")}
                </Button>
              </div>
            </details>
          </div>
        </header>
        <main id="main" className="content">
          <Outlet context={user} />
        </main>
        <footer className="app-footer">
          {t("SmartCity Municipal Services")}{" "}
          <span>
            <bdi>CMPE344</bdi> · {t("Cyprus International University")}
          </span>
        </footer>
      </div>
    </div>
  );
}
