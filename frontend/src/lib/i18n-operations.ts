import type { Catalog } from "./i18n";

export const operationsCatalog = {
  ID: ["المعرّف", "Kimlik"],
  Complaint: ["الشكوى", "Şikâyet"],
  "Managing employee": ["الموظف المسؤول", "Sorumlu personel"],
  "Assigned Complaints": ["الشكاوى المسندة", "Atanan şikâyetler"],
  "My Complaints": ["شكاواي", "Şikâyetlerim"],
  "Review municipal complaints, classifications, and progress.": [
    "راجع الشكاوى البلدية وتصنيفاتها وتقدّم معالجتها.",
    "Belediye şikâyetlerini, kategorilerini ve ilerleyişini inceleyin.",
  ],
  "New complaint": ["شكوى جديدة", "Yeni şikâyet"],
  "Submit complaint": ["تقديم شكوى", "Şikâyet gönder"],
  "All statuses": ["كل الحالات", "Tüm durumlar"],
  "All categories": ["كل التصنيفات", "Tüm kategoriler"],
  "All workers": ["كل العاملين", "Tüm saha çalışanları"],
  "All managing employees": ["كل الموظفين المسؤولين", "Tüm sorumlu personel"],
  From: ["من تاريخ", "Başlangıç"],
  To: ["إلى تاريخ", "Bitiş"],
  "This complaint is locked": ["هذه الشكوى مقفلة", "Bu şikâyet kilitli"],
  "Citizens can edit their own unassigned pending complaints.": [
    "يمكن للمواطنين تعديل شكاواهم التي لا تزال قيد الانتظار ولم تُسند بعد.",
    "Vatandaşlar yalnızca kendilerine ait, henüz atanmamış ve beklemedeki şikâyetleri düzenleyebilir.",
  ],
  "Complaint updated": ["تم تحديث الشكوى", "Şikâyet güncellendi"],
  "Complaint submitted": ["تم تقديم الشكوى", "Şikâyet gönderildi"],
  "Complaint text": ["نص الشكوى", "Şikâyet metni"],
  "Assigned worker": ["العامل المكلّف", "Atanan saha çalışanı"],
  "Edit complaint": ["تعديل الشكوى", "Şikâyeti düzenle"],
  "Submit a complaint": ["قدّم شكوى", "Şikâyet gönder"],
  "Describe the issue and select any relevant categories.": [
    "صِف المشكلة واختر التصنيفات المناسبة.",
    "Sorunu açıklayın ve ilgili kategorileri seçin.",
  ],
  "Complaint information": ["معلومات الشكوى", "Şikâyet bilgileri"],
  "Remove {category}": ["إزالة {category}", "{category} kategorisini kaldır"],
  "Add category": ["إضافة تصنيف", "Kategori ekle"],
  "Select a category": ["اختر تصنيفًا", "Kategori seçin"],
  "Complaint deleted": ["تم حذف الشكوى", "Şikâyet silindi"],
  "Complaint details and repair progress": [
    "تفاصيل الشكوى وتقدّم الإصلاحات",
    "Şikâyet ayrıntıları ve onarım ilerleyişi",
  ],
  "Add repair": ["إضافة إصلاح", "Onarım ekle"],
  "Delete complaint": ["حذف الشكوى", "Şikâyeti sil"],
  "Delete complaint?": ["هل تريد حذف الشكوى؟", "Şikâyet silinsin mi?"],
  "Its category associations will also be removed.": [
    "ستُزال أيضًا روابطها بالتصنيفات.",
    "Kategori bağlantıları da kaldırılacak.",
  ],
  "Complaint details": ["تفاصيل الشكوى", "Şikâyet ayrıntıları"],
  "Repair progress": ["تقدّم الإصلاحات", "Onarım ilerleyişi"],
  Repair: ["الإصلاح", "Onarım"],
  Unlinked: ["غير مرتبط", "Bağlantısız"],
  Linked: ["مرتبط", "Bağlantılı"],
  "My Repairs": ["إصلاحاتي", "Onarımlarım"],
  "Track repair records, worker assignments, and field progress.": [
    "تابع سجلات الإصلاحات وتكليفات العاملين وتقدّم العمل الميداني.",
    "Onarım kayıtlarını, çalışan atamalarını ve sahadaki ilerlemeyi takip edin.",
  ],
  "New repair": ["إصلاح جديد", "Yeni onarım"],
  "Complaint link": ["الارتباط بشكوى", "Şikâyet bağlantısı"],
  "Repair updated": ["تم تحديث الإصلاح", "Onarım güncellendi"],
  "Repair created": ["تم إنشاء الإصلاح", "Onarım oluşturuldu"],
  "Repair description": ["وصف الإصلاح", "Onarım açıklaması"],
  "Associated complaint": ["الشكوى المرتبطة", "İlgili şikâyet"],
  "Edit repair": ["تعديل الإصلاح", "Onarımı düzenle"],
  "Create repair": ["إنشاء إصلاح", "Onarım oluştur"],
  "Record the work and track its status independently of the complaint.": [
    "سجّل العمل وتابع حالته بصورة مستقلة عن الشكوى.",
    "Yapılan işi kaydedin ve durumunu şikâyetten bağımsız takip edin.",
  ],
  "Repair information": ["معلومات الإصلاح", "Onarım bilgileri"],
  "Repair deleted": ["تم حذف الإصلاح", "Onarım silindi"],
  "Repair details and assignment": [
    "تفاصيل الإصلاح والتكليف",
    "Onarım ayrıntıları ve ataması",
  ],
  "Delete repair": ["حذف الإصلاح", "Onarımı sil"],
  "Delete repair?": ["هل تريد حذف الإصلاح؟", "Onarım silinsin mi?"],
  "The repair record will be removed.": [
    "سيُحذف سجل الإصلاح.",
    "Onarım kaydı kaldırılacak.",
  ],
  "Repair details": ["تفاصيل الإصلاح", "Onarım ayrıntıları"],
  "Complaints per category": [
    "الشكاوى حسب التصنيف",
    "Kategoriye göre şikâyetler",
  ],
  "Distinct complaints linked to each category. A complaint may appear in multiple categories.":
    [
      "عدد الشكاوى المختلفة المرتبطة بكل تصنيف. قد تظهر الشكوى في أكثر من تصنيف.",
      "Her kategoriye bağlanan farklı şikâyetler. Bir şikâyet birden fazla kategoride yer alabilir.",
    ],
  "Complaint status distribution": [
    "توزيع حالات الشكاوى",
    "Şikâyet durumlarının dağılımı",
  ],
  "Count and share of all complaints by status.": [
    "عدد الشكاوى ونسبتها حسب الحالة.",
    "Duruma göre tüm şikâyetlerin sayısı ve oranı.",
  ],
  "Completed repairs per worker": [
    "الإصلاحات المكتملة لكل عامل",
    "Çalışan başına tamamlanan onarımlar",
  ],
  "Completed repairs credited to the worker on each repair.": [
    "تُحتسب الإصلاحات المكتملة للعامل المسند إليه كل إصلاح.",
    "Tamamlanan onarımlar, kayıtta atanan çalışana yazılır.",
  ],
  "Workers above average complaint load": [
    "العاملون الذين يتجاوزون متوسط الشكاوى المسندة",
    "Ortalamanın üzerinde şikâyet atanan çalışanlar",
  ],
  "Workers above the mean assigned complaint count. The mean includes workers with zero assignments.":
    [
      "العاملون الذين تجاوز عدد شكاواهم المسندة المتوسط. يشمل المتوسط العاملين الذين لم تُسند إليهم أي شكوى.",
      "Atanan şikâyet sayısı ortalamanın üzerinde olan çalışanlar. Ataması olmayan çalışanlar da ortalamaya dahildir.",
    ],
  "Complaints per managing employee": [
    "الشكاوى لكل موظف مسؤول",
    "Sorumlu personel başına şikâyetler",
  ],
  "Complaints grouped by the managing employee on each record.": [
    "الشكاوى مجمّعة حسب الموظف المسؤول في كل سجل.",
    "Şikâyetler, her kayıttaki sorumlu personele göre gruplandırılır.",
  ],
  "Complaints per citizen": ["الشكاوى لكل مواطن", "Vatandaş başına şikâyetler"],
  "Submission counts for citizen profiles.": [
    "عدد الشكاوى المقدّمة لكل حساب مواطن.",
    "Vatandaş profillerinin gönderdiği şikâyet sayıları.",
  ],
  "No records meet this query’s criteria.": [
    "لا توجد سجلات تطابق معايير هذا الاستعلام.",
    "Bu sorgunun ölçütlerine uyan kayıt yok.",
  ],
  Name: ["الاسم", "Ad"],
  Count: ["العدد", "Sayı"],
  Share: ["النسبة", "Oran"],
  "{label} share": ["نسبة {label}", "{label} oranı"],
  "Workers above open repair threshold": [
    "العاملون الذين تجاوزوا حدّ الإصلاحات المفتوحة",
    "Açık onarım eşiğini aşan çalışanlar",
  ],
  "Only repairs marked Pending or In Progress count toward the threshold.": [
    "لا تُحتسب ضمن الحدّ إلا الإصلاحات قيد الانتظار أو قيد المعالجة.",
    "Eşik hesabına yalnızca Beklemede veya İşlemde olan onarımlar katılır.",
  ],
  "More than this many open repairs": [
    "أكثر من هذا العدد من الإصلاحات المفتوحة",
    "Bu sayıdan fazla açık onarım",
  ],
  "Management Analytics": ["تحليلات الإدارة", "Yönetim analizleri"],
  "Review seven measures of complaint volume, repair progress, and municipal workload.":
    [
      "راجع سبعة مؤشرات لحجم الشكاوى وتقدّم الإصلاحات وعبء العمل البلدي.",
      "Şikâyet hacmi, onarım ilerleyişi ve belediye iş yüküyle ilgili yedi ölçümü inceleyin.",
    ],
} satisfies Catalog;
