// UI text. English is the default; Arabic is full RTL. Bengali and Hindi cover the worker screens only
// (machine-drafted, to be checked by a native reader before going live). Missing keys fall back to English.
window.I18N = {
  en: {
    dir: 'ltr', br: 'Branch 514', loc: 'Jazan · Airport District',
    nav: { inv: 'Invoices', home: 'Today', cust: 'Customers', branch: 'Dashboard', daily: 'Daily reports', team: 'Pharmacists', comp: 'Competitions', cash: 'Cash', was: 'Wasfaty', ins: 'Insurance', numbers: 'My numbers', orders: 'Orders', stock: 'Stock', reports: 'Reports', area: 'Branch reports', till: 'Shift cash', expiry: 'Expiry', incentive: 'Incentive', shifts: 'Shifts', tasks: 'Tasks', settings: 'Settings' },
    as: 'Signed in as (demo)', lang: 'Language', pal: 'Style',
    role: { admin: 'Admin', pharmacist: 'Pharmacist', assistant: 'Assistant', worker: 'Worker' },
    hi: n => `Good morning, ${n}`, onToday: 'On shift today', nobody: 'Nobody on the roster',
    soon: 'Coming in the first version', mods: ['My numbers', 'Wasfaty tracking', 'Insurance tracking', 'Cash tracking', 'Availability & orders', 'Reports center'],
    wk: 'Week of', prev: 'Previous week', next: 'Next week', thisWk: 'This week', off: 'Off', away: 'Away',
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    awayT: 'Transfers, cover and leave', awayS: 'The person is removed from the roster on these days',
    why: { cover: 'Covering another branch', transfer: 'Transferred', leave: 'Leave' }, where: 'Branch', from: 'From', to: 'To', who: 'Who', add: 'Add', del: 'Remove',
    ovT: 'One-off shift change', ovS: 'Replaces the whole roster for these days', start: 'Start', end: 'End', note: 'Note', notOn: 'Not on shift',
    newT: 'Add a pharmacist', nameEn: 'Name in English', nameAr: 'Name in Arabic', posU: 'POS user name', gender: 'Gender', m: 'Male', f: 'Female',
    baseT: 'Weekly rotation', baseS: 'Base week and who swaps with whom every week', save: 'Save', swapW: 'swaps with',
    tasksT: 'My tasks today', allT: 'Team tasks today', doneN: (a, b) => `${a} of ${b} done`, daily: 'Daily', weekly: 'Weekly',
    setT: 'My settings', setS: 'Saved on your account', demo: 'Demo data in this browser only. Real logins and shared data come with the database.', reset: 'Reset demo data',
    adminOnly: 'Only the admin can change the roster.', user: 'Employee (SAP) number', pass: 'Password', signin: 'Sign in', out: 'Sign out',
    bad: 'Wrong number or password.', notLinked: 'This login is not linked to a team member. Ask the admin.',
    newLogin: e => `Added. Now create the login ${e} in Supabase → Authentication → Users (Auto Confirm).`
  },
  ar: {
    dir: 'rtl', br: 'فرع 514', loc: 'جازان · حي المطار',
    nav: { inv: 'الفواتير', home: 'النهارده', cust: 'العملاء', branch: 'الداشبورد', daily: 'التقارير اليومية', team: 'الصيادلة', comp: 'المسابقات', cash: 'الكاش', was: 'وصفتي', ins: 'التأمين', numbers: 'أرقامي', orders: 'الطلبيات', stock: 'المخزون', reports: 'التقارير', area: 'تقارير الفروع والصيادلة', till: 'كاش الشيفتات', expiry: 'الصلاحية', incentive: 'الإنسنتيف', shifts: 'الشيفتات', tasks: 'المهام', settings: 'الإعدادات' },
    as: 'داخل باسم (تجريبي)', lang: 'اللغة', pal: 'الستايل',
    role: { admin: 'أدمن', pharmacist: 'صيدلي', assistant: 'مساعد', worker: 'عامل' },
    hi: n => `صباح الخير يا ${n}`, onToday: 'في الشيفت النهارده', nobody: 'مفيش حد في الجدول',
    soon: 'جاي في النسخة الأولى', mods: ['أرقامي', 'تراكينج وصفتي', 'تراكينج التأمين', 'تراكينج الكاش', 'التوفر والطلبيات', 'مركز التقارير'],
    wk: 'أسبوع', prev: 'الأسبوع اللي فات', next: 'الأسبوع الجاي', thisWk: 'الأسبوع ده', off: 'إجازة', away: 'مش موجود',
    days: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    awayT: 'نقل وتغطية وإجازات', awayS: 'الصيدلي بيتشال من الجدول في الأيام دي',
    why: { cover: 'تغطية فرع تاني', transfer: 'نقل', leave: 'إجازة' }, where: 'الفرع', from: 'من', to: 'إلى', who: 'مين', add: 'إضافة', del: 'حذف',
    ovT: 'تغيير شيفت لمرة واحدة', ovS: 'بيستبدل جدول الأيام دي كله', start: 'البداية', end: 'النهاية', note: 'ملاحظة', notOn: 'مش في الشيفت',
    newT: 'إضافة صيدلي', nameEn: 'الاسم بالإنجليزي', nameAr: 'الاسم بالعربي', posU: 'اسم اليوزر على الـ POS', gender: 'النوع', m: 'ذكر', f: 'أنثى',
    baseT: 'التبديل الأسبوعي', baseS: 'الأسبوع الأساسي ومين بيبدّل مع مين كل أسبوع', save: 'حفظ', swapW: 'بيبدّل مع',
    tasksT: 'مهامي النهارده', allT: 'مهام الفريق النهارده', doneN: (a, b) => `${a} من ${b} خلصت`, daily: 'يومي', weekly: 'أسبوعي',
    setT: 'إعداداتي', setS: 'بتتحفظ على حسابك', demo: 'بيانات تجريبية في المتصفح ده بس. اللوجين الحقيقي والبيانات المشتركة هييجوا مع قاعدة البيانات.', reset: 'رجّع البيانات التجريبية',
    adminOnly: 'الأدمن بس اللي يقدر يعدّل الجدول.', user: 'الرقم الوظيفي (رقم الساب)', pass: 'الباسورد', signin: 'دخول', out: 'خروج',
    bad: 'الرقم أو الباسورد غلط.', notLinked: 'الحساب ده مش مربوط بحد في الفريق. كلّم الأدمن.',
    newLogin: e => `اتضاف. اعمل له حساب ${e} من Supabase ← Authentication ← Users (Auto Confirm).`
  },
  bn: {
    dir: 'ltr', nav: { tasks: 'কাজ', expiry: 'মেয়াদ', settings: 'আমার সেটিংস' }, lang: 'ভাষা', pal: 'স্টাইল',
    hi: n => `সুপ্রভাত, ${n}`, tasksT: 'আজকের কাজ', doneN: (a, b) => `${b} টির মধ্যে ${a} টি শেষ`, daily: 'প্রতিদিন', weekly: 'সাপ্তাহিক', setT: 'আমার সেটিংস'
  },
  hi: {
    dir: 'ltr', nav: { tasks: 'काम', expiry: 'एक्सपायरी', settings: 'मेरी सेटिंग्स' }, lang: 'भाषा', pal: 'स्टाइल',
    hi: n => `सुप्रभात, ${n}`, tasksT: 'आज के काम', doneN: (a, b) => `${b} में से ${a} पूरे`, daily: 'रोज़', weekly: 'साप्ताहिक', setT: 'मेरी सेटिंग्स'
  }
};
