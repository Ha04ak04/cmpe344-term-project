import { readJson, RequestError } from './http.js';

const topics = [
  {
    id: 'overview',
    phrases: ['what is this project', 'what does this system do', 'smart city management',
      'project overview', 'ما هو المشروع', 'شو فكرة المشروع', 'شو هدف المشروع', 'شو بعمل النظام', 'المدينة الذكية'],
    terms: ['project', 'system', 'المشروع', 'مشروع', 'النظام'],
    prompt: { ar: 'شو فكرة المشروع؟', en: 'What does this project do?' },
    answer: {
      ar: 'نظام إدارة المدينة الذكية يساعد البلدية على استقبال شكاوى الخدمات ومتابعتها. المواطن بقدّم شكوى وبتابعها، الموظف بيدير الشكاوى والإصلاحات، والعامل بشوف الإصلاحات المسندة إله وبحدّث حالتها.',
      en: 'The Smart City Management System helps a municipality receive and track service complaints. Citizens submit and follow their complaints, employees manage complaints and repairs, and workers update the repairs assigned to them.',
    },
  },
  {
    id: 'submit-complaint',
    phrases: ['submit a complaint', 'file a complaint', 'create a complaint', 'report a problem',
      'street light', 'street lights', 'broken streetlight', 'water leak', 'garbage collection', 'pothole',
      'اقدم شكوى', 'ارفع شكوى', 'اضيف شكوى', 'اسجل شكوى', 'ابلغ عن مشكلة', 'انارة الشوارع', 'تسرب مياه', 'حفرة بالشارع', 'جمع النفايات'],
    terms: ['complain', 'complaint', 'بلاغ', 'شكوى', 'بلاغات', 'الشكاوى'],
    prompt: { ar: 'كيف أقدّم شكوى؟', en: 'How do I submit a complaint?' },
    answer: {
      ar: 'سجّل دخول بحساب مواطن وقدّم شكوى جديدة. اكتب وصف واضح للمشكلة ومكانها، مثلاً عمود إنارة معطّل عند مدخل الحديقة. الشكوى الجديدة بتبدأ بحالة «قيد الانتظار»، وبتقدر ترجع لقائمة شكاواك لمتابعتها.',
      en: 'Sign in as a citizen and submit a new complaint. Describe the problem and its location, such as a broken streetlight by the park entrance. New complaints start as Pending and are available in your complaint list.',
    },
  },
  {
    id: 'complaint-status',
    phrases: ['track a complaint', 'track my complaint', 'complaint status', 'my complaints', 'status of my complaint',
      'in progress', 'حالة الشكوى', 'متابعة الشكوى', 'اتابع الشكوى', 'اتابع شكواي', 'اشوف شكواي',
      'وضع الشكوى', 'قيد الانتظار', 'قيد المعالجة'],
    terms: ['track', 'pending', 'resolved', 'rejected', 'شكواي', 'متابعة', 'الحالة'],
    prompt: { ar: 'كيف أتابع حالة شكواي؟', en: 'How do I track my complaint?' },
    answer: {
      ar: 'بعد تسجيل الدخول بحسابك، افتح قائمة شكاواك وشوف الحالة الحالية. الحالات الممكنة هي Pending (قيد الانتظار)، In Progress (قيد المعالجة)، Resolved (تم الحل)، Closed (مغلقة)، وRejected (مرفوضة).',
      en: 'Sign in and open your complaint list to see the current status. Complaints can be Pending, In Progress, Resolved, Closed, or Rejected.',
    },
  },
  {
    id: 'roles',
    phrases: ['user roles', 'who can', 'what can a citizen', 'difference between', 'صلاحيات المستخدمين',
      'صلاحيات المواطن', 'صلاحيات الموظف', 'الفرق بين', 'مين بقدر', 'مين بيشوف'],
    terms: ['role', 'roles', 'permissions', 'citizen', 'employee', 'worker', 'صلاحيات', 'ادوار', 'مواطن', 'المواطن', 'موظف', 'الموظف', 'العامل'],
    prompt: { ar: 'شو صلاحيات المستخدمين؟', en: 'What can each user role do?' },
    answer: {
      ar: 'المواطن بقدّم شكاوى وبيشوف شكاواه. العامل بيشوف الشكاوى والإصلاحات المسندة إله، وبيقدر يحدّث الإصلاح المسند إله إلى «قيد التنفيذ» أو «مكتمل». الموظف بيدير الشكاوى والإصلاحات والتصنيفات المرتبطة بالشكاوى، وبيقدر يشوف الإحصائيات.',
      en: 'Citizens can submit complaints and see their own complaints. Workers can view assigned complaints and repairs, and mark their assigned repairs In Progress or Completed. Employees manage complaints, repairs, and complaint category assignments, and can view statistics.',
    },
  },
  {
    id: 'repairs',
    phrases: ['repair status', 'update a repair', 'assign a repair', 'assigned repairs', 'repair workflow',
      'حالة الاصلاح', 'حاله الاصلاح', 'تحديث الاصلاح', 'اسناد اصلاح', 'اسناد مهمة', 'مهام الصيانة'],
    terms: ['repair', 'repairs', 'maintenance', 'اصلاح', 'الاصلاح', 'اصلاحات', 'الاصلاحات', 'صيانة', 'الصيانة'],
    prompt: { ar: 'كيف بتنظموا الإصلاحات؟', en: 'How are repairs managed?' },
    answer: {
      ar: 'الموظف بضيف مهمة إصلاح وبيسندها لعامل، وبقدر يربطها بشكوى. العامل بيشوف مهامه وبيحدّث حالة الإصلاح إلى «قيد التنفيذ» أو «مكتمل». للموظف كمان صلاحية إدارة المهمة وإلغائها.',
      en: 'An employee creates a repair, assigns it to a worker, and can link it to a complaint. The worker sees their assigned repairs and can mark them In Progress or Completed. Employees can also manage and cancel repairs.',
    },
  },
  {
    id: 'categories',
    phrases: ['complaint categories', 'categorize complaints', 'classify complaints', 'ربط التصنيفات', 'تصنيف الشكاوى', 'تصنيفات الشكاوى'],
    terms: ['category', 'categories', 'classify', 'تصنيف', 'التصنيف', 'تصنيفات', 'فئات'],
    prompt: { ar: 'كيف بتتصنف الشكاوى؟', en: 'How are complaints categorized?' },
    answer: {
      ar: 'الموظف بقدر يربط الشكوى بتصنيف موجود، وبقدر يضيف أكثر من تصنيف لنفس الشكوى حسب الحاجة. الإحصائيات بتستخدم هالربط لعرض عدد الشكاوى تحت كل تصنيف.',
      en: 'An employee can link a complaint to an existing category, and can link more than one category to the same complaint. Statistics use these links to show complaint volume by category.',
    },
  },
  {
    id: 'sign-in',
    phrases: ['sign in', 'log in', 'sign out', 'log out', 'تسجيل الدخول', 'تسجيل الخروج', 'اسجل دخول', 'ادخل على حسابي'],
    terms: ['login', 'logout', 'signin', 'password', 'حسابي', 'الباسورد'],
    prompt: { ar: 'كيف بسجّل دخول؟', en: 'How do I sign in?' },
    answer: {
      ar: 'سجّل دخول باستخدام البريد الإلكتروني وكلمة المرور لحسابك. صلاحياتك بتعتمد على دور حسابك في النظام. إذا ما عندك حساب جاهز أو نسيت كلمة المرور، تواصل مع الجهة اللي زوّدتك بالحساب.',
      en: 'Sign in with your account email and password. Your permissions depend on your assigned role. If you need an account or forgot your password, contact whoever provided your account.',
    },
  },
  {
    id: 'statistics',
    phrases: ['management reports', 'analytics dashboard', 'monthly complaints', 'لوحة الادارة', 'تقارير الادارة', 'الشكاوى الشهرية'],
    terms: ['statistics', 'analytics', 'dashboard', 'stats', 'reports', 'احصائيات', 'الاحصائيات', 'احصاءات', 'تقارير', 'التقارير'],
    prompt: { ar: 'شو الإحصائيات المتوفرة؟', en: 'What statistics are available?' },
    answer: {
      ar: 'الموظف بقدر يستعرض خمسة تقارير: الشكاوى حسب الحالة، الشكاوى حسب التصنيف، الإصلاحات لكل عامل، عدد الشكاوى شهرياً، وعدد الشكاوى اللي لسه ما ارتبطت بإصلاح.',
      en: 'Employees can view five reports: complaints by status, complaints by category, repairs per worker, monthly complaint counts, and the number of complaints without a linked repair.',
    },
  },
  {
    id: 'database',
    phrases: ['database schema', 'tech stack', 'database tables', 'entity relationship diagram', 'project database',
      'قاعدة البيانات', 'قاعده البيانات', 'جداول المشروع', 'مخطط الجداول', 'بنية النظام'],
    terms: ['database', 'mysql', 'erd', 'schema', 'backend', 'باك اند', 'الجداول'],
    prompt: { ar: 'شو قاعدة البيانات المستخدمة؟', en: 'What database does the project use?' },
    answer: {
      ar: 'الباك إند مكتوب بـ Node.js وبستخدم MySQL. مخطط الفريق فيه جداول للمستخدمين والمواطنين والعمال والموظفين والشكاوى والتصنيفات وربط الشكاوى بالتصنيفات والإصلاحات.',
      en: 'The backend uses Node.js and MySQL. The team schema includes users, citizens, workers, employees, complaints, categories, complaint-category links, and repairs.',
    },
  },
];

function normalize(text) {
  return text.toLowerCase().normalize('NFKC').replace(/[\p{M}\u0640]/gu, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const preparedTopics = topics.map(topic => ({
  ...topic,
  phrases: [...new Set([topic.prompt.ar, topic.prompt.en, ...topic.phrases].map(normalize))],
  terms: [...new Set(topic.terms.map(normalize))],
}));
const followUps = new Set([
  'tell me more', 'more details', 'can you explain', 'explain more', 'وضح أكثر', 'احكيلي أكثر', 'تفاصيل أكثر',
].map(normalize));

function matchTopic(question, previousTopic) {
  if (followUps.has(question)) return preparedTopics.find(topic => topic.id === previousTopic);
  const padded = ' ' + question + ' ';
  const contains = value => padded.includes(' ' + value + ' ');
  let best;
  let bestScore = 0;
  for (const topic of preparedTopics) {
    const phraseScores = topic.phrases.filter(contains).map(phrase => 5 + phrase.split(' ').length);
    const score = Math.max(0, ...phraseScores) + topic.terms.filter(contains).length;
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  return best;
}

export async function chatResponse(request) {
  if (request.method !== 'POST') {
    return [405, { error: 'Method not allowed' }, { Allow: 'POST' }];
  }
  const { question, language, topic } = await readJson(request);
  if (typeof question !== 'string' || !question.trim() || question.length > 400) {
    throw new RequestError(400, 'Question must contain 1–400 characters.');
  }
  if (language !== undefined && language !== 'ar' && language !== 'en') {
    throw new RequestError(400, 'Language must be ar or en.');
  }
  const replyLanguage = language ?? (/\p{Script=Arabic}/u.test(question) ? 'ar' : 'en');
  const match = matchTopic(normalize(question), topic);
  const fallback = {
    ar: 'ما عندي جواب موثوق لهالسؤال. اسألني عن طريقة تقديم الشكاوى، الحالات، الإصلاحات، أو صلاحيات المستخدمين.',
    en: 'I don’t have a reliable answer for that question. Ask me about submitting or tracking complaints, repairs, or user roles.',
  };
  return [200, {
    answer: match?.answer[replyLanguage] ?? fallback[replyLanguage],
    language: replyLanguage,
    topic: match?.id ?? null,
    suggestions: [topics[1], topics[2], topics[3], topics[4]]
      .filter(suggestion => suggestion.id !== match?.id).slice(0, 3)
      .map(suggestion => suggestion.prompt[replyLanguage]),
  }];
}
