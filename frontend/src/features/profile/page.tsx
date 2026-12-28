import { useQueryClient } from "@tanstack/react-query";
import { sessionKey, useSession, useWrite } from "../../hooks/data";
import { api } from "../../services/api";
import { initials } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { managementCatalog } from "../../lib/i18n-management";
import { roleNames, type ProfileInput } from "../../types/model";
import { Details, PageHeader, Panel } from "../../components/shared";
import { RecordForm, formValues } from "../../components/record-form";
import {
  identity,
  identityFields,
  profileFields,
  profileInput,
} from "../management/fields";

export function ProfilePage() {
  const { t, date } = useI18n(managementCatalog);
  const session = useSession().data!,
    client = useQueryClient();
  const write = useWrite(
    (v: ProfileInput) => api.profile(v),
    t("Profile saved"),
    (s) => client.setQueryData(sessionKey, s),
  );
  const fields = [...identityFields, ...profileFields[session.role]];
  return (
    <>
      <PageHeader
        title={t("My Profile")}
        description={t(
          "Review and update your account and profile information.",
        )}
      />
      <div className="detail-grid">
        <Panel title={t("Profile information")}>
          <RecordForm
            key={session.user.UpdatedAt}
            fields={fields}
            initial={formValues({ ...session.user, ...session.profile })}
            busy={write.isPending}
            submit={(v) =>
              write.mutate({ ...identity(v), ...profileInput(session.role, v) })
            }
          />
        </Panel>
        <Panel title={t("Account details")}>
          <div className="panel-body">
            <span className="avatar avatar-large">
              {initials(session.full_name)}
            </span>
            <Details
              entries={[
                [t("Name"), session.full_name],
                [t("User type"), t(roleNames[session.role])],
                [t("User ID"), session.user.UserID],
                [t("Member since"), date(session.user.CreatedAt)],
              ]}
            />
          </div>
        </Panel>
      </div>
    </>
  );
}
