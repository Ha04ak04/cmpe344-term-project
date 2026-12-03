const copy = {
  ar: {
    brand: 'نظام إدارة المدينة الذكية',
    title: 'مساعد المدينة الذكية',
    subtitle: 'اسأل عن تقديم الشكاوى ومتابعتها، والإصلاحات، وصلاحيات المستخدمين.',
    welcome: 'أهلًا! كيف بقدر أساعدك باستخدام نظام المدينة الذكية؟',
    conversation: 'المحادثة',
    suggestions: 'أسئلة مقترحة',
    prompt: 'اكتب سؤالك',
    placeholder: 'اكتب سؤالك هنا…',
    send: 'إرسال',
    waiting: 'جاري تجهيز الرد…',
    failed: 'تعذّر إرسال السؤال. جرّب مرة ثانية.',
    tooLong: 'اختصر سؤالك إلى 400 حرف أو أقل.',
    assistant: 'المساعد',
    user: 'أنت',
    switchLabel: 'Switch to English',
    questions: ['كيف أقدّم شكوى؟', 'كيف أتابع حالة شكواي؟', 'شو صلاحيات المستخدمين؟'],
  },
  en: {
    brand: 'Smart City Management System',
    title: 'Smart City Assistant',
    subtitle: 'Ask about submitting and tracking complaints, repair work, and user permissions.',
    welcome: 'Hi! How can I help you use the Smart City Management System?',
    conversation: 'Conversation',
    suggestions: 'Suggested questions',
    prompt: 'Write your question',
    placeholder: 'Write your question here…',
    send: 'Send',
    waiting: 'Preparing an answer…',
    failed: 'Could not send your question. Please try again.',
    tooLong: 'Keep your question to 400 characters or fewer.',
    assistant: 'Assistant',
    user: 'You',
    switchLabel: 'التبديل إلى العربية',
    questions: ['How do I submit a complaint?', 'How do I track my complaint?', 'What can each user role do?'],
  },
};

const byId = id => document.getElementById(id);
const languageButton = byId('language');
const messages = byId('messages');
const suggestions = byId('suggestions');
const notice = byId('notice');
const questionInput = byId('question');
const sendButton = byId('send');
const welcome = byId('welcome');

let language = 'ar';
let topic = null;
let sending = false;

function renderSuggestions(questions) {
  const buttons = questions.map(question => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dir = 'auto';
    button.textContent = question;
    button.disabled = sending;
    button.addEventListener('click', () => sendQuestion(question));
    return button;
  });
  suggestions.replaceChildren(...buttons);
}

function renderLanguage() {
  const text = copy[language];
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.title = text.title;
  byId('brand-name').textContent = text.brand;
  byId('page-title').textContent = text.title;
  byId('subtitle').textContent = text.subtitle;
  welcome.textContent = text.welcome;
  messages.setAttribute('aria-label', text.conversation);
  suggestions.setAttribute('aria-label', text.suggestions);
  byId('question-label').textContent = text.prompt;
  questionInput.placeholder = text.placeholder;
  sendButton.textContent = text.send;
  languageButton.lang = language === 'ar' ? 'en' : 'ar';
  languageButton.textContent = language === 'ar' ? 'English' : 'العربية';
  languageButton.setAttribute('aria-label', text.switchLabel);
  renderSuggestions(text.questions);
}

function appendMessage(text, sender, messageLanguage) {
  const message = document.createElement('div');
  message.className = 'message ' + sender;
  message.lang = messageLanguage;
  const speaker = document.createElement('span');
  speaker.className = 'visually-hidden';
  speaker.textContent = copy[messageLanguage][sender] + ' ';
  const paragraph = document.createElement('p');
  paragraph.dir = 'auto';
  paragraph.textContent = text;
  message.append(speaker, paragraph);
  messages.append(message);
  messages.scrollTop = messages.scrollHeight;
}

function setNotice(text, error = false) {
  notice.hidden = !text;
  notice.dataset.error = String(error);
  notice.textContent = text;
}

function setSending(value) {
  sending = value;
  sendButton.disabled = value;
  languageButton.disabled = value;
  for (const button of suggestions.querySelectorAll('button')) button.disabled = value;
}

async function sendQuestion(rawQuestion) {
  const question = rawQuestion.trim();
  if (!question || sending) return;
  if (question.length > 400) {
    setNotice(copy[language].tooLong, true);
    return;
  }

  const questionLanguage = /\p{Script=Arabic}/u.test(question) ? 'ar' : 'en';
  const shouldFocusInput = document.activeElement !== questionInput;
  questionInput.value = '';
  appendMessage(question, 'user', questionLanguage);
  setSending(true);
  setNotice(copy[language].waiting);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, language: questionLanguage, ...(topic && { topic }) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error('Chat request failed');

    const result = await response.json();
    const answerLanguage = result.language === 'ar' ? 'ar' : 'en';
    appendMessage(result.answer, 'assistant', answerLanguage);
    topic = result.topic;
    renderSuggestions(result.suggestions.length ? result.suggestions : copy[answerLanguage].questions);
    setNotice('');
  } catch {
    setNotice(copy[language].failed, true);
    if (!questionInput.value) questionInput.value = question;
  } finally {
    setSending(false);
    if (shouldFocusInput && document.activeElement === document.body) questionInput.focus();
  }
}

languageButton.addEventListener('click', () => {
  language = language === 'ar' ? 'en' : 'ar';
  setNotice('');
  renderLanguage();
});

byId('chat-form').addEventListener('submit', event => {
  event.preventDefault();
  sendQuestion(questionInput.value);
});

renderLanguage();
