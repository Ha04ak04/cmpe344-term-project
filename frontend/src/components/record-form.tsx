import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { Password } from "./password";
import { Field } from "./shared";
import { Button } from "./ui/button";
import { useI18n } from "../lib/i18n";

export type Values = Record<string, string>;
export type FormField = {
  key: string;
  label: string;
  type?: "date" | "email" | "password" | "tel" | "textarea";
  max?: number;
  required?: boolean;
  options?: [string, string][];
  emptyLabel?: string;
};
export function RecordForm({
  fields,
  initial,
  children,
  busy,
  submit,
  cancel,
  label = "Save changes",
}: {
  fields: FormField[];
  initial: Values;
  children?: ReactNode;
  busy: boolean;
  submit: (v: Values) => void;
  cancel?: () => void;
  label?: string;
}) {
  const { t } = useI18n();
  const form = useForm<Values>({ defaultValues: initial });
  return (
    <form className="form panel-body" onSubmit={form.handleSubmit(submit)}>
      <div className="form-grid">
        {fields.map((f) => {
          const attrs = form.register(f.key, {
            required: f.required ? "This field is required." : false,
            maxLength: f.max,
          });
          return (
            <Field
              key={f.key}
              label={f.label}
              error={form.formState.errors[f.key]?.message}
            >
              {f.options ? (
                <select required={f.required} {...attrs}>
                  <option value="">
                    {t(
                      f.emptyLabel ??
                        (f.required ? "Select an option" : "None"),
                    )}
                  </option>
                  {f.options.map(([value, name]) => (
                    <option key={value} value={value}>
                      {value === name ? t(name) : name}
                    </option>
                  ))}
                </select>
              ) : f.type === "textarea" ? (
                <textarea
                  maxLength={f.max}
                  required={f.required}
                  rows={4}
                  {...attrs}
                />
              ) : f.type === "password" ? (
                <Password
                  input={{
                    maxLength: f.max,
                    required: f.required,
                    minLength: 8,
                    autoComplete: "new-password",
                    ...attrs,
                  }}
                />
              ) : (
                <input
                  type={f.type ?? "text"}
                  maxLength={f.max}
                  required={f.required}
                  {...attrs}
                />
              )}
            </Field>
          );
        })}
      </div>
      {children}
      <div className="actions form-actions">
        {cancel && (
          <Button variant="outline" type="button" onClick={cancel}>
            {t("Cancel")}
          </Button>
        )}
        <Button disabled={busy}>{t(busy ? "Saving…" : label)}</Button>
      </div>
    </form>
  );
}
export const formValues = (data: object): Values =>
  Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, v == null ? "" : String(v)]),
  );
export const optionalId = (value: string | undefined) =>
  value ? Number(value) : null;
