import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "./ui/button";
import { useI18n } from "../lib/i18n";

export function ThemeToggle() {
  const [light, setLight] = useState(
    () => document.documentElement.dataset.theme === "light",
  );
  const { t } = useI18n();
  const label = t(light ? "Switch to dark theme" : "Switch to light theme");
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => {
        const theme = light ? "dark" : "light";
        document.documentElement.dataset.theme = theme;
        try {
          localStorage.setItem("smartcity-theme", theme);
        } catch {
          /* The current theme still applies. */
        }
        setLight(!light);
      }}
    >
      {light ? <Moon size={18} /> : <Sun size={18} />}
    </Button>
  );
}
