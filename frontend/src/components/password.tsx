import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useI18n } from "../lib/i18n";

export function Password({
  input,
  placeholder = "Enter your password",
}: {
  input: React.InputHTMLAttributes<HTMLInputElement>;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  const { t } = useI18n();
  const label = t(visible ? "Hide password" : "Show password");
  return (
    <span className="password">
      <input
        {...input}
        type={visible ? "text" : "password"}
        placeholder={t(placeholder)}
      />
      <button
        type="button"
        className="icon-plain"
        title={label}
        aria-label={label}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </span>
  );
}
