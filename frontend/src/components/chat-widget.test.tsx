import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ChatWidget } from "./chat-widget";
import { ChatLanguageSelect } from "./chat-language-select";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.removeItem("smartcity.chat.language");
});

it("answers in the panel and keeps the conversation after closing", async () => {
  const answer = "بعد تسجيل الدخول بحسابك، افتح قائمة شكاواك.";
  const fetchChat = vi.fn().mockResolvedValue(
    Response.json({
      answer,
      topic: "complaint-status",
      language: "ar",
      suggestions: [],
    }),
  );
  vi.stubGlobal("fetch", fetchChat);

  render(<ChatWidget />);
  const launcher = screen.getByRole("button", { name: "Open SmartCity chat" });
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(launcher);
  const panel = screen.getByRole("dialog", { name: "SmartCity Assistant" });
  const question = "كيف أتابع حالة شكواي؟";
  fireEvent.click(screen.getByRole("button", { name: question }));
  expect(fetchChat).toHaveBeenCalledWith(
    import.meta.env.VITE_CHAT_API_URL || "/api/chat",
    expect.objectContaining({
      method: "POST",
      credentials: "omit",
      body: JSON.stringify({ question, topic: null }),
    }),
  );
  expect((await screen.findByText(answer)).getAttribute("dir")).toBe("auto");

  fireEvent.keyDown(panel, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(launcher);
  fireEvent.click(launcher);
  expect(screen.getByText(answer)).toBeTruthy();
});

it("keeps a failed question ready to retry", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
  );
  render(<ChatWidget />);
  fireEvent.click(screen.getByRole("button", { name: "Open SmartCity chat" }));
  const input = screen.getByRole<HTMLInputElement>("textbox", {
    name: "Ask the SmartCity assistant",
  });
  fireEvent.change(input, {
    target: { value: "How do I submit a complaint?" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send question" }));
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(input.value).toBe("How do I submit a complaint?");
});

it("localizes the chat, preserves replies across language changes, and requests the selected language", async () => {
  const answer = "Şikâyetler ve onarımlar hakkında yardımcı olabilirim.";
  const fetchChat = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        answer,
        topic: "overview",
        language: "tr",
        suggestions: [],
      }),
    )
    .mockResolvedValueOnce(
      Response.json({
        answer: "Sign in as a citizen.",
        topic: "sign-in",
        language: "en",
        suggestions: [],
      }),
    );
  vi.stubGlobal("fetch", fetchChat);

  const { unmount } = render(<ChatWidget />);
  fireEvent.click(screen.getByRole("button", { name: "Open SmartCity chat" }));
  const selector = screen.getByRole<HTMLSelectElement>("combobox", {
    name: "Chat language",
  });
  expect(Array.from(selector.options, (option) => option.text)).toEqual([
    "Auto",
    "English",
    "العربية",
    "Türkçe",
  ]);
  fireEvent.change(selector, { target: { value: "tr" } });
  expect(
    screen.getByRole("dialog", { name: "SmartCity Asistanı" }),
  ).toBeTruthy();
  const question = "Nasıl şikâyet gönderirim?";
  fireEvent.click(screen.getByRole("button", { name: question }));
  expect((await screen.findByText(answer)).getAttribute("lang")).toBe("tr");
  expect(fetchChat).toHaveBeenNthCalledWith(
    1,
    expect.any(String),
    expect.objectContaining({
      body: JSON.stringify({ question, topic: null, language: "tr" }),
    }),
  );

  fireEvent.change(selector, { target: { value: "ar" } });
  expect(
    screen
      .getByRole("dialog", { name: "مساعد المدينة الذكية" })
      .closest("aside")?.dir,
  ).toBe("rtl");
  expect(screen.getByText(answer)).toBeTruthy();

  fireEvent.change(selector, { target: { value: "en" } });
  const arabicQuestion = "كيف بسجّل دخول؟";
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: arabicQuestion },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send question" }));
  expect(await screen.findByText("Sign in as a citizen.")).toBeTruthy();
  expect(fetchChat).toHaveBeenNthCalledWith(
    2,
    expect.any(String),
    expect.objectContaining({
      body: JSON.stringify({
        question: arabicQuestion,
        topic: "overview",
        language: "en",
      }),
    }),
  );

  fireEvent.change(selector, { target: { value: "tr" } });
  unmount();
  render(<ChatWidget />);
  expect(
    screen.getByRole("button", { name: "SmartCity sohbetini aç" }),
  ).toBeTruthy();
});

it("keeps the header and chat language selectors in sync", () => {
  render(
    <>
      <ChatLanguageSelect label="Chat language in header" />
      <ChatWidget />
    </>,
  );
  const header = screen.getByRole<HTMLSelectElement>("combobox", {
    name: "Chat language in header",
  });
  expect(header.value).toBe("auto");
  fireEvent.change(header, { target: { value: "tr" } });
  fireEvent.click(
    screen.getByRole("button", { name: "SmartCity sohbetini aç" }),
  );
  const panel = screen.getByRole<HTMLSelectElement>("combobox", {
    name: "Sohbet dili",
  });
  expect(panel.value).toBe("tr");
  fireEvent.change(panel, { target: { value: "ar" } });
  expect(header.value).toBe("ar");
  expect(
    screen.getByRole("dialog", { name: "مساعد المدينة الذكية" }),
  ).toBeTruthy();
});
