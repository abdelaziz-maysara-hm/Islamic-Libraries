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
    {"id":207,"title":"المنقذ من الضلال","author":"أبو حامد الغزالي","category":"aqeedah","shamela":9246}
  ];
  if (Array.isArray(window.ALL_BOOKS)) {
    var existing = {};
    window.ALL_BOOKS.forEach(function (b) { existing[b.shamela] = true; });
    extra.forEach(function (b) {
      if (!existing[b.shamela]) window.ALL_BOOKS.push(b);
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

    // Identity checks recorded in ROADMAP/CHANGELOG; not a review of full religious text.
    window.ALL_BOOKS.forEach(function (book) {
      if (book.id >= 176 && book.id <= 204) book.sourceReviewedOn = '2026-11-21';
      if (book.id >= 205 && book.id <= 207 || [99, 100, 101, 146, 148, 172].includes(book.id)) book.sourceReviewedOn = '2026-11-26';
      if ([7, 9, 28, 45, 54, 56, 59].includes(book.id)) book.sourceReviewedOn = '2026-12-05';
    });
  }
})();
