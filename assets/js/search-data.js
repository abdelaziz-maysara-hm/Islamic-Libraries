// Curated site-wide pages and topics. Individual books and fatwas are in the generated search catalog.
window.SITE_INDEX = [
  // ---- Quran ----
  { type: "القرآن الكريم", title: "تصفح القرآن الكريم كاملاً (نص + تفسير ميسّر + استماع)", tags: ["قرآن", "تفسير", "استماع", "تلاوة", "بحث في القرآن"], url: "quran.html" },

  // ---- Books: Fiqh ----
  { type: "قسم - فقه", title: "فروع الفقه الإسلامي", tags: ["فقه السنة - سيد سابق", "فقه السنة", "فقه", "عبادات", "المغني - ابن قدامة", "المغني", "مقارن", "حنبلي", "بداية المجتهد - ابن رشد", "بداية المجتهد"], url: "books-fiqh.html" },
  { type: "فرع فقه", title: "الطهارة والصلاة", tags: ["فقه", "طهارة", "صلاة", "وضوء"], url: "fiqh/taharah-salah.html" },
  { type: "فرع فقه", title: "الزكاة والصيام", tags: ["فقه", "زكاة", "صيام", "رمضان"], url: "fiqh/zakah-siyam.html" },
  { type: "فرع فقه", title: "الحج والمناسك", tags: ["فقه", "حج", "عمرة", "مناسك"], url: "fiqh/hajj-manasik.html" },
  { type: "فرع فقه", title: "المعاملات المالية", tags: ["فقه", "بيوع", "ربا", "معاملات"], url: "fiqh/muamalat.html" },
  { type: "فرع فقه", title: "الأسرة والمواريث", tags: ["فقه", "زواج", "طلاق", "ميراث"], url: "fiqh/usra-mirath.html" },
  { type: "فرع فقه", title: "الجنائز وأحكام الموت", tags: ["فقه", "جنازة", "تغسيل", "دفن"], url: "fiqh/janaiz.html" },
  { type: "فرع فقه", title: "الأيمان والنذور", tags: ["فقه", "يمين", "نذر", "كفارة"], url: "fiqh/ayman-nudhur.html" },
  { type: "فرع فقه", title: "الأطعمة والأشربة", tags: ["فقه", "أطعمة", "ذبائح", "حلال", "حرام"], url: "fiqh/atima-ashriba.html" },
  { type: "فرع فقه", title: "القضاء والشهادات", tags: ["فقه", "قضاء", "شهادة", "حقوق"], url: "fiqh/qada-shahadat.html" },
  { type: "فرع فقه", title: "الجهاد والسير", tags: ["فقه", "جهاد", "سير", "علاقات دولية"], url: "fiqh/jihad-siyar.html" },
  { type: "فرع فقه", title: "الوقف والوصايا", tags: ["فقه", "وقف", "وصية"], url: "fiqh/waqf-wasaya.html" },
  { type: "فرع فقه", title: "الحدود والتعزيرات", tags: ["فقه", "حدود", "تعزير", "عقوبات"], url: "fiqh/hudud-taazir.html" },
  { type: "فرع فقه", title: "اللباس والزينة", tags: ["فقه", "لباس", "زينة", "حجاب"], url: "fiqh/libas-zinah.html" },

  // ---- Books: Seerah ----
  { type: "قسم - سيرة", title: "فروع السيرة النبوية", tags: ["الرحيق المختوم - المباركفوري", "الرحيق المختوم", "سيرة", "السيرة النبوية", "السيرة النبوية - ابن هشام", "فقه السيرة - الغزالي", "فقه السيرة", "فقه"], url: "books-seerah.html" },

  // ---- Books: Tafsir ----
  { type: "قسم - تفسير", title: "فروع علم التفسير", tags: ["تفسير ابن كثير", "تفسير", "قرآن", "تفسير السعدي", "في ظلال القرآن - سيد قطب", "في ظلال القرآن"], url: "books-tafsir.html" },

  // ---- Books: Hadith ----
  { type: "قسم - حديث", title: "فروع علم الحديث", tags: ["صحيح البخاري", "حديث", "صحاح", "صحيح مسلم", "رياض الصالحين - النووي", "رياض الصالحين", "أخلاق"], url: "books-hadith.html" },

  // ---- Books: Aqeedah ----
  { type: "قسم - عقيدة", title: "فروع العقيدة الإسلامية", tags: ["العقيدة الطحاوية", "عقيدة", "شرح أصول الإيمان"], url: "books-aqeedah.html" },

  // ---- Books: Adhkar ----
  { type: "قسم - أذكار", title: "فروع الأذكار والأدعية", tags: ["حصن المسلم", "أذكار", "أدعية", "الأذكار - النووي", "الأذكار"], url: "books-adhkar.html" },

  // ---- Videos ----
  { type: "فيديو - تفسير", title: "دروس في التفسير", tags: ["تفسير", "فيديو"], url: "videos-tafsir.html" },
  { type: "فيديو - فقه", title: "شرح أحكام الصلاة", tags: ["فقه", "صلاة", "فيديو"], url: "videos-fiqh.html" },
  { type: "فيديو - سيرة", title: "دروس في السيرة النبوية", tags: ["سيرة", "فيديو"], url: "videos-seerah.html" },
  { type: "فيديو - عقيدة", title: "شرح نواقض الإسلام", tags: ["عقيدة", "فيديو"], url: "videos-aqeedah.html" },
  { type: "فيديو - تفسير", title: "تفسير سورة الفاتحة", tags: ["الفاتحة", "الشعراوي", "فيديو"], url: "videos-tafsir.html#al-fatihah-ash-sharawi" },
  { type: "فيديو - تفسير", title: "تفسير سورة الإخلاص", tags: ["الإخلاص", "الشعراوي", "فيديو"], url: "videos-tafsir.html#al-ikhlas-ash-sharawi" },
  { type: "فيديو - فقه", title: "تربية الأبناء على الصلاة", tags: ["الصلاة", "الأبناء", "ابن باز", "فيديو"], url: "videos-fiqh.html#teaching-children-prayer" },
  { type: "فيديو - فقه", title: "فضل صيام الأيام البيض", tags: ["الصيام", "الأيام البيض", "ابن باز", "فيديو"], url: "videos-fiqh.html#white-days-fasting" },
  { type: "فيديو - سيرة", title: "فقه السيرة النبوية: مقدمة في أهمية دراسة السيرة", tags: ["السيرة", "مقدمة", "البوطي", "فيديو"], url: "videos-seerah.html#intro-fiqh-seerah" },

  // ---- Fatawa ----
  { type: "فتوى - عبادات", title: "حكم الجمع بين الصلاتين للمسافر", tags: ["فتوى", "صلاة", "سفر"], url: "fatawa.html#f-safar" },
  { type: "فتوى - عبادات", title: "حكم صيام من نسي النية", tags: ["فتوى", "صيام"], url: "fatawa.html#f-siyam" },
  { type: "فتوى - معاملات", title: "حكم العمل في شركات الفوائد البنكية", tags: ["فتوى", "معاملات", "ربا"], url: "fatawa.html#f-riba" },
  { type: "فتوى - أسرة", title: "حقوق الزوجة في الإسلام", tags: ["فتوى", "أسرة", "زواج"], url: "fatawa.html#f-zawaj" },

  { type: "أداة", title: "حاسبة الزكاة", tags: ["أدوات", "زكاة", "حاسبة"], url: "tools.html" },
  { type: "أداة", title: "محول التاريخ الهجري", tags: ["أدوات", "هجري", "تاريخ", "تحويل"], url: "tools.html" },
  { type: "قاموس", title: "قاموس المصطلحات الإسلامية", tags: ["قاموس", "مصطلحات"], url: "glossary.html" },
  { type: "فرع سيرة", title: "الخط الزمني التفاعلي للسيرة", tags: ["سيرة", "خط زمني", "تايم لاين"], url: "seerah/timeline.html" },
  { type: "قسم - تطبيقات", title: "تطبيقات القرآن والأذكار", tags: ["تطبيق", "حصن المسلم", "قرآن كريم", "أذكار"], url: "apps.html#sec-quran-apps" },
  { type: "قسم - تطبيقات", title: "تطبيقات مواقيت الصلاة والقبلة", tags: ["تطبيق", "مواقيت الصلاة", "الصلاة والقبلة"], url: "apps.html#sec-prayer-apps" },
  { type: "قسم - تطبيقات", title: "تطبيقات التعلم والحفظ", tags: ["تطبيق", "التعلم والحفظ"], url: "apps.html#sec-learn-apps" },
  { type: "قسم - تطبيقات", title: "تطبيقات الأدوات والحاسبات", tags: ["تطبيق", "الأدوات والحاسبات"], url: "apps.html#sec-tools-apps" },
  { type: "قسم - تطبيقات", title: "تطبيقات الاستماع والمحتوى", tags: ["تطبيق", "الاستماع والمحتوى"], url: "apps.html#sec-media-apps" },
  { type: "تطبيق", title: "Itabah — رفيق المسلم", tags: ["إتابة", "Itabah"], url: "apps.html#itabah" },
  { type: "تطبيق", title: "Muslim Pro", tags: ["مسلم برو"], url: "apps.html#muslim-pro" },
  { type: "تطبيق", title: "Quran Majeed", tags: ["قرآن مجيد"], url: "apps.html#quran-majeed" },
  { type: "تطبيق", title: "أنا مسلم", tags: [], url: "apps.html#ana-muslim" },
  { type: "تطبيق", title: "أذكار (Athkar)", tags: ["Athkar"], url: "apps.html#athkar" },
  { type: "تطبيق", title: "أذكار المسلم", tags: [], url: "apps.html#athkar-almuslim" },
  { type: "تطبيق", title: "الشامل: قرآن وصلاة وأذان", tags: [], url: "apps.html#alshamel" },
  { type: "تطبيق", title: "Athan by IslamicFinder", tags: ["Athan", "IslamicFinder", "أذان إسلامك فايندر"], url: "apps.html#athan-islamicfinder" },
  { type: "تطبيق", title: "Athan Pro", tags: ["أذان برو"], url: "apps.html#athan-pro" },
  { type: "تطبيق", title: "Qibla Finder — IslamicFinder", tags: ["اتجاه القبلة"], url: "apps.html#qibla-finder" },
  { type: "تطبيق", title: "صلاة لانشر", tags: ["Salah Launcher", "شاشة سامسونج"], url: "apps.html#salah-launcher" },
  { type: "تطبيق", title: "Tarteel — حفظ القرآن بالذكاء الاصطناعي", tags: ["ترتيل", "Tarteel"], url: "apps.html#tarteel" },
  { type: "تطبيق", title: "تدبر — القرآن الكريم", tags: [], url: "apps.html#tadabbur" },
  { type: "تطبيق", title: "رفيق المسلم", tags: [], url: "apps.html#rafeeq-almuslim" },
  { type: "تطبيق وأداة", title: "حاسبة الزكاة الذكية", tags: [], url: "apps.html#zakat-calculator" },
  { type: "تطبيق وأداة", title: "تقويم أم القرى الهجري", tags: ["مواعيد هجرية"], url: "apps.html#umm-alqura-calendar" },
  { type: "تطبيق", title: "Sunnah | سنة", tags: ["حديث", "Sunnah"], url: "apps.html#sunnah" },
  { type: "تطبيق", title: "Nafs (نفس)", tags: ["Nafs", "نفس", "حجب المحتوى"], url: "apps.html#nafs-app" },
  { type: "تطبيق", title: "إذاعة القرآن الكريم", tags: [], url: "apps.html#quran-radio" },
  { type: "تطبيق", title: "خطب ومحاضرات إسلامية", tags: [], url: "apps.html#islamic-lectures" },
  { type: "تطبيق", title: "قصص الأنبياء للأطفال", tags: ["قصص الأنبياء"], url: "apps.html#prophets-stories" },

  // ---- Seerah sub-branches ----
  { type: "قسم - سيرة", title: "قبل البعثة والنشأة", tags: ["سيرة", "نسب", "نشأة", "نور اليقين في سيرة سيد المرسلين - الخضري بك", "نور اليقين في سيرة سيد المرسلين", "النبي"], url: "seerah/before-prophethood.html" },
  { type: "فرع سيرة", title: "الدعوة والهجرة", tags: ["سيرة", "هجرة", "دعوة"], url: "seerah/dawah-hijra.html" },
  { type: "قسم - سيرة", title: "الغزوات والمعارك", tags: ["سيرة", "غزوات", "بدر", "أحد", "زاد المعاد في هدي خير العباد - ابن القيم", "زاد المعاد في هدي خير العباد", "فقه السيرة", "ابن القيم", "المغازي - الواقدي", "المغازي"], url: "seerah/ghazawat.html" },
  { type: "قسم - سيرة", title: "شمائل النبي وأخلاقه", tags: ["سيرة", "شمائل", "أخلاق", "شمائل الرسول ودلائل نبوته - ابن كثير", "شمائل الرسول ودلائل نبوته", "ابن كثير"], url: "seerah/shamail.html" },

  // ---- Tafsir sub-branches ----
  { type: "قسم - تفسير", title: "علوم القرآن", tags: ["تفسير", "علوم القرآن", "أسباب النزول", "الإتقان في علوم القرآن - السيوطي", "الإتقان في علوم القرآن", "السيوطي"], url: "tafsir/quran-sciences.html" },
  { type: "قسم - تفسير", title: "تفسير جزء عم", tags: ["تفسير", "جزء عم", "قصار السور", "التفسير الميسر - مجمع الملك فهد", "التفسير الميسر", "ميسر"], url: "tafsir/juz-amma.html" },
  { type: "قسم - تفسير", title: "التفسير الموضوعي", tags: ["تفسير", "موضوعي", "التفسير الموضوعي لسور القرآن - مصطفى مسلم", "التفسير الموضوعي لسور القرآن", "نحو تفسير موضوعي"], url: "tafsir/thematic-tafsir.html" },

  // ---- Hadith sub-branches ----
  { type: "قسم - حديث", title: "علوم الحديث (المصطلح)", tags: ["حديث", "مصطلح", "صحيح", "ضعيف", "الباعث الحثيث شرح علوم الحديث - أحمد شاكر", "الباعث الحثيث شرح علوم الحديث", "ابن كثير", "منهج النقد في علوم الحديث - نور الدين عتر", "منهج النقد في علوم الحديث", "نقد"], url: "hadith/hadith-sciences.html" },
  { type: "قسم - حديث", title: "الكتب الستة", tags: ["حديث", "بخاري", "مسلم", "الكتب الستة", "سنن النسائي", "صحاح", "سنن ابن ماجه"], url: "hadith/sihah-sittah.html" },
  { type: "قسم - حديث", title: "الأربعين النووية", tags: ["حديث", "الأربعين", "النووي", "جامع العلوم والحكم - ابن رجب الحنبلي", "جامع العلوم والحكم", "شرح"], url: "hadith/arbaeen.html" },
  { type: "قسم - حديث", title: "أحاديث الآداب والأخلاق", tags: ["حديث", "آداب", "أخلاق", "الأدب المفرد - البخاري", "الأدب المفرد", "البخاري", "الآداب الشرعية - ابن مفلح", "الآداب الشرعية", "مكارم الأخلاق - الخرائطي", "مكارم الأخلاق"], url: "hadith/hadith-akhlaq.html" },

  // ---- Aqeedah sub-branches ----
  { type: "قسم - عقيدة", title: "توحيد الألوهية والربوبية", tags: ["عقيدة", "توحيد", "القواعد المثلى في أسماء الله وصفاته - ابن عثيمين", "القواعد المثلى في أسماء الله وصفاته", "أسماء وصفات", "شرح أصول الإيمان - ابن عثيمين", "شرح أصول الإيمان", "ابن عثيمين"], url: "aqeedah/tawheed.html" },
  { type: "قسم - عقيدة", title: "الإيمان بالغيب", tags: ["عقيدة", "ملائكة", "جن", "يوم آخر", "عالم الجن والشياطين - عمر الأشقر", "عالم الجن والشياطين", "شياطين", "القيامة الصغرى - عمر الأشقر", "القيامة الصغرى", "قيامة"], url: "aqeedah/ghayb.html" },
  { type: "قسم - عقيدة", title: "نواقض الإسلام", tags: ["عقيدة", "نواقض", "نواقض الإسلام - محمد بن عبد الوهاب", "نواقض الإسلام", "ردة"], url: "aqeedah/nawaqid.html" },

  // ---- Adhkar sub-branches ----
  { type: "قسم - أذكار", title: "أذكار الصباح والمساء", tags: ["أذكار", "صباح", "مساء", "الوابل الصيب من الكلم الطيب - ابن القيم", "الوابل الصيب من الكلم الطيب", "دعاء", "ابن القيم"], url: "adhkar/morning-evening.html" },
  { type: "فرع أذكار", title: "أدعية القرآن والسنة", tags: ["أذكار", "أدعية", "قرآن"], url: "adhkar/quran-sunnah-duas.html" },
  { type: "قسم - أذكار", title: "أذكار المناسبات", tags: ["أذكار", "سفر", "مرض", "مناسبات", "الكلم الطيب - ابن تيمية", "الكلم الطيب", "أدعية", "ابن تيمية", "عمل اليوم والليلة - ابن السني", "عمل اليوم والليلة", "يوم وليلة"], url: "adhkar/occasions-duas.html" },

  // ---- Articles & site pages ----
  { type: "مقالات", title: "كل المقالات", tags: ["مقالات", "مقال"], url: "articles.html" },
  { type: "فهرس مقالات", title: "مقالات القرآن وعلومه والتفسير", tags: ["مقالات", "تفسير", "علوم القرآن"], url: "articles/topics/quran.html" },
  { type: "فهرس مقالات", title: "مقالات العقيدة", tags: ["مقالات", "عقيدة", "توحيد"], url: "articles/topics/aqeedah.html" },
  { type: "فهرس مقالات", title: "مقالات الفقه والعبادات", tags: ["مقالات", "فقه", "عبادات"], url: "articles/topics/fiqh.html" },
  { type: "فهرس مقالات", title: "مقالات الحديث والسنة", tags: ["مقالات", "حديث", "سنة"], url: "articles/topics/hadith.html" },
  { type: "فهرس مقالات", title: "مقالات السيرة والتاريخ", tags: ["مقالات", "سيرة"], url: "articles/topics/seerah.html" },
  { type: "فهرس مقالات", title: "مقالات الأذكار والآداب والتزكية", tags: ["مقالات", "أذكار", "آداب"], url: "articles/topics/adab.html" },
  { type: "فهرس مقالات", title: "مقالات الأسرة والمجتمع", tags: ["مقالات", "أسرة"], url: "articles/topics/family.html" },
  { type: "مقال", title: "كيف تبدأ حفظ القرآن الكريم؟ خطة عملية للمبتدئين", tags: ["حفظ", "حفظ القرآن", "مراجعة", "مبتدئين"], url: "articles/how-to-start-memorizing-quran.html" },
  { type: "مقال", title: "أحكام النون الساكنة والتنوين للمبتدئين", tags: ["تجويد", "نون ساكنة", "تنوين", "إظهار", "إدغام", "إقلاب", "إخفاء"], url: "articles/noon-sakinah-tanween-rules.html" },
  { type: "مقال", title: "فضائل سورة الملك وآية الكرسي وآخر البقرة — ما صحّ منها", tags: ["فضائل", "آية الكرسي", "سورة الملك", "خواتيم البقرة", "تبارك"], url: "articles/virtues-ayat-al-kursi-al-baqarah-al-mulk.html" },
  { type: "مقال", title: "كيف تستعد لرمضان قبل شهرين؟", tags: ["رمضان", "شعبان", "صيام", "استعداد"], url: "articles/prepare-for-ramadan-two-months-before.html" },
  { type: "مقال", title: "تعليم طفلك القرآن في البيت — خطوات عملية", tags: ["أطفال", "تربية", "تحفيظ", "أسرة"], url: "articles/teach-your-child-quran-at-home.html" },
  { type: "مقال", title: "أحكام الميم الساكنة والمدود للمبتدئين", tags: ["تجويد", "ميم ساكنة", "إخفاء شفوي", "إدغام شفوي", "إظهار شفوي", "مدود", "مد"], url: "articles/meem-sakinah-and-madd-rules.html" },
  { type: "مقال", title: "فضل سورة الكهف يوم الجمعة: ما صح وما لم يصح", tags: ["سورة الكهف", "الكهف", "الجمعة", "فضائل", "الدجال"], url: "articles/surat-al-kahf-friday-authentic-virtues.html" },
  { type: "مقال", title: "كيف تحافظ على حفظك ولا تنسى القرآن؟", tags: ["مراجعة", "حفظ القرآن", "تثبيت الحفظ", "نسيان", "متشابهات"], url: "articles/how-to-keep-quran-memorization.html" },
  { type: "مقال", title: "حساب زكاة المال خطوة بخطوة (مع مثال بالجنيه المصري)", tags: ["زكاة", "زكاة المال", "نصاب", "حاسبة الزكاة", "ذهب"], url: "articles/how-to-calculate-zakat-al-mal-egypt.html" },
  { type: "مقال", title: "ختمة القرآن في شهر: جداول جاهزة", tags: ["ختمة", "ختم القرآن", "جدول", "رمضان", "ورد يومي"], url: "articles/quran-khatma-in-a-month-schedules.html" },
  { type: "مقال", title: "فضل الصلاة على النبي ﷺ وصيغها الصحيحة", tags: ["الصلاة على النبي", "الصلاة الإبراهيمية", "يوم الجمعة", "الوسيلة", "أذكار"], url: "articles/salat-ala-an-nabi-virtues-and-forms.html" },
  { type: "مقال", title: "آداب تلاوة القرآن الكريم", tags: ["آداب التلاوة", "تلاوة القرآن", "ترتيل", "المصحف", "سجود التلاوة"], url: "articles/quran-recitation-etiquette.html" },
  { type: "مقال", title: "كيف تخشع في صلاتك؟ خطوات عملية", tags: ["الخشوع", "الصلاة", "السرحان في الصلاة", "الوسوسة", "الطمأنينة"], url: "articles/how-to-achieve-khushu-in-salah.html" },
  { type: "مقال", title: "فضل قيام الليل وكيف تبدأ", tags: ["قيام الليل", "التهجد", "الوتر", "الثلث الأخير", "صلاة الليل"], url: "articles/qiyam-al-layl-virtues-how-to-start.html" },
  { type: "مقال", title: "آداب الدعاء وأوقات الإجابة", tags: ["الدعاء", "أوقات الإجابة", "آداب الدعاء", "موانع الإجابة", "أدعية"], url: "articles/dua-etiquette-and-times-of-acceptance.html" },
  { type: "مقال", title: "صيام التطوع: الست من شوال والاثنين والخميس وعرفة وعاشوراء", tags: ["صيام التطوع", "الست من شوال", "الاثنين والخميس", "الأيام البيض", "عرفة", "عاشوراء"], url: "articles/voluntary-fasting-days-shawwal-monday-thursday.html" },
  { type: "مقال", title: "أحكام الصيام للمبتدئين", tags: ["أحكام الصيام", "رمضان", "مفطرات الصيام", "السحور", "القضاء", "الفدية"], url: "articles/fasting-rules-for-beginners.html" },
  { type: "مقال", title: "فضل العشر الأوائل من ذي الحجة", tags: ["عشر ذي الحجة", "يوم عرفة", "الأضحية", "التكبير", "عيد الأضحى", "أيام التشريق"], url: "articles/first-ten-days-of-dhul-hijjah.html" },
  { type: "مقال", title: "بر الوالدين: فضله وصوره العملية", tags: ["بر الوالدين", "العقوق", "الأم", "الأب", "صلة الرحم", "الدعاء للوالدين"], url: "articles/birr-al-walidayn-honoring-parents.html" },
  { type: "مقال", title: "أركان الإيمان الستة بشرح مبسط", tags: ["أركان الإيمان", "العقيدة", "الإيمان بالقدر", "الملائكة", "اليوم الآخر", "حديث جبريل"], url: "articles/six-pillars-of-iman.html" },
  { type: "مقال", title: "أركان الإسلام الخمسة: شرح مبسط بالأدلة", tags: ["أركان الإسلام", "الشهادتان", "الصلاة", "الزكاة", "الحج"], url: "articles/five-pillars-of-islam.html" },
  { type: "مقال", title: "التوبة النصوح: شروطها وفضلها وكيف تبدأ", tags: ["التوبة", "الاستغفار", "تزكية النفس", "الذنوب"], url: "articles/tawbah-repentance-conditions.html" },
  { type: "مقال", title: "الصبر في القرآن والسنة: أنواعه وثمراته", tags: ["الصبر", "المصائب", "الابتلاء", "تزكية النفس"], url: "articles/sabr-patience-in-quran-and-sunnah.html" },
  { type: "مقال", title: "فضل الصدقة وآدابها وأفضل أنواعها", tags: ["الصدقة", "الإنفاق", "الصدقة الجارية", "الزكاة"], url: "articles/sadaqah-virtues-and-etiquette.html" },
  { type: "مقال", title: "تدبر القرآن: خطوات عملية لفهم الآيات والعمل بها", tags: ["تدبر القرآن", "التفسير", "تلاوة القرآن", "القرآن الكريم"], url: "articles/tadabbur-quran-practical-steps.html" },
  { type: "مقال", title: "صفة الوضوء خطوة بخطوة: الفرائض والسنن والنواقض", tags: ["الوضوء", "الطهارة", "نواقض الوضوء", "فرائض الوضوء", "سنن الوضوء", "المسح على الخفين"], url: "articles/wudu-step-by-step-faraid-sunan-nawaqid.html" },
  { type: "مقال", title: "فضل يوم الجمعة وسننه وآدابه: دليل عملي", tags: ["يوم الجمعة", "صلاة الجمعة", "سنن الجمعة", "خطبة الجمعة", "غسل الجمعة", "ساعة الإجابة"], url: "articles/friday-jumuah-virtues-sunan-etiquette.html" },
  { type: "مقال", title: "صلة الرحم: فضلها وخطر القطيعة وصور عملية للصلة", tags: ["صلة الرحم", "قطيعة الرحم", "الأرحام", "الأقارب", "الأسرة", "الأخلاق"], url: "articles/silat-al-rahim-kinship-ties-virtues.html" },
  { type: "مقال", title: "صلاة الاستخارة: كيفيتها ودعاؤها الصحيح وأحكامها", tags: ["الاستخارة", "صلاة الاستخارة", "دعاء الاستخارة", "النوافل", "الدعاء", "الصلاة"], url: "articles/salat-al-istikhara-how-to-pray-dua.html" },
  { type: "مقال", title: "زكاة الذهب: نصابها بالجرام وحكم الملبوس والمدخر", tags: ["زكاة الذهب", "نصاب الذهب", "زكاة الذهب عيار 21", "الذهب الملبوس", "الذهب المدخر", "الزكاة"], url: "articles/zakat-on-gold-nisab-21-24-karat-jewelry.html" },
  { type: "مقال", title: "تقسيم الميراث في الإسلام بالأمثلة", tags: ["تقسيم الميراث", "المواريث", "الفرائض", "نصيب الزوجة", "ميراث البنات", "حساب الميراث"], url: "articles/inheritance-division-islam-examples.html" },
  { type: "مقال", title: "الأشهر الهجرية بالترتيب ومعانيها والأشهر الحرم", tags: ["الأشهر الهجرية", "التقويم الهجري", "التاريخ الهجري", "الأشهر الحرم", "رجب", "المحرم"], url: "articles/hijri-months-in-order-meanings-sacred-months.html" },
  { type: "مقال", title: "أركان الصلاة وشروطها وواجباتها وسننها ومبطلاتها", tags: ["أركان الصلاة", "شروط الصلاة", "واجبات الصلاة", "سنن الصلاة", "مبطلات الصلاة", "سجود السهو"], url: "articles/salah-arkan-shurut-wajibat-sunan-mubtilat.html" },
  { type: "مقال", title: "كتب التفسير للمبتدئين: من أين تبدأ؟", tags: ["كتب التفسير", "التفسير الميسر", "تفسير القرآن", "تفسير ابن كثير", "تفسير الشعراوي", "علوم القرآن"], url: "articles/best-tafsir-books-for-beginners.html" },
  { type: "الموقع", title: "عن الموقع", tags: ["عن", "من نحن"], url: "about.html" },
  { type: "الموقع", title: "سياسة الخصوصية", tags: ["خصوصية", "كوكيز", "إعلانات"], url: "privacy.html" },
  { type: "الموقع", title: "تواصل معنا", tags: ["تواصل", "اتصل بنا", "بريد"], url: "contact.html" }
];
