import { readJson, RequestError } from './http.js';

const topics = [
  {
    id: 'overview',
    phrases: ['what is this project', 'what does this system do', 'smart city management',
      'project overview', 'ما هو المشروع', 'شو فكرة المشروع', 'شو هدف المشروع', 'شو بعمل النظام', 'المدينة الذكية',
      'akıllı şehir yönetimi', 'projenin amacı', 'proje nedir', 'sistem ne işe yarar'],
    terms: ['project', 'system', 'المشروع', 'مشروع', 'النظام', 'proje', 'sistem'],
    prompt: { ar: 'شو فكرة المشروع؟', en: 'What does this project do?', tr: 'Bu proje ne işe yarar?' },
    answer: {
      ar: 'نظام إدارة المدينة الذكية يساعد البلدية على استقبال شكاوى الخدمات ومتابعتها. المواطن بقدّم شكوى وبتابعها، الموظف بيدير الشكاوى والإصلاحات، والعامل بشوف الإصلاحات المسندة إله وبحدّث حالتها.',
      en: 'The Smart City Management System helps a municipality receive and track service complaints. Citizens submit and follow their complaints, employees manage complaints and repairs, and workers update the repairs assigned to them.',
      tr: 'Akıllı Şehir Yönetim Sistemi, belediyenin hizmetlerle ilgili şikâyetleri almasını ve takip etmesini sağlar. Vatandaşlar şikâyet oluşturur ve takip eder. Belediye personeli şikâyet ve onarımları yönetir. Saha çalışanları kendilerine atanan onarımların durumunu günceller.',
    },
  },
  {
    id: 'submit-complaint',
    phrases: ['submit a complaint', 'file a complaint', 'create a complaint', 'report a problem',
      'street light', 'street lights', 'broken streetlight', 'water leak', 'garbage collection', 'pothole',
      'اقدم شكوى', 'ارفع شكوى', 'اضيف شكوى', 'اسجل شكوى', 'ابلغ عن مشكلة', 'انارة الشوارع', 'تسرب مياه', 'حفرة بالشارع', 'جمع النفايات',
      'şikâyet oluşturmak', 'şikâyet oluştur', 'şikâyet gönderirim', 'şikâyet gönder', 'şikâyet kaydı', 'şikâyet başvurusu', 'sorun bildir', 'sokak lambası', 'su kaçağı'],
    terms: ['complain', 'complaint', 'بلاغ', 'شكوى', 'بلاغات', 'الشكاوى', 'şikâyet', 'arıza'],
    prompt: { ar: 'كيف أقدّم شكوى؟', en: 'How do I submit a complaint?', tr: 'Nasıl şikâyet oluştururum?' },
    answer: {
      ar: 'سجّل دخول بحساب مواطن وقدّم شكوى جديدة. اكتب وصف واضح للمشكلة ومكانها، مثلاً عمود إنارة معطّل عند مدخل الحديقة. الشكوى الجديدة بتبدأ بحالة «قيد الانتظار»، وبتقدر ترجع لقائمة شكاواك لمتابعتها.',
      en: 'Sign in as a citizen and submit a new complaint. Describe the problem and its location, such as a broken streetlight by the park entrance. New complaints start as Pending and are available in your complaint list.',
      tr: 'Vatandaş hesabınızla giriş yapın ve yeni bir şikâyet oluşturun. Sorunu ve yerini açıklayın. Örneğin, “Park girişindeki sokak lambası çalışmıyor” yazabilirsiniz. Yeni şikâyetler Beklemede durumuyla başlar ve şikâyet listenizde görünür.',
    },
  },
  {
    id: 'complaint-status',
    phrases: ['track a complaint', 'track my complaint', 'complaint status', 'my complaints', 'status of my complaint',
      'in progress', 'حالة الشكوى', 'متابعة الشكوى', 'اتابع الشكوى', 'اتابع شكواي', 'اشوف شكواي',
      'وضع الشكوى', 'قيد الانتظار', 'قيد المعالجة', 'şikâyet durumu', 'şikâyetimin durumu', 'şikâyet takibi', 'takip ederim'],
    terms: ['track', 'pending', 'resolved', 'rejected', 'شكواي', 'متابعة', 'الحالة', 'şikâyetimi', 'şikâyetlerim'],
    prompt: { ar: 'كيف أتابع حالة شكواي؟', en: 'How do I track my complaint?', tr: 'Şikâyetimi nasıl takip ederim?' },
    answer: {
      ar: 'بعد تسجيل الدخول بحسابك، افتح قائمة شكاواك وشوف الحالة الحالية. الحالات الممكنة هي Pending (قيد الانتظار)، In Progress (قيد المعالجة)، Resolved (تم الحل)، Closed (مغلقة)، وRejected (مرفوضة).',
      en: 'Sign in and open your complaint list to see the current status. Complaints can be Pending, In Progress, Resolved, Closed, or Rejected.',
      tr: 'Giriş yapıp şikâyet listenizi açarak güncel durumu görebilirsiniz. Olası durumlar Beklemede (Pending), İşlemde (In Progress), Çözüldü (Resolved), Kapatıldı (Closed) ve Reddedildi (Rejected).',
    },
  },
  {
    id: 'roles',
    phrases: ['user roles', 'who can', 'what can a citizen', 'difference between', 'صلاحيات المستخدمين',
      'صلاحيات المواطن', 'صلاحيات الموظف', 'الفرق بين', 'مين بقدر', 'مين بيشوف', 'kullanıcı rolleri', 'kullanıcı yetkileri', 'kimler yapabilir'],
    terms: ['role', 'roles', 'permissions', 'citizen', 'employee', 'worker', 'صلاحيات', 'ادوار', 'مواطن', 'المواطن', 'موظف', 'الموظف', 'العامل',
      'roller', 'yetkiler', 'vatandaş', 'personel', 'çalışan'],
    prompt: { ar: 'شو صلاحيات المستخدمين؟', en: 'What can each user role do?', tr: 'Kullanıcı rolleri ve yetkileri nelerdir?' },
    answer: {
      ar: 'المواطن بقدّم شكاوى وبيشوف شكاواه. العامل بيشوف الشكاوى والإصلاحات المسندة إله، وبيقدر يحدّث الإصلاح المسند إله إلى «قيد التنفيذ» أو «مكتمل». الموظف بيدير الشكاوى والإصلاحات والتصنيفات المرتبطة بالشكاوى، وبيقدر يشوف الإحصائيات.',
      en: 'Citizens can submit complaints and see their own complaints. Workers can view assigned complaints and repairs, and mark their assigned repairs In Progress or Completed. Employees manage complaints, repairs, and complaint category assignments, and can view statistics.',
      tr: 'Vatandaşlar şikâyet oluşturabilir ve kendi şikâyetlerini görebilir. Saha çalışanları kendilerine atanan şikâyet ve onarımları görebilir, onarımları İşlemde veya Tamamlandı olarak işaretleyebilir. Belediye personeli şikâyetleri, onarımları ve kategori atamalarını yönetir ve istatistikleri görüntüler.',
    },
  },
  {
    id: 'repairs',
    phrases: ['repair status', 'update a repair', 'assign a repair', 'assigned repairs', 'repair workflow',
      'حالة الاصلاح', 'حاله الاصلاح', 'تحديث الاصلاح', 'اسناد اصلاح', 'اسناد مهمة', 'مهام الصيانة',
      'onarım durumu', 'onarım ata', 'onarım görevi', 'atanan onarımlar'],
    terms: ['repair', 'repairs', 'maintenance', 'اصلاح', 'الاصلاح', 'اصلاحات', 'الاصلاحات', 'صيانة', 'الصيانة', 'onarım', 'onarımlar', 'bakım', 'tamir'],
    prompt: { ar: 'كيف بتنظموا الإصلاحات؟', en: 'How are repairs managed?', tr: 'Onarımlar nasıl yönetilir?' },
    answer: {
      ar: 'الموظف بضيف مهمة إصلاح وبيسندها لعامل، وبقدر يربطها بشكوى. العامل بيشوف مهامه وبيحدّث حالة الإصلاح إلى «قيد التنفيذ» أو «مكتمل». للموظف كمان صلاحية إدارة المهمة وإلغائها.',
      en: 'An employee creates a repair, assigns it to a worker, and can link it to a complaint. The worker sees their assigned repairs and can mark them In Progress or Completed. Employees can also manage and cancel repairs.',
      tr: 'Belediye personeli bir onarım görevi oluşturur, saha çalışanına atar ve ilgili şikâyete bağlayabilir. Saha çalışanı kendi görevlerini İşlemde veya Tamamlandı olarak işaretleyebilir. Belediye personeli görevleri düzenleyebilir veya iptal edebilir.',
    },
  },
  {
    id: 'categories',
    phrases: ['complaint categories', 'categorize complaints', 'classify complaints', 'ربط التصنيفات', 'تصنيف الشكاوى', 'تصنيفات الشكاوى',
      'şikâyet kategorileri', 'kategori ekle', 'şikâyetleri sınıflandır'],
    terms: ['category', 'categories', 'classify', 'تصنيف', 'التصنيف', 'تصنيفات', 'فئات', 'kategori', 'kategoriler'],
    prompt: { ar: 'كيف بتتصنف الشكاوى؟', en: 'How are complaints categorized?', tr: 'Şikâyetler nasıl sınıflandırılır?' },
    answer: {
      ar: 'الموظف بقدر يربط الشكوى بتصنيف موجود، وبقدر يضيف أكثر من تصنيف لنفس الشكوى حسب الحاجة. الإحصائيات بتستخدم هالربط لعرض عدد الشكاوى تحت كل تصنيف.',
      en: 'An employee can link a complaint to an existing category, and can link more than one category to the same complaint. Statistics use these links to show complaint volume by category.',
      tr: 'Belediye personeli bir şikâyeti mevcut bir kategoriye veya birden fazla kategoriye bağlayabilir. İstatistikler bu bağlantıları kullanarak her kategorideki şikâyet sayısını gösterir.',
    },
  },
  {
    id: 'sign-in',
    phrases: ['sign in', 'log in', 'sign out', 'log out', 'تسجيل الدخول', 'تسجيل الخروج', 'اسجل دخول', 'ادخل على حسابي',
      'giriş yap', 'oturum aç', 'oturum kapat', 'şifremi unuttum'],
    terms: ['login', 'logout', 'signin', 'password', 'حسابي', 'الباسورد', 'şifre', 'parola'],
    prompt: { ar: 'كيف بسجّل دخول؟', en: 'How do I sign in?', tr: 'Nasıl giriş yaparım?' },
    answer: {
      ar: 'سجّل دخول باستخدام البريد الإلكتروني وكلمة المرور لحسابك. صلاحياتك بتعتمد على دور حسابك في النظام. إذا ما عندك حساب جاهز أو نسيت كلمة المرور، تواصل مع الجهة اللي زوّدتك بالحساب.',
      en: 'Sign in with your account email and password. Your permissions depend on your assigned role. If you need an account or forgot your password, contact whoever provided your account.',
      tr: 'Hesabınızın e-posta adresi ve parolasıyla giriş yapın. Yetkileriniz hesabınıza atanan role göre belirlenir. Hesabınız yoksa veya parolanızı unuttuysanız hesabınızı sağlayan birimle iletişime geçin.',
    },
  },
  {
    id: 'statistics',
    phrases: ['management reports', 'analytics dashboard', 'monthly complaints', 'لوحة الادارة', 'تقارير الادارة', 'الشكاوى الشهرية',
      'yönetim raporları', 'aylık şikâyetler', 'şikâyet sayısı'],
    terms: ['statistics', 'analytics', 'dashboard', 'stats', 'reports', 'احصائيات', 'الاحصائيات', 'احصاءات', 'تقارير', 'التقارير',
      'istatistik', 'istatistikler', 'rapor', 'raporlar'],
    prompt: { ar: 'شو الإحصائيات المتوفرة؟', en: 'What statistics are available?', tr: 'Hangi istatistikler mevcut?' },
    answer: {
      ar: 'الموظف بقدر يستعرض خمسة تقارير: الشكاوى حسب الحالة، الشكاوى حسب التصنيف، الإصلاحات لكل عامل، عدد الشكاوى شهرياً، وعدد الشكاوى اللي لسه ما ارتبطت بإصلاح.',
      en: 'Employees can view five reports: complaints by status, complaints by category, repairs per worker, monthly complaint counts, and the number of complaints without a linked repair.',
      tr: 'Belediye personeli beş rapor görüntüleyebilir: duruma göre şikâyetler, kategoriye göre şikâyetler, çalışan başına onarım, aylık şikâyet sayısı ve henüz bir onarıma bağlanmamış şikâyet sayısı.',
    },
  },
  {
    id: 'database',
    phrases: ['database schema', 'tech stack', 'database tables', 'entity relationship diagram', 'project database',
      'قاعدة البيانات', 'قاعده البيانات', 'جداول المشروع', 'مخطط الجداول', 'بنية النظام', 'veri tabanı', 'proje tabloları'],
    terms: ['database', 'mysql', 'erd', 'schema', 'backend', 'باك اند', 'الجداول', 'veritabanı', 'tablolar'],
    prompt: { ar: 'شو قاعدة البيانات المستخدمة؟', en: 'What database does the project use?', tr: 'Proje hangi veritabanını kullanıyor?' },
    answer: {
      ar: 'الباك إند مكتوب بـ Node.js وبستخدم MySQL. مخطط الفريق فيه جداول للمستخدمين والمواطنين والعمال والموظفين والشكاوى والتصنيفات وربط الشكاوى بالتصنيفات والإصلاحات.',
      en: 'The backend uses Node.js and MySQL. The team schema includes users, citizens, workers, employees, complaints, categories, complaint-category links, and repairs.',
      tr: 'Sunucu Node.js ile çalışır ve MySQL kullanır. Şemada kullanıcılar, vatandaşlar, saha çalışanları, belediye personeli, şikâyetler, kategoriler, şikâyet-kategori bağlantıları ve onarımlar bulunur.',
    },
  },
];

function normalize(text) {
  return text.toLowerCase().normalize('NFKD').replace(/[\p{M}\u0640]/gu, '')
    .replace(/ٱ/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ı/g, 'i')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const preparedTopics = topics.map(topic => ({
  ...topic,
  phrases: [...new Set([...Object.values(topic.prompt), ...topic.phrases].map(normalize))],
  terms: [...new Set(topic.terms.map(normalize))],
}));
const followUps = new Set([
  'tell me more', 'more details', 'can you explain', 'explain more', 'وضح أكثر', 'احكيلي أكثر', 'تفاصيل أكثر',
  'daha fazla bilgi', 'daha ayrıntılı anlat', 'daha detaylı açıklar mısın',
].map(normalize));

const replyLanguages = new Set(['ar', 'en', 'tr']);
const fallback = {
  ar: 'ما عندي جواب موثوق لهالسؤال. اسألني عن طريقة تقديم الشكاوى، الحالات، الإصلاحات، أو صلاحيات المستخدمين.',
  en: 'I don’t have a reliable answer for that question. Ask me about submitting or tracking complaints, repairs, or user roles.',
  tr: 'Bu soru için güvenilir bir yanıtım yok. Şikâyet oluşturma ve takibi, onarımlar veya kullanıcı yetkileri hakkında soru sorabilirsiniz.',
};

function detectLanguage(question, normalized) {
  if (/\p{Script=Arabic}/u.test(question)) return 'ar';
  if (/[çğıöşüÇĞİÖŞÜ]/u.test(question) ||
      /\b(nasil|nedir|sikayet\w*|onarim\w*|giris|yetkiler|raporlar|istatistik\w*|veritabani\w*)\b/.test(normalized)) {
    return 'tr';
  }
  return 'en';
}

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
  if (language !== undefined && !replyLanguages.has(language)) {
    throw new RequestError(400, 'Language must be ar, en, or tr.');
  }
  const normalized = normalize(question);
  const replyLanguage = language ?? detectLanguage(question, normalized);
  const match = matchTopic(normalized, topic);
  return [200, {
    answer: match?.answer[replyLanguage] ?? fallback[replyLanguage],
    language: replyLanguage,
    topic: match?.id ?? null,
    suggestions: [topics[1], topics[2], topics[3], topics[4]]
      .filter(suggestion => suggestion.id !== match?.id).slice(0, 3)
      .map(suggestion => suggestion.prompt[replyLanguage]),
  }];
}
