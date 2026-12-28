import type { ReactNode } from "react";
import {
  AlertCircle,
  Construction,
  Droplets,
  Inbox,
  Lamp,
  Tag,
  Trash2,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "./ui/button";
import { errorMessage, initials } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { ServiceError } from "../services/api/contract";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </header>
  );
}
export function Panel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"panel " + className}>
      {(title || action) && (
        <header className="panel-heading">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
export function Badge({ value }: { value: string }) {
  const { t } = useI18n();
  return (
    <span className={"badge badge-" + value.toLowerCase().replaceAll(" ", "_")}>
      <i />
      {t(value)}
    </span>
  );
}
export function Empty({
  title = "No results",
  description = "Try changing your filters.",
}: {
  title?: string;
  description?: string;
}) {
  const { t } = useI18n();
  return (
    <div className="empty">
      <Inbox aria-hidden size={24} />
      <strong>{t(title)}</strong>
      <p>{t(description)}</p>
    </div>
  );
}
export function Loading() {
  const { t } = useI18n();
  return (
    <div className="loading" role="status" aria-label={t("Loading data")}>
      {[0, 1, 2].map((n) => (
        <div key={n} />
      ))}
    </div>
  );
}
export function Problem({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  const { t } = useI18n();
  const status = error instanceof ServiceError ? error.status : 0;
  return (
    <div className="empty problem" role="alert">
      <AlertCircle size={26} />
      <strong>
        {t(
          status === 403
            ? "403 · Access denied"
            : status === 404
              ? "404 · Page not found"
              : "Could not load this page",
        )}
      </strong>
      <p>{t(errorMessage(error))}</p>
      {retry ? (
        <Button variant="outline" onClick={retry}>
          {t("Try again")}
        </Button>
      ) : (
        <Button asChild variant="outline">
          <Link to="/">{t("Go to dashboard")}</Link>
        </Button>
      )}
    </div>
  );
}
export function Stat({
  name,
  value,
  icon: Icon,
  tone = "blue",
  note,
}: {
  name: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: string;
  note?: string;
}) {
  return (
    <section className="stat">
      <div className="stat-top">
        <span className={"stat-icon " + tone}>
          <Icon size={18} />
        </span>
        <span>{name}</span>
      </div>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </section>
  );
}
export function Details({ entries }: { entries: [string, ReactNode][] }) {
  return (
    <dl className="details">
      {entries.map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Field({
  label: title,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <label className="field">
      {t(title)}
      {children}
      {error && (
        <span className="field-error" role="alert">
          {t(error)}
        </span>
      )}
    </label>
  );
}
export function PageLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Button asChild size="small" variant="outline">
      <Link to={to}>{children}</Link>
    </Button>
  );
}

export function PersonCell({ value }: { value: string }) {
  const { t } = useI18n();
  if (value === "Unassigned" || value.startsWith("#"))
    return <span className="table-sub">{t(value)}</span>;
  return (
    <span className="person-cell">
      <span className="avatar" aria-hidden>
        {initials(value)}
      </span>
      {value}
    </span>
  );
}

export function CategoryChip({ name }: { name: string }) {
  const Icon = /light/i.test(name)
    ? Lamp
    : /electric|power/i.test(name)
      ? Zap
      : /water|drain/i.test(name)
        ? Droplets
        : /waste|garbage|sanitation/i.test(name)
          ? Trash2
          : /road|infrastructure/i.test(name)
            ? Construction
            : Tag;
  return (
    <span className="category-chip">
      <Icon size={13} aria-hidden />
      {name}
    </span>
  );
}
