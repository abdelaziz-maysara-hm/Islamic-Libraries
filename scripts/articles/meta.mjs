export const ARTICLE_DATE = '2026-12-12';
export const ARTICLE_DATE_LABEL = '12 ديسمبر 2026';

export const CATEGORIES = [
  { id: 'quran', label: 'القرآن وعلومه والتفسير', eyebrow: 'القرآن وعلومه' },
  { id: 'aqeedah', label: 'العقيدة', eyebrow: 'العقيدة' },
  { id: 'fiqh', label: 'الفقه والعبادات', eyebrow: 'الفقه والعبادات' },
  { id: 'hadith', label: 'الحديث والسنة', eyebrow: 'الحديث والسنة' },
  { id: 'seerah', label: 'السيرة والتاريخ', eyebrow: 'السيرة والتاريخ' },
  { id: 'adab', label: 'الأذكار والآداب والتزكية', eyebrow: 'الآداب والتزكية' },
  { id: 'family', label: 'الأسرة والمجتمع', eyebrow: 'الأسرة والمجتمع' },
  { id: 'terms', label: 'المصطلحات الشرعية', eyebrow: 'المصطلحات الشرعية' },
];

export const CATEGORY_BY_ID = new Map(CATEGORIES.map((category) => [category.id, category]));

export const LEGACY_SECTION_CATEGORY = {
  'articles-quran': 'quran',
  'articles-prayer': 'fiqh',
  'articles-seasons': 'fiqh',
  'articles-wealth': 'fiqh',
  'articles-faith': 'adab',
  'articles-family': 'family',
};

export const LEGACY_CATEGORY_OVERRIDE = {
  'six-pillars-of-iman': 'aqeedah',
  'five-pillars-of-islam': 'aqeedah',
};

export const SURAH_NAMES = [
  null,
  'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
  'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه',
  'الأنبياء', 'الحج', 'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم',
  'لقمان', 'السجدة', 'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر',
  'فصلت', 'الشورى', 'الزخرف', 'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق',
  'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة',
  'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج',
  'نوح', 'الجن', 'المزمل', 'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'النبأ', 'النازعات', 'عبس',
  'التكوير', 'الانفطار', 'المطففين', 'الانشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد',
  'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الزلزلة', 'العاديات',
  'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر',
  'المسد', 'الإخلاص', 'الفلق', 'الناس',
];

export const DISPUTED_REVELATION = new Set([13, 22, 55, 76, 83, 98, 99]);

export function revelationLabel(type) {
  if (type === 'Medinan') return 'مدنية';
  if (type === 'Meccan') return 'مكية';
  throw new Error(`Unknown revelation type: ${type}`);
}

export function categoryLabel(id) {
  const category = CATEGORY_BY_ID.get(id);
  if (!category) throw new Error(`Unknown article category: ${id}`);
  return category.label;
}
