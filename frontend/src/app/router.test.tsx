import { afterEach, beforeEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "./router";
import { mock, resetDemo } from "../services/mock/service";
import { demoAccounts } from "../services/mock/seed";
beforeEach(resetDemo);
afterEach(() => {
  cleanup();
  localStorage.removeItem("smartcity.chat.language");
});
function open(path: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
it("redirects signed-out visitors and validates login input", async () => {
  open("/analytics");
  fireEvent.click(await screen.findByRole("button", { name: "Sign in" }));
  expect(await screen.findByText("Enter a valid email address.")).toBeTruthy();
});
it("shows worker navigation and hides management links after login", async () => {
  open("/login");
  fireEvent.click(await screen.findByRole("button", { name: "Worker" }));
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(
    await screen.findByRole("heading", { name: "My Operations" }),
  ).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Assigned Complaints" }),
  ).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Analytics" })).toBeNull();
});
it("blocks direct citizen navigation to user accounts", async () => {
  await mock.login({ ...demoAccounts[2], remember: false });
  open("/users");
  expect(await screen.findByText("403 · Access denied")).toBeTruthy();
});
it("allows adding multiple categories and removing one before saving", async () => {
  await mock.login({ ...demoAccounts[2], remember: false });
  open("/complaints/new");
  const category = await screen.findByLabelText("Add category");
  fireEvent.change(category, { target: { value: "30" } });
  fireEvent.change(category, { target: { value: "74" } });
  expect(
    screen.getByRole("button", { name: "Remove Road Damage" }),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Remove Road Damage" }));
  fireEvent.change(screen.getByLabelText("Complaint text"), {
    target: { value: "Street light out near the crossing" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Submit complaint" }));
  expect(
    await screen.findByRole("heading", { name: "Complaint details" }),
  ).toBeTruthy();
  const record = (await mock.list("complaints")).items.find(
    (r) => r.ComplaintText === "Street light out near the crossing",
  )!;
  expect(
    (await mock.list("complaint-categories")).items.filter(
      (l) => l.ComplaintID === record.ComplaintID,
    ),
  ).toEqual([{ ComplaintID: record.ComplaintID, CategoryID: 74 }]);
});

it("opens the city operations overview after employee sign-in", async () => {
  open("/login");
  fireEvent.click(await screen.findByRole("button", { name: "Employee" }));
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(
    await screen.findByRole("heading", { name: "City Operations Overview" }),
  ).toBeTruthy();
  expect(screen.getByRole("link", { name: "View analytics" })).toBeTruthy();
});

it("opens the resident workspace after citizen sign-in", async () => {
  open("/login");
  fireEvent.click(await screen.findByRole("button", { name: "Citizen" }));
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(
    await screen.findByRole("heading", { name: /^Welcome,/ }),
  ).toBeTruthy();
  expect(screen.getByRole("link", { name: "My Complaints" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Analytics" })).toBeNull();
});

it("updates the dashboard and navigation when the account language changes", async () => {
  await mock.login({ ...demoAccounts[2], remember: false });
  open("/");
  expect(
    await screen.findByRole("heading", { name: /^Welcome,/ }),
  ).toBeTruthy();
  fireEvent.change(screen.getByRole("combobox", { name: "Language" }), {
    target: { value: "ar" },
  });
  expect(screen.getByRole("heading", { name: /^أهلًا،/ })).toBeTruthy();
  expect(screen.getByRole("link", { name: "شكاواي" })).toBeTruthy();
  fireEvent.change(screen.getByRole("combobox", { name: "اللغة" }), {
    target: { value: "tr" },
  });
  expect(screen.getByRole("heading", { name: /^Hoş geldiniz,/ })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Şikâyetlerim" })).toBeTruthy();
});
