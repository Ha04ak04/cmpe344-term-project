import { Component, StrictMode, useLayoutEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import "@fontsource-variable/inter";
import "./styles/app.css";
import { AppRoutes } from "./app/router";
import { ChatWidget } from "./components/chat-widget";
import { useI18n } from "./lib/i18n";
import { onSessionExpired } from "./services/api";

const query = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 15_000, refetchOnWindowFocus: false },
  },
});
onSessionExpired(() => {
  void query.cancelQueries();
  query.removeQueries({ predicate: (q) => q.queryKey[0] !== "session" });
  query.setQueryData(["session"], null);
});
class AppError extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <ApplicationFailure /> : this.props.children;
  }
}
function ApplicationFailure() {
  const { t } = useI18n();
  return (
    <main className="empty app-failed" role="alert">
      <h1>{t("SmartCity could not continue")}</h1>
      <p>{t("Reload the application to recover your workspace.")}</p>
      <button
        className="button button-primary"
        onClick={() => location.reload()}
      >
        {t("Reload application")}
      </button>
    </main>
  );
}
function LocalizedApplication() {
  const { language, direction, t } = useI18n();
  const title = t("SmartCity | Urban Operations Platform");
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    document.title = title;
  }, [direction, language, title]);

  return (
    <AppError>
      <QueryClientProvider client={query}>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
        <ChatWidget />
        <Toaster
          dir={direction}
          containerAriaLabel={t("Notifications")}
          richColors
          position="bottom-right"
          offset={{ bottom: 86 }}
          mobileOffset={{ bottom: 76 }}
        />
      </QueryClientProvider>
    </AppError>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LocalizedApplication />
  </StrictMode>,
);
