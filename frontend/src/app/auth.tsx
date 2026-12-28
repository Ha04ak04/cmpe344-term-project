import { FlaskConical, Globe } from "lucide-react";
import { ChatLanguageSelect } from "../components/chat-language-select";
import { Password } from "../components/password";
import { ThemeToggle } from "../components/theme-toggle";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api, mockMode } from "../services/api";
import { demoAccounts } from "../services/mock/seed";
import { sessionKey, useSession } from "../hooks/data";
import { Field, Loading, Problem } from "../components/shared";
import { Button } from "../components/ui/button";
import { errorMessage } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { shellCatalog } from "../lib/i18n-shell";
import { RecordForm } from "../components/record-form";
import {
  citizenInput,
  identity,
  identityFields,
  passwordField,
  profileFields,
} from "../features/management/fields";
import type { Login } from "../types/model";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
  remember: z.boolean(),
});
export function Brand() {
  const { t } = useI18n(shellCatalog);
  return (
    <div className="brand">
      <img src="/smartcity.svg" alt="" width="42" height="42" />
      <div>
        SmartCity<small>{t("Urban Operations Platform")}</small>
      </div>
    </div>
  );
}
export function Auth({ register = false }: { register?: boolean }) {
  const { t } = useI18n(shellCatalog);
  const session = useSession();
  if (session.isPending) return <Loading />;
  if (session.isError)
    return (
      <Problem error={session.error} retry={() => void session.refetch()} />
    );
  if (session.data) return <Navigate to="/" replace />;
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Brand />
        <div className="auth-message">
          <h2>{t("Building better cities, together.")}</h2>
          <p>
            {t(
              "SmartCity connects residents, municipal teams, and field workers to improve everyday city services.",
            )}
          </p>
        </div>
        <img className="auth-city" src="/city-grid.svg" alt="" />
      </aside>
      <main className="auth-main">
        <div className="auth-theme flex items-center gap-2">
          <ThemeToggle />
          <div className="top-chat-language">
            <Globe size={15} aria-hidden="true" />
            <ChatLanguageSelect
              className="top-chat-language__select"
              label={t("Language")}
              autoLabel={t("Auto")}
            />
          </div>
        </div>
        <div className="auth-form">
          <div className="auth-mobile-brand">
            <Brand />
          </div>
          {register ? <RegisterForm /> : <LoginForm />}
        </div>
      </main>
    </div>
  );
}
function useAuthWrite<T>(
  operation: (value: T) => ReturnType<typeof api.login>,
) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  return useMutation({
    mutationFn: operation,
    onSuccess: (user) => {
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== "session" });
      client.setQueryData(sessionKey, user);
      const next = (location.state as { from?: string } | null)?.from;
      navigate(next?.startsWith("/") && !next.startsWith("//") ? next : "/", {
        replace: true,
      });
    },
  });
}
function LoginForm() {
  const { t } = useI18n(shellCatalog);
  const form = useForm<Login>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: false },
  });
  const login = useAuthWrite(api.login);
  const { errors } = form.formState;
  return (
    <>
      <h1>{t("Welcome back")}</h1>
      <p>{t("Sign in to your SmartCity account.")}</p>
      <form
        className="form"
        onSubmit={form.handleSubmit((values) => login.mutate(values))}
        noValidate
      >
        <Field
          label={t("Email address")}
          error={errors.email?.message && t(errors.email.message)}
        >
          <input
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            {...form.register("email")}
          />
        </Field>
        <Field
          label={t("Password")}
          error={errors.password?.message && t(errors.password.message)}
        >
          <Password
            input={{
              ...form.register("password"),
              autoComplete: "current-password",
            }}
          />
        </Field>
        <label className="check">
          <input type="checkbox" {...form.register("remember")} />{" "}
          {t("Remember me")}
        </label>
        {login.isError && (
          <p className="inline-error" role="alert">
            {t(errorMessage(login.error))}
          </p>
        )}
        <Button disabled={login.isPending}>
          {t(login.isPending ? "Signing in…" : "Sign in")}
        </Button>
      </form>
      <p className="auth-link">
        {t("New to SmartCity?")}{" "}
        <Link to="/register">{t("Create a citizen account")}</Link>
      </p>
      {mockMode && (
        <section className="demo-options">
          <strong>
            <FlaskConical size={15} /> {t("Development demo accounts")}
          </strong>
          <p>{t("Fill the form with a sample account.")}</p>
          <div className="actions">
            {demoAccounts.map((account) => (
              <Button
                key={account.email}
                size="small"
                variant="outline"
                type="button"
                onClick={() => {
                  login.reset();
                  form.reset({
                    email: account.email,
                    password: account.password,
                    remember: false,
                  });
                }}
              >
                {t(account.role)}
              </Button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
function RegisterForm() {
  const { t } = useI18n(shellCatalog);
  const signup = useAuthWrite(api.register);
  return (
    <>
      <h1>{t("Create an account")}</h1>
      <p>{t("Register to submit and track municipal complaints.")}</p>
      <RecordForm
        fields={[...identityFields, ...profileFields.CITIZEN, passwordField]}
        initial={{}}
        busy={signup.isPending}
        submit={(v) =>
          signup.mutate({
            ...identity(v),
            ...citizenInput(v),
            password: v.password,
          })
        }
        label={t("Create account")}
      />
      {signup.isError && (
        <p className="inline-error" role="alert">
          {t(errorMessage(signup.error))}
        </p>
      )}
      <p className="auth-link">
        {t("Already registered?")} <Link to="/login">{t("Sign in")}</Link>
      </p>
    </>
  );
}
