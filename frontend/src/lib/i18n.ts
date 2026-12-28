import { parseISO } from "date-fns";
import { useChatLanguage } from "./chat-language";
import { date as englishDate, number as englishNumber } from "./format";

export type Catalog = Record<
  string,
  readonly [arabic: string, turkish: string]
>;
type Variables = Record<string, string | number>;

const common: Catalog = {
  Language: ["اللغة", "Dil"],
  Auto: ["تلقائي", "Otomatik"],
  Username: ["اسم المستخدم", "Kullanıcı adı"],
  Email: ["البريد الإلكتروني", "E-posta"],
  "Email address": ["البريد الإلكتروني", "E-posta adresi"],
  Password: ["كلمة المرور", "Parola"],
  "First name": ["الاسم الأول", "Ad"],
  "Last name": ["اسم العائلة", "Soyad"],
  "Date of birth": ["تاريخ الميلاد", "Doğum tarihi"],
  Address: ["العنوان", "Adres"],
  "Phone number": ["رقم الهاتف", "Telefon numarası"],
  "Hire date": ["تاريخ التعيين", "İşe giriş tarihi"],
  Department: ["القسم", "Birim"],
  Specialization: ["التخصص", "Uzmanlık"],
  Position: ["المنصب", "Pozisyon"],
  Description: ["الوصف", "Açıklama"],
  Citizen: ["مواطن", "Vatandaş"],
  Worker: ["عامل ميداني", "Saha çalışanı"],
  Employee: ["موظف بلدية", "Belediye personeli"],
  CITIZEN: ["مواطن", "Vatandaş"],
  WORKER: ["عامل ميداني", "Saha çalışanı"],
  EMPLOYEE: ["موظف بلدية", "Belediye personeli"],
  ELECTRICIAN: ["فني كهرباء", "Elektrik teknisyeni"],
  PLUMBER: ["فني سباكة", "Tesisatçı"],
  "ROAD MAINTENANCE": ["صيانة الطرق", "Yol bakımı"],
  "STREET LIGHT MAINTENANCE": [
    "صيانة إنارة الشوارع",
    "Sokak aydınlatması bakımı",
  ],
  "GARBAGE COLLECTION": ["جمع النفايات", "Çöp toplama"],
  Pending: ["قيد الانتظار", "Beklemede"],
  "In Progress": ["قيد المعالجة", "İşlemde"],
  Resolved: ["تم الحل", "Çözüldü"],
  Closed: ["مغلقة", "Kapatıldı"],
  Rejected: ["مرفوضة", "Reddedildi"],
  Completed: ["مكتمل", "Tamamlandı"],
  Cancelled: ["ملغى", "İptal edildi"],
  Unset: ["غير محدد", "Belirtilmemiş"],
  Unassigned: ["غير مسند", "Atanmamış"],
  None: ["لا يوجد", "Yok"],
  "Select an option": ["اختر خيارًا", "Bir seçenek belirleyin"],
  "This field is required.": ["هذا الحقل مطلوب.", "Bu alan zorunludur."],
  Notifications: ["الإشعارات", "Bildirimler"],
  Cancel: ["إلغاء", "İptal"],
  Back: ["رجوع", "Geri"],
  "Saving…": ["جارٍ الحفظ…", "Kaydediliyor…"],
  "Save changes": ["حفظ التغييرات", "Değişiklikleri kaydet"],
  Save: ["حفظ", "Kaydet"],
  Edit: ["تعديل", "Düzenle"],
  Delete: ["حذف", "Sil"],
  View: ["عرض", "Görüntüle"],
  Actions: ["الإجراءات", "İşlemler"],
  Created: ["تاريخ الإنشاء", "Oluşturulma tarihi"],
  Updated: ["آخر تحديث", "Son güncelleme"],
  Category: ["التصنيف", "Kategori"],
  Categories: ["التصنيفات", "Kategoriler"],
  Status: ["الحالة", "Durum"],
  Complaints: ["الشكاوى", "Şikâyetler"],
  Repairs: ["الإصلاحات", "Onarımlar"],
  "No results": ["ما في نتائج", "Sonuç bulunamadı"],
  "Try changing your filters.": [
    "جرّب تغيير عوامل التصفية.",
    "Filtrelerinizi değiştirmeyi deneyin.",
  ],
  "Loading data": ["جارٍ تحميل البيانات", "Veriler yükleniyor"],
  "403 · Access denied": ["403 · الوصول مرفوض", "403 · Erişim reddedildi"],
  "404 · Page not found": ["404 · الصفحة غير موجودة", "404 · Sayfa bulunamadı"],
  "Could not load this page": ["تعذّر تحميل الصفحة", "Bu sayfa yüklenemedi"],
  "Something went wrong.": ["حصل خطأ.", "Bir sorun oluştu."],
  "Try again": ["حاول مرة ثانية", "Tekrar deneyin"],
  "Go to dashboard": ["الذهاب إلى لوحة التحكم", "Kontrol paneline git"],
  "Search records": ["ابحث في السجلات", "Kayıtlarda ara"],
  "Search records…": ["ابحث في السجلات…", "Kayıtlarda ara…"],
  "Clear filters": ["مسح عوامل التصفية", "Filtreleri temizle"],
  "No records found": ["ما في سجلات مطابقة", "Kayıt bulunamadı"],
  "Try another search or clear your filters.": [
    "جرّب بحثًا آخر أو امسح عوامل التصفية.",
    "Başka bir arama yapın veya filtreleri temizleyin.",
  ],
  "Records will appear here as they are added.": [
    "بتظهر السجلات هون بعد إضافتها.",
    "Kayıtlar eklendikçe burada görünür.",
  ],
  "{count} result": ["{count} نتيجة", "{count} sonuç"],
  "{count} results": ["{count} نتائج", "{count} sonuç"],
  "{count} of {total} results": [
    "{count} من أصل {total} نتيجة",
    "{total} sonuçtan {count} tanesi",
  ],
  Rows: ["الصفوف", "Satırlar"],
  "Rows per page": ["عدد الصفوف في الصفحة", "Sayfa başına satır"],
  "Page {page} of {pages}": [
    "صفحة {page} من {pages}",
    "Sayfa {page} / {pages}",
  ],
  "Previous page": ["الصفحة السابقة", "Önceki sayfa"],
  "Next page": ["الصفحة التالية", "Sonraki sayfa"],
  "Monthly submissions will appear here.": [
    "بتظهر الشكاوى الشهرية هون.",
    "Aylık başvurular burada görünür.",
  ],
  "Monthly complaint counts": ["عدد الشكاوى الشهري", "Aylık şikâyet sayıları"],
  "There are no matching records yet.": [
    "ما في سجلات مطابقة حاليًا.",
    "Henüz eşleşen kayıt yok.",
  ],
  "{name} by group": ["{name} حسب المجموعة", "Gruba göre {name}"],
  "Status counts will appear when records are available.": [
    "بتظهر أعداد الحالات لما تتوفر السجلات.",
    "Kayıtlar olduğunda durum sayıları görünür.",
  ],
  "Status distribution, {total} total": [
    "توزيع الحالات، الإجمالي {total}",
    "Durum dağılımı, toplam {total}",
  ],
  "Total records": ["إجمالي السجلات", "Toplam kayıt"],
  "Switch to dark theme": ["التبديل إلى الوضع الداكن", "Koyu temaya geç"],
  "Switch to light theme": ["التبديل إلى الوضع الفاتح", "Açık temaya geç"],
  "Enter your password": ["أدخل كلمة المرور", "Parolanızı girin"],
  "Hide password": ["إخفاء كلمة المرور", "Parolayı gizle"],
  "Show password": ["إظهار كلمة المرور", "Parolayı göster"],
  "Record not found.": ["السجل غير موجود.", "Kayıt bulunamadı."],
  "Sign in to continue.": [
    "سجّل الدخول للمتابعة.",
    "Devam etmek için giriş yapın.",
  ],
  "Management access is required.": [
    "يلزم حساب إدارة.",
    "Yönetim erişimi gerekli.",
  ],
  "This email is already in use.": [
    "هذا البريد الإلكتروني مستخدم بالفعل.",
    "Bu e-posta adresi zaten kullanılıyor.",
  ],
  "Email or password is incorrect.": [
    "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    "E-posta adresi veya parola yanlış.",
  ],
  "Account profile unavailable.": [
    "الملف الشخصي للحساب غير متاح.",
    "Hesap profili kullanılamıyor.",
  ],
  "This record is outside your workspace.": [
    "هذا السجل خارج مساحة عملك.",
    "Bu kayıt çalışma alanınızın dışında.",
  ],
  "This complaint is outside your workspace.": [
    "هذه الشكوى خارج مساحة عملك.",
    "Bu şikâyet çalışma alanınızın dışında.",
  ],
  "A category with this name already exists.": [
    "في تصنيف موجود بهذا الاسم.",
    "Bu adda bir kategori zaten var.",
  ],
  "Your role cannot write complaints.": [
    "دورك ما بيسمح بإنشاء الشكاوى أو تعديلها.",
    "Rolünüz şikâyet oluşturamaz veya düzenleyemez.",
  ],
  "Only your unassigned pending complaints can be edited.": [
    "بتقدر تعدّل شكاواك قيد الانتظار اللي لسه ما تم إسنادها.",
    "Yalnızca size ait, atanmamış ve bekleyen şikâyetleri düzenleyebilirsiniz.",
  ],
  "Only your unassigned pending complaints can be deleted.": [
    "بتقدر تحذف شكاواك قيد الانتظار اللي لسه ما تم إسنادها.",
    "Yalnızca size ait, atanmamış ve bekleyen şikâyetleri silebilirsiniz.",
  ],
  "You can only update your own repairs.": [
    "بتقدر تعدّل الإصلاحات المسندة إلك فقط.",
    "Yalnızca size atanan onarımları güncelleyebilirsiniz.",
  ],
  "Enter a valid FirstName.": [
    "أدخل اسمًا أول صالحًا.",
    "Geçerli bir ad girin.",
  ],
  "Enter a valid LastName.": [
    "أدخل اسم عائلة صالحًا.",
    "Geçerli bir soyad girin.",
  ],
  "Enter a valid DateOfBirth.": [
    "أدخل تاريخ ميلاد صالحًا.",
    "Geçerli bir doğum tarihi girin.",
  ],
  "Enter a valid Address.": [
    "أدخل عنوانًا صالحًا.",
    "Geçerli bir adres girin.",
  ],
  "Enter a valid PhoneNumber.": [
    "أدخل رقم هاتف صالحًا.",
    "Geçerli bir telefon numarası girin.",
  ],
  "Enter a valid Position.": [
    "أدخل منصبًا صالحًا.",
    "Geçerli bir pozisyon girin.",
  ],
  "Enter a valid HireDate.": [
    "أدخل تاريخ تعيين صالحًا.",
    "Geçerli bir işe giriş tarihi girin.",
  ],
  "Enter a valid Specialization.": [
    "أدخل تخصصًا صالحًا.",
    "Geçerli bir uzmanlık girin.",
  ],
  "Enter a valid Department.": [
    "أدخل قسمًا صالحًا.",
    "Geçerli bir birim girin.",
  ],
  "Enter a valid date.": ["أدخل تاريخًا صالحًا.", "Geçerli bir tarih girin."],
  "Select a valid specialization.": [
    "اختر تخصصًا صالحًا.",
    "Geçerli bir uzmanlık seçin.",
  ],
  "Enter a valid username and email.": [
    "أدخل اسم مستخدم وبريدًا إلكترونيًا صالحين.",
    "Geçerli bir kullanıcı adı ve e-posta adresi girin.",
  ],
  "Use at least eight characters.": [
    "استخدم ثمانية أحرف على الأقل.",
    "En az sekiz karakter kullanın.",
  ],
  "Enter a category name and a description within the field limits.": [
    "أدخل اسم التصنيف ووصفه ضمن الحد المسموح.",
    "Alan sınırlarına uygun bir kategori adı ve açıklaması girin.",
  ],
  "Enter complaint text within the database field limit.": [
    "أدخل نص الشكوى ضمن الحد المسموح.",
    "Şikâyet metnini alan sınırına uygun olarak girin.",
  ],
  "Invalid complaint status.": [
    "حالة الشكوى غير صالحة.",
    "Geçersiz şikâyet durumu.",
  ],
  "Enter a repair description within the database field limit.": [
    "أدخل وصف الإصلاح ضمن الحد المسموح.",
    "Onarım açıklamasını alan sınırına uygun olarak girin.",
  ],
  "Invalid repair status.": [
    "حالة الإصلاح غير صالحة.",
    "Geçersiz onarım durumu.",
  ],
  "Workers can start pending repairs and complete repairs in progress.": [
    "العامل بيقدر يبدأ الإصلاحات قيد الانتظار ويكمّل الإصلاحات قيد التنفيذ.",
    "Saha çalışanları bekleyen onarımları başlatabilir ve işlemdeki onarımları tamamlayabilir.",
  ],
  "Remove or detach linked repairs before deleting this complaint.": [
    "احذف الإصلاحات المرتبطة أو افصلها قبل حذف الشكوى.",
    "Bu şikâyeti silmeden önce bağlantılı onarımları silin veya bağlantılarını kaldırın.",
  ],
  "This category is used by a complaint.": [
    "هذا التصنيف مرتبط بشكوى.",
    "Bu kategori bir şikâyette kullanılıyor.",
  ],
  "You cannot delete your own account.": [
    "ما بتقدر تحذف حسابك الشخصي.",
    "Kendi hesabınızı silemezsiniz.",
  ],
  "This account profile is used by complaints or repairs.": [
    "هذا الحساب مرتبط بشكاوى أو إصلاحات.",
    "Bu hesap şikâyetlerde veya onarımlarda kullanılıyor.",
  ],
  "Enter a non-negative whole number.": [
    "أدخل عددًا صحيحًا صفر أو أكبر.",
    "Sıfır veya daha büyük bir tam sayı girin.",
  ],
  "SmartCity could not continue": [
    "تعذّر متابعة SmartCity",
    "SmartCity devam edemedi",
  ],
  "Reload the application to recover your workspace.": [
    "أعد تحميل التطبيق لاستعادة مساحة العمل.",
    "Çalışma alanınızı kurtarmak için uygulamayı yeniden yükleyin.",
  ],
  "Reload application": ["إعادة تحميل التطبيق", "Uygulamayı yeniden yükle"],
  "SmartCity | Urban Operations Platform": [
    "SmartCity | منصة العمليات البلدية",
    "SmartCity | Kentsel Operasyon Platformu",
  ],
};

const locales = { en: "en-CY", ar: "ar-u-ca-gregory", tr: "tr-TR" } as const;
const formatters = {
  ar: {
    number: new Intl.NumberFormat(locales.ar),
    date: new Intl.DateTimeFormat(locales.ar, { dateStyle: "medium" }),
    dateTime: new Intl.DateTimeFormat(locales.ar, {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  },
  tr: {
    number: new Intl.NumberFormat(locales.tr),
    date: new Intl.DateTimeFormat(locales.tr, { dateStyle: "medium" }),
    dateTime: new Intl.DateTimeFormat(locales.tr, {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  },
};

export function useI18n(catalog?: Catalog) {
  const { preference } = useChatLanguage();
  const language = preference === "auto" ? "en" : preference;
  const locale = locales[language];
  const number =
    language === "en" ? englishNumber : formatters[language].number.format;

  function t(source: string, variables?: Variables) {
    const shared = Object.hasOwn(common, source) ? common[source] : undefined;
    const pair =
      catalog && Object.hasOwn(catalog, source) ? catalog[source] : shared;
    const text =
      language === "en" || !pair ? source : pair[language === "ar" ? 0 : 1];
    return variables
      ? text.replace(/\{(\w+)\}/g, (token, key: string) => {
          if (!Object.hasOwn(variables, key)) return token;
          const value = variables[key];
          return typeof value === "number" ? number(value) : value;
        })
      : text;
  }

  function date(value: string | null | undefined, detailed = false) {
    if (language === "en") return englishDate(value, detailed);
    if (!value) return "—";
    const formatter = detailed
      ? formatters[language].dateTime
      : formatters[language].date;
    return formatter.format(parseISO(value));
  }

  return {
    t,
    date,
    number,
    language,
    locale,
    direction: language === "ar" ? ("rtl" as const) : ("ltr" as const),
  };
}
