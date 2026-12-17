/* كتب إضافية موثّقة من المكتبة الشاملة — تم التحقق من أرقام الشاملة */
(function () {
  var extra = [
    {id:176, title:"رياض الصالحين", author:"النووي", category:"adhkar", shamela:12014},
    {id:177, title:"الأذكار للنووي", author:"النووي", category:"adhkar", shamela:10639},
    {id:178, title:"سير أعلام النبلاء", author:"الذهبي", category:"seerah", shamela:10906},
    {id:179, title:"تاريخ الطبري", author:"الطبري", category:"seerah", shamela:9783},
    {id:180, title:"دليل الفالحين لطرق رياض الصالحين", author:"ابن علان", category:"adhkar", shamela:140},
    {id:181, title:"تهذيب سنن أبي داود", author:"ابن القيم", category:"hadith", shamela:201},
    {id:182, title:"شفاء العليل في مسائل القضاء والقدر والحكمة والتعليل", author:"ابن القيم", category:"aqeedah", shamela:205},
    {id:183, title:"فتاوى نور على الدرب", author:"ابن عثيمين", category:"fiqh", shamela:2300},
    {id:184, title:"الإنصاف لابن عبد البر", author:"ابن عبد البر", category:"hadith", shamela:13000},
    {id:185, title:"الطهور", author:"أبو عبيد القاسم بن سلام", category:"hadith", shamela:262},
    {id:186, title:"الزهد لأسد بن موسى", author:"أسد بن موسى", category:"adhkar", shamela:263},
    {id:187, title:"شرح ثلاثة الأصول", author:"صالح الفوزان", category:"aqeedah", shamela:8600},
    {id:188, title:"شرح أصول اعتقاد أهل السنة والجماعة", author:"اللالكائي", category:"aqeedah", shamela:9200},
    {id:189, title:"الحدود والتعزيرات عند ابن القيم", author:"بكر أبو زيد", category:"fiqh", shamela:10500},
    {id:190, title:"البيان والتعريف في أسباب ورود الحديث", author:"ابن حمزة الحسيني", category:"hadith", shamela:6000},
    {id:191, title:"الأدلة الرضية لمتن الدرر البهية", author:"محمد صبحي حلاق", category:"fiqh", shamela:6400},
    {id:192, title:"ذكر من اختلف العلماء ونقاد الحديث فيه", author:"ابن شاهين", category:"hadith", shamela:5800},
    {id:193, title:"الإبانة عن أسباب الإعانة على صلاة الفجر وقيام الليل", author:"رقية المحارب", category:"adhkar", shamela:7800},
    {id:194, title:"منهج الصحابة في دعوة المشركين من غير أهل الكتاب", author:"عبد العزيز بن محمد بن سعود الكبير", category:"siasa", shamela:600},
    {id:195, title:"تحقيق الإيمان", author:"ابن تيمية", category:"aqeedah", shamela:264},
    {id:196, title:"خلاصة التأصيل لعلم الجرح والتعديل", author:"حاتم بن عارف العوني", category:"hadith", shamela:1210},
    {id:197, title:"فضائل القرآن وتلاوته", author:"أبو الفضل الرازي", category:"tafsir", shamela:1600},
    {id:198, title:"الجامع في الخاتم للبيهقي", author:"البيهقي", category:"hadith", shamela:9300},
    {id:199, title:"محاسن الشريعة ومساوئ القوانين الوضعية", author:"عطية سالم", category:"siasa", shamela:5000},
    {id:200, title:"نيل الأماني من فتاوى القاضي العمراني", author:"محمد بن إسماعيل العمراني", category:"fiqh", shamela:900},
    {id:201, title:"المختصر الصغير لابن عبد الحكم", author:"ابن عبد الحكم", category:"fiqh", shamela:1206},
    {id:202, title:"الرحيق المختوم مع زيادات", author:"صفي الرحمن المباركفوري", category:"seerah", shamela:9900},
    {id:203, title:"إدامة النظر في تحرير نخبة الفكر", author:"عبد العزيز الريس", category:"hadith", shamela:270},
    {id:204, title:"ذخائر العقبى في مناقب ذوي القربى", author:"محب الدين الطبري", category:"seerah", shamela:1001}
    ,{"id":205,"title":"تهافت الفلاسفة","author":"أبو حامد الغزالي","category":"aqeedah","shamela":11055},
    {"id":206,"title":"أسماء مؤلفات شيخ الإسلام ابن تيمية","author":"ابن قيم الجوزية","category":"seerah","shamela":10713},
    {"id":207,"title":"المنقذ من الضلال","author":"أبو حامد الغزالي","category":"aqeedah","shamela":9246},
    {"id":208,"title":"التبيان في آداب حملة القرآن","author":"النووي","category":"tafsir","shamela":1969},
    {"id":209,"title":"أدب الدنيا والدين","author":"الماوردي","category":"adhkar","shamela":765},
    {"id":210,"title":"حلية طالب العلم","author":"بكر أبو زيد","category":"adhkar","shamela":9884},
    {"id":211,"title":"الشمائل المحمدية والخصائل المصطفوية","author":"الترمذي","category":"seerah","shamela":13037},
    {"id":212,"title":"الموافقات","author":"الشاطبي","category":"usul","shamela":11435},
    {"id":213,"title":"معالم التنزيل في تفسير القرآن","author":"البغوي","category":"tafsir","shamela":41}
  ];
  if (Array.isArray(window.ALL_BOOKS)) {
    var existing = new Set(window.ALL_BOOKS.map(function (book) { return book.id; }));
    extra.forEach(function (b) {
      if (existing.has(b.id)) return;
      existing.add(b.id);
      window.ALL_BOOKS.push(b);
    });

    /* تصحيحات لأرقام شاملة خاطئة في الملف الأساسي المُثبَّت (books-data.js) --
       تم التحقق من الرقم الصحيح لكل كتاب مباشرة من صفحته الفعلية على
       shamela.ws (عنوان الكتاب ومؤلفه كما يظهران فعليًا في الصفحة)، وليس
       افتراضًا. هذا تصحيح لبيانات موجودة (بمطابقة id الأساسي، لا shamela)،
       وليس إضافة كتاب جديد -- الآلية أعلاه (extra.forEach) لا تصحح كتبًا
       موجودة بالفعل، فهذا القسم منفصل ومطلوب لهذا الغرض تحديدًا. */
    var corrections = {
      28: 8183,   /* بدائع الصنائع للكاساني: كان 119 (العرف الشذي) */
      54: 20855, /* تفسير القرطبي: كان 36 (لباب التفاسير للكرماني) */
      56: 22835, /* روح المعاني للألوسي: كان 43 (تفسير الطبري) */
      59: 23591, /* البحر المحيط لأبي حيان: كان 401 (النفحة النسرينية) */
      101: 98087, /* مختصر منهاج القاصدين: كان 702 (تخريج مساجلة علمية)؛ المصدر https://shamela.ws/book/98087 */
      104: 98093, /* الداء والدواء: كان 706 (الإشارة في أصول الفقه للباجي)؛ مطابق للمصدر https://shamela.ws/book/98093 */
      106: 251, /* طريق الهجرتين: كان 708 (المختصر في المنطق لابن عرفة)؛ طبعة عطاءات العلم https://shamela.ws/book/251 */
      13: 1733,   /* المعجم الكبير للطبراني: كان 147 (رقم صفحة داخل كتاب آخر، وليس معرّف كتاب) */
      25: 8493,   /* مسند الحميدي: كان 255 (لا صلة له بالكتاب على الإطلاق) */
      105: 417,   /* روضة المحبين لابن القيم: كان 707 (لا صلة له)؛ اختيرت طبعة عطاءات العلم اتساقًا مع باقي كتب المؤلف في هذه المكتبة */
      51: 197,    /* زاد المعاد لابن القيم: كان 172 (لا صلة له)؛ اختيرت طبعة عطاءات العلم لنفس السبب */
      144: 199,   /* شرح منازل السائرين (=مدارج السالكين) لابن القيم: كان 171 (كتاب مختلف تمامًا)؛ اختيرت طبعة عطاءات العلم لنفس السبب */
      31: 12096,  /* منهاج الطالبين للنووي: كان 317 (لا صلة له بالكتاب) */
      65: 23634,  /* معاني القرآن للفراء: كان 433 (رقم صفحة داخل كتاب آخر، وليس معرّف كتاب) */
      49: 11496,  /* إعلام الموقعين لابن القيم: كان 55 (لا صلة له بالكتاب) */
      73: 21712   /* الكامل في التاريخ لابن الأثير: كان 198 (لا صلة له)؛ اختيرت طبعة تدمري (١٠ أجزاء)، الأشهر والأكثر استخدامًا */
    };
    window.ALL_BOOKS.forEach(function (b) {

      if (Object.prototype.hasOwnProperty.call(corrections, b.id)) {
        b.shamela = corrections[b.id];
        if (b.id === 101) b.author = 'نجم الدين أحمد بن عبد الرحمن بن قدامة المقدسي';
      }
    });
    // Owner-approved replacements for the five unresolved catalog records.
    var replacements = [{"id":99,"title":"بداية الهداية","author":"أبو حامد الغزالي","category":"adhkar","shamela":12718},{"id":100,"title":"ميزان العمل","author":"أبو حامد الغزالي","category":"adhkar","shamela":9264},{"id":146,"title":"الأمثال في القرآن","author":"ابن قيم الجوزية","category":"tafsir","shamela":928},{"id":148,"title":"جواب في صيغ الحمد","author":"ابن قيم الجوزية","category":"adhkar","shamela":6841},{"id":172,"title":"فائدة جليلة في قواعد الأسماء الحسنى","author":"ابن قيم الجوزية","category":"aqeedah","shamela":11329}];
    replacements.forEach(function (replacement) {
      var book = window.ALL_BOOKS.find(function (entry) { return entry.id === replacement.id; });
      if (book) { Object.assign(book, replacement); delete book.sourceStatus; }
    });

    // See docs/book-source-audit-2026-12-05.md for coverage, exceptions and provenance.
    var auditedLinks = {
      8: 25794, 11: 5756, 12: 21715, 14: 1263, 22: 3722, 30: 12843, 34: 7360,
      42: 21589, 55: 23635, 60: 23623, 61: 11728, 62: 11314, 64: 21821, 66: 18686,
      72: 9873, 75: 9767, 76: 1499, 77: 12406, 78: 10637, 81: 10549, 82: 13011,
      85: 22666, 86: 323, 87: 8206, 88: 6397, 93: 2864, 97: 18128, 110: 13132,
      113: 13058, 114: 13027, 115: 13039, 122: 25787, 123: 133411, 125: 1687, 127: 23636,
      143: 6876, 145: 21615, 153: 8248, 154: 5782, 155: 13041, 158: 5907, 159: 2911,
      160: 1666, 161: 8502, 170: 11363
    };
    var auditedFields = {
      26: {"sourceStatus": "mismatch", "author": "اسم المؤلف غير متحقق", "uncertainAttribution": true, "sourceNote": "نُسب الإدخال السابق في الفهرس إلى ابن عراق، ولم نجد بطاقة أو طبعة تثبت مطابقة هذا العنوان والنسبة. الرابط القديم لكتاب «الإقناع في حجية الإجماع»؛ لم يُستبدل بكتاب آخر."},
      32: {"author": "ابن أبي عمر، شمس الدين عبد الرحمن بن قدامة المقدسي"},
      39: {"author": "جماعة من علماء الهند"},
      41: {"externalSource": "https://waqfeya.net/books/الوجيز-في-فقه-الإمام-الشافعي-ط-الأرقم/4352fba907af448e9499f9f5fcaf844a"},
      63: {"externalSource": "https://amgadcenter.com/faharas/145449/التحبير-في-علوم-التفسير", "sourceKind": "catalog", "sourceNote": "فهرس مخطوطة للكتاب محفوظة في دار الكتب الوطنية بتونس؛ ليس رابطًا لنص الكتاب."},
      72: {"author": "نور الدين علي بن إبراهيم الحلبي"},
      95: {"title": "شرح العقيدة الأصفهانية"},
      124: {"externalSource": "https://waqfeya.net/books/مسلم-الثبوت/f8766a9933e94a86969e1de2fe132f1d"},
      130: {"sourceStatus": "mismatch", "author": "اسم المؤلف غير متحقق", "uncertainAttribution": true, "sourceNote": "نَسب الإدخال السابق هذا الشرح إلى محمد بن عبد العزيز الفاكهي، ولم تتأكد مطابقة هذا العنوان والنسبة. الرابط القديم لشرح حسن بن محمد الحفظي؛ لم يُستبدل بشرح آخر."},
      131: {"title": "شرح قطر الندى وبل الصدى"},
      145: {"title": "منتخب الكلام في تفسير الأحلام", "author": "منسوب إلى ابن سيرين ولا تصح نسبته", "uncertainAttribution": true, "sourceNote": "تنص بطاقة المصدر على عدم صحة نسبة الكتاب إلى ابن سيرين."},
      154: {"title": "التاريخ الأوسط للبخاري (طُبع باسم التاريخ الصغير)"},
      156: {"title": "المنح المكية في شرح الهمزية", "externalSource": "https://alminhaj.com/oYvzrG", "sourceNote": "بطاقة الناشر لطبعة دار المنهاج الرابعة (1437هـ / 2016م)، وليست رابطًا لقراءة النص.", "sourceKind": "catalog"},
      161: {"title": "مجلة الأحكام العدلية", "author": "لجنة من علماء الدولة العثمانية"},
      162: {"title": "تعليق مختصر على لمعة الاعتقاد"},
      163: {"externalSource": "https://sarhaan.com/ab/منظومة-القواعد-الفقهية-للسعدي/"},
      171: {"externalSource": "https://ketabonline.com/ar/books/67312", "sourceNote": "يقدم المصدر قراءة نص محوَّل آليًا من تحقيق عبد المجيد تركي؛ وينبه إلى أنه روجع مراجعة أولية وقد يحتوي على أخطاء. ارجع إلى الطبعة المحققة عند الاقتباس."},
      200: {"sourceNote": "الفتاوى لمحمد بن إسماعيل العمراني، وجمعها ورتّبها عبد الله قاسم ذبيان."},
      202: {"sourceNote": "أصل الكتاب لصفي الرحمن المباركفوري. أضاف الدروس والمخططات علاء الدين محمود زعتري وغسان محمد رشيد الحموي."},
      206: {"author": "ابن رشيق المغربي (نُشر منسوبًا إلى ابن القيم)", "uncertainAttribution": true, "sourceNote": "تعرض الشاملة طبعة نسبته إلى ابن القيم، ويَنسب تحقيق جامع المسائل هذا النص إلى ابن رشيق المغربي."}
    };
    window.ALL_BOOKS.forEach(function (book) {
      if (Object.prototype.hasOwnProperty.call(auditedLinks, book.id)) {
        book.shamela = auditedLinks[book.id];
      }
      if (Object.prototype.hasOwnProperty.call(auditedFields, book.id)) {
        Object.assign(book, auditedFields[book.id]);
      }
      if (book.externalSource) delete book.shamela;
      if (book.id >= 1 && book.id <= 213 && book.sourceStatus !== 'mismatch') book.sourceReviewedOn = '2026-12-05';
    });
  }
})();
