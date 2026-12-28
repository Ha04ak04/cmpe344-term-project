import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { MessageCircle, Send, X } from "lucide-react";
import {
  isChatLanguage,
  useChatLanguage,
  type ChatLanguage,
} from "../lib/chat-language";
import { ChatLanguageSelect } from "./chat-language-select";
import "../styles/chat-widget.css";

type Message = {
  id: number;
  sender: "user" | "assistant";
  text: string;
  language?: ChatLanguage;
};

type ChatReply = {
  answer: string;
  language: ChatLanguage;
  topic: string | null;
  suggestions: string[];
};

const endpoint = import.meta.env.VITE_CHAT_API_URL || "/api/chat";
const questionLimit = 400;
const examples = {
  en: ["How do I submit a complaint?", "How do I track my complaint?"],
  ar: ["كيف أقدّم شكوى؟", "كيف أتابع حالة شكواي؟"],
  tr: ["Nasıl şikâyet gönderirim?", "Şikâyetimi nasıl takip ederim?"],
};
const copy = {
  en: {
    title: "SmartCity Assistant",
    open: "Open SmartCity chat",
    close: "Close SmartCity chat",
    closePanel: "Close chat panel",
    language: "Chat language",
    auto: "Auto",
    greeting: "Hi! Ask me about complaints, repairs, or how SmartCity works.",
    assistant: "Assistant",
    you: "You",
    conversation: "Conversation",
    suggestions: "Suggested questions",
    waiting: "Preparing an answer…",
    error: "Couldn’t send your question. Try again.",
    input: "Ask the SmartCity assistant",
    placeholder: "Ask a question…",
    send: "Send question",
  },
  ar: {
    title: "مساعد المدينة الذكية",
    open: "افتح محادثة المدينة الذكية",
    close: "إغلاق المحادثة",
    closePanel: "إغلاق نافذة المحادثة",
    language: "لغة المحادثة",
    auto: "تلقائي",
    greeting:
      "أهلًا! اسألني عن الشكاوى والإصلاحات وطريقة استخدام نظام المدينة الذكية.",
    assistant: "المساعد",
    you: "أنت",
    conversation: "المحادثة",
    suggestions: "أسئلة مقترحة",
    waiting: "جاري تجهيز الرد…",
    error: "تعذّر إرسال سؤالك. جرّب مرة ثانية.",
    input: "اسأل مساعد المدينة الذكية",
    placeholder: "اكتب سؤالك…",
    send: "أرسل السؤال",
  },
  tr: {
    title: "SmartCity Asistanı",
    open: "SmartCity sohbetini aç",
    close: "Sohbeti kapat",
    closePanel: "Sohbet penceresini kapat",
    language: "Sohbet dili",
    auto: "Otomatik",
    greeting:
      "Merhaba! Şikâyetler, onarımlar veya SmartCity’nin kullanımı hakkında soru sorabilirsiniz.",
    assistant: "Asistan",
    you: "Siz",
    conversation: "Sohbet",
    suggestions: "Önerilen sorular",
    waiting: "Yanıt hazırlanıyor…",
    error: "Sorunuz gönderilemedi. Tekrar deneyin.",
    input: "SmartCity asistanına sorun",
    placeholder: "Bir soru yazın…",
    send: "Soruyu gönder",
  },
};

function MessageBubble({
  sender,
  text,
  language,
  uiLanguage,
}: Omit<Message, "id"> & { uiLanguage: ChatLanguage }) {
  const label = copy[uiLanguage];
  return (
    <div className="city-chat__message" data-sender={sender}>
      <span className="sr-only">
        {sender === "assistant" ? label.assistant : label.you}:{" "}
      </span>
      <p dir="auto" lang={language}>
        {text}
      </p>
    </div>
  );
}

export function ChatWidget() {
  const panelId = useId();
  const titleId = useId();
  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const { preference } = useChatLanguage();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [replySuggestions, setReplySuggestions] = useState<{
    language: ChatLanguage;
    values: string[];
  }>();
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const uiLanguage = preference === "auto" ? "en" : preference;
  const label = copy[uiLanguage];
  const suggestions =
    replySuggestions &&
    (preference === "auto" || replySuggestions.language === preference)
      ? replySuggestions.values
      : preference === "auto"
        ? [examples.en[0], examples.ar[1]]
        : examples[preference];
  const sending = pendingQuestion !== null;

  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, open, sending]);

  function closePanel() {
    setOpen(false);
    launcher.current?.focus();
  }

  function onPanelKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      closePanel();
    }
  }

  async function sendQuestion(value: string) {
    const question = value.trim();
    if (!question || question.length > questionLimit || sending) return;

    setDraft("");
    setError(false);
    setPendingQuestion(question);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          topic,
          ...(preference === "auto" ? {} : { language: preference }),
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error("Unable to request a chat reply");
      const reply = (await response.json()) as ChatReply;
      if (
        typeof reply.answer !== "string" ||
        !Array.isArray(reply.suggestions)
      ) {
        throw new Error("Invalid chat reply");
      }

      const replyLanguage = isChatLanguage(reply.language)
        ? reply.language
        : uiLanguage;
      setMessages((previous) => [
        ...previous,
        { id: previous.length, sender: "user", text: question },
        {
          id: previous.length + 1,
          sender: "assistant",
          text: reply.answer,
          language: replyLanguage,
        },
      ]);
      setTopic(reply.topic);
      setReplySuggestions({
        language: replyLanguage,
        values: reply.suggestions.slice(0, 2),
      });
    } catch {
      setDraft((current) => current || question);
      setError(true);
    } finally {
      setPendingQuestion(null);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendQuestion(draft);
  }

  return (
    <aside
      className="city-chat"
      lang={uiLanguage}
      dir={uiLanguage === "ar" ? "rtl" : "ltr"}
      aria-label={label.title}
    >
      {open && (
        <section
          ref={panel}
          id={panelId}
          className="city-chat__panel"
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          onKeyDown={onPanelKeyDown}
        >
          <header className="city-chat__header">
            <span className="city-chat__header-icon">
              <MessageCircle size={19} aria-hidden="true" />
            </span>
            <h2 id={titleId}>{label.title}</h2>
            <ChatLanguageSelect
              className="city-chat__language"
              label={label.language}
              autoLabel={label.auto}
            />
            <button
              type="button"
              className="city-chat__close"
              onClick={closePanel}
              aria-label={label.closePanel}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <div
            className="city-chat__log"
            ref={log}
            role="log"
            aria-label={label.conversation}
          >
            <MessageBubble
              sender="assistant"
              text={label.greeting}
              language={uiLanguage}
              uiLanguage={uiLanguage}
            />
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                sender={message.sender}
                text={message.text}
                language={message.language}
                uiLanguage={uiLanguage}
              />
            ))}
            {pendingQuestion && (
              <>
                <MessageBubble
                  sender="user"
                  text={pendingQuestion}
                  uiLanguage={uiLanguage}
                />
                <p className="city-chat__waiting">{label.waiting}</p>
              </>
            )}
          </div>
          <div className="city-chat__controls">
            {suggestions.length > 0 && (
              <div
                className="city-chat__suggestions"
                role="group"
                aria-label={label.suggestions}
              >
                {suggestions.map((question) => (
                  <button
                    type="button"
                    dir="auto"
                    key={question}
                    disabled={sending}
                    onClick={() => void sendQuestion(question)}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}
            {error && (
              <p className="city-chat__error" role="alert">
                {label.error}
              </p>
            )}
            <form className="city-chat__form" onSubmit={onSubmit}>
              <input
                type="text"
                aria-label={label.input}
                placeholder={label.placeholder}
                maxLength={questionLimit}
                value={draft}
                onChange={(event) => setDraft(event.currentTarget.value)}
                dir="auto"
                autoComplete="off"
              />
              <button
                type="submit"
                className="city-chat__send"
                aria-label={label.send}
                disabled={!draft.trim() || sending}
              >
                <Send size={17} aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      )}
      <button
        ref={launcher}
        type="button"
        className="city-chat__launcher"
        aria-label={open ? label.close : label.open}
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        title={open ? label.close : label.open}
        onClick={open ? closePanel : () => setOpen(true)}
      >
        {open ? (
          <X size={24} aria-hidden="true" />
        ) : (
          <MessageCircle size={24} aria-hidden="true" />
        )}
      </button>
    </aside>
  );
}
