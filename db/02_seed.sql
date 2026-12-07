-- Branch 514 platform: starting data (team, roster rules from roster.py, tasks, call messages). Run after 01_schema.sql.
insert into public.people (key, role, name_en, name_ar, gender, pos_user, lang, pal) values
 ('ali','admin','Dr Ali Qassem','د. على قاسم','m','على قاسم','ar','midnight'),
 ('ahmed','pharmacist','Dr Ahmed Ezzat','د. أحمد عزت','m','احمد عزت','ar','midnight'),
 ('laila','pharmacist','Dr Laila Yahya','د. ليلى يحيى','f','ليلى يحيى','ar','ivory'),
 ('morouj','pharmacist','Dr Morouj Omar','د. مروج عمر','f','مروج عمر','ar','saffron'),
 ('waheed','assistant','Waheed Al-Sheikh','وحيد الشيخ','m',null,'hi','ocean'),
 ('saeed','worker','Saeed Al-Rahman','سعيد الرحمن','m',null,'bn','saffron')
on conflict (key) do nothing;

insert into public.roster_rotation (id, start, week, swap) values
 (1, '2026-10-25', '{"ali":[6,18],"laila":[6,14],"morouj":[14,22],"ahmed":[18,6]}', '[["ali","ahmed"],["laila","morouj"]]')
on conflict (id) do nothing;
insert into public.roster_overrides (d_from, d_to, shifts, note) values
 ('2026-11-21','2026-11-21','{"ali":[6,18],"laila":[6,14],"morouj":[14,22],"ahmed":[18,6]}','New week started a day early');
insert into public.roster_away (person, d_from, d_to, why, place) values ('laila','2026-12-07','2026-12-31','cover','295');

insert into public.tasks (icon, title, assignee, every) values
 ('clean','{"en":"Clean and sanitize the counter","ar":"تنظيف وتعقيم الكاونتر","bn":"কাউন্টার পরিষ্কার ও জীবাণুমুক্ত করুন","hi":"काउंटर साफ़ और कीटाणुरहित करें"}','saeed','daily'),
 ('shelf','{"en":"Arrange the baby milk shelf","ar":"ترتيب رف الحليب","bn":"শিশুর দুধের তাক গুছিয়ে রাখুন","hi":"बेबी मिल्क की शेल्फ़ व्यवस्थित करें"}','saeed','daily'),
 ('tag','{"en":"Change price labels (list from today’s price report)","ar":"تغيير الـ Price label (من تقرير الأسعار)","bn":"দামের লেবেল পরিবর্তন করুন","hi":"प्राइस लेबल बदलें"}','waheed','daily'),
 ('cal','{"en":"Expiry check: vitamins bay","ar":"مراجعة الصلاحية: رف الفيتامينات","bn":"মেয়াদ পরীক্ষা: ভিটামিন তাক","hi":"एक्सपायरी जांच: विटामिन शेल्फ़"}','waheed','weekly'),
 ('snow','{"en":"Clean fridge and log temperature","ar":"تنظيف التلاجة وتسجيل الحرارة","bn":"ফ্রিজ পরিষ্কার করুন ও তাপমাত্রা লিখুন","hi":"फ्रिज साफ़ करें और तापमान लिखें"}','saeed','weekly');

insert into public.call_templates (label, msg, sort) values
 ('{"en":"Come to the counter","ar":"تعال الكاونتر"}','{"en":"Please come to the counter now.","hi":"कृपया अभी काउंटर पर आइए।","bn":"অনুগ্রহ করে এখনই কাউন্টারে আসুন।"}',1),
 ('{"en":"Delivery arrived","ar":"الطلبية وصلت"}','{"en":"The delivery has arrived. Please come to receive and arrange it.","hi":"डिलीवरी आ गई है। कृपया आकर सामान लें और लगाएँ।","bn":"ডেলিভারি এসেছে। অনুগ্রহ করে এসে মাল গ্রহণ করে গুছিয়ে রাখুন।"}',2),
 ('{"en":"Help with a customer","ar":"مساعدة مع عميل"}','{"en":"Please come and help with a customer.","hi":"कृपया आकर एक ग्राहक की मदद करें।","bn":"অনুগ্রহ করে এসে একজন গ্রাহককে সাহায্য করুন।"}',3),
 ('{"en":"Clean an area","ar":"تنظيف مكان"}','{"en":"Please come and clean the area near the counter.","hi":"कृपया आकर काउंटर के पास की जगह साफ़ करें।","bn":"অনুগ্রহ করে এসে কাউন্টারের কাছের জায়গা পরিষ্কার করুন।"}',4);
