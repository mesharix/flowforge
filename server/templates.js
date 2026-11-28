// Hand-curated starter templates. Each template is a prompt the user can click
// to pre-fill the chat, plus the providers it'll need (so the UI can show
// "you need to connect X first" badges).
//
// Categories: news · scheduled · ai · social · forms · ecommerce · personal

export const TEMPLATES = [
  // ── News / digests ──────────────────────────────────────────
  {
    id: "hn_digest_telegram",
    category: "news",
    icon: "📰",
    name_en: "Daily Hacker News digest on Telegram",
    name_ar: "ملخص يومي من Hacker News على تيليجرام",
    desc_en: "Top 5 stories every weekday at 9am.",
    desc_ar: "أفضل 5 قصص كل يوم عمل الساعة 9 صباحًا.",
    needs: ["telegram_bot"],
    prompt_en: "Every weekday at 9am, fetch the top 5 Hacker News stories and send their titles + links to me on Telegram.",
    prompt_ar: "كل يوم عمل الساعة 9 صباحًا، اجلب أفضل 5 قصص من Hacker News وأرسل عناوينها وروابطها لي على تيليجرام.",
  },
  {
    id: "rss_to_email",
    category: "news",
    icon: "📨",
    name_en: "RSS feed → daily email",
    name_ar: "موجز RSS ← بريد يومي",
    desc_en: "Watch any RSS feed and email new items each morning.",
    desc_ar: "راقب أي موجز RSS وأرسل العناصر الجديدة بالبريد كل صباح.",
    needs: [],
    prompt_en: "Every morning at 8am, fetch new items from a public RSS feed I'll specify and email me a digest.",
    prompt_ar: "كل صباح الساعة 8، اجلب العناصر الجديدة من موجز RSS سأحدّده وأرسل لي ملخصًا بالبريد.",
  },

  // ── Scheduled / reminders ──────────────────────────────────
  {
    id: "weather_morning",
    category: "scheduled",
    icon: "🌤️",
    name_en: "Morning weather email",
    name_ar: "بريد الطقس الصباحي",
    desc_en: "City forecast in your inbox every day at 7am.",
    desc_ar: "توقعات مدينتك في بريدك كل يوم 7 صباحًا.",
    needs: [],
    prompt_en: "Every morning at 7am, get the weather forecast for my city and email it to me.",
    prompt_ar: "كل صباح الساعة 7، اجلب توقعات الطقس لمدينتي وأرسلها لبريدي.",
  },
  {
    id: "weekly_review_sheet",
    category: "scheduled",
    icon: "🗓️",
    name_en: "Weekly report to Google Sheet",
    name_ar: "تقرير أسبوعي إلى Google Sheet",
    desc_en: "Auto-generated every Monday at 9am.",
    desc_ar: "يُنشأ تلقائيًا كل يوم اثنين الساعة 9 صباحًا.",
    needs: ["openai"],
    prompt_en: "Every Monday at 9am, create a weekly summary report from a data source and append it to a Google Sheet.",
    prompt_ar: "كل اثنين الساعة 9 صباحًا، أنشئ تقريرًا أسبوعيًا من مصدر بيانات وأضفه إلى Google Sheet.",
  },
  {
    id: "daily_standup_slack",
    category: "scheduled",
    icon: "🧑‍💻",
    name_en: "Daily standup prompt in Slack",
    name_ar: "تذكير الستاندَب اليومي في Slack",
    desc_en: "Asks 'what did you do, what's next' every morning.",
    desc_ar: "يسأل 'ما الذي أنجزته؟ ما القادم؟' كل صباح.",
    needs: ["slack"],
    prompt_en: "Every weekday at 9am, post a standup prompt to a Slack channel: 'What did you do yesterday? What's next today? Any blockers?'",
    prompt_ar: "كل يوم عمل الساعة 9 صباحًا، انشر تذكير الستاندَب في قناة Slack: 'ماذا فعلت أمس؟ ما القادم اليوم؟ هل لديك معوّقات؟'",
  },

  // ── Crypto / finance ───────────────────────────────────────
  {
    id: "btc_price_check",
    category: "finance",
    icon: "💸",
    name_en: "Bitcoin price on demand",
    name_ar: "سعر البيتكوين عند الطلب",
    desc_en: "Click run, get the current BTC + ETH prices.",
    desc_ar: "اضغط تشغيل، احصل على سعر BTC و ETH الحالي.",
    needs: [],
    prompt_en: "Make an automation that fetches the current Bitcoin and Ethereum prices when I run it.",
    prompt_ar: "أنشئ أتمتة تجلب أسعار البيتكوين والإيثيريوم الحالية عند تشغيلها.",
  },
  {
    id: "btc_alert_threshold",
    category: "finance",
    icon: "🚨",
    name_en: "Bitcoin price alert on Telegram",
    name_ar: "تنبيه سعر البيتكوين على تيليجرام",
    desc_en: "Ping you when BTC crosses a threshold.",
    desc_ar: "ينبّهك عند تجاوز سعر معيّن.",
    needs: ["telegram_bot"],
    prompt_en: "Check the Bitcoin price every 30 minutes. If it crosses above $80,000 or below $50,000, send me a Telegram alert.",
    prompt_ar: "تحقّق من سعر البيتكوين كل 30 دقيقة. إذا تجاوز 80,000$ أو نزل تحت 50,000$، أرسل لي تنبيه تيليجرام.",
  },

  // ── AI / content ────────────────────────────────────────────
  {
    id: "ai_email_summary",
    category: "ai",
    icon: "🤖",
    name_en: "Summarize important emails with AI",
    name_ar: "تلخيص الرسائل المهمّة بالذكاء الاصطناعي",
    desc_en: "Auto-summarize emails labeled 'Important' to Slack.",
    desc_ar: "ملخصات تلقائية للرسائل المصنّفة 'مهم' إلى Slack.",
    needs: ["openai", "slack"],
    prompt_en: "Summarize new Gmail emails labeled 'Important' with AI and post the summary to a Slack channel.",
    prompt_ar: "لخّص رسائل Gmail الجديدة المصنّفة 'مهم' بالذكاء الاصطناعي وانشر الملخص في قناة Slack.",
  },
  {
    id: "ai_tweet_to_thread",
    category: "ai",
    icon: "🧵",
    name_en: "Turn an article URL into a Twitter thread",
    name_ar: "حوّل رابط مقالة إلى سلسلة تغريدات",
    desc_en: "Paste a URL, AI drafts a thread, sends it to Telegram for review.",
    desc_ar: "ألصق رابطًا، يصوغ الذكاء سلسلة ويرسلها لمراجعتك على تيليجرام.",
    needs: ["openai", "telegram_bot"],
    prompt_en: "When I run it with a URL, fetch the article, use AI to draft a 6-tweet Twitter thread, and send it to me on Telegram for approval.",
    prompt_ar: "عند تشغيله مع رابط، اجلب المقالة، استخدم الذكاء لصياغة سلسلة من 6 تغريدات، وأرسلها لي على تيليجرام للموافقة.",
  },
  {
    id: "ai_meeting_notes",
    category: "ai",
    icon: "📝",
    name_en: "Meeting notes → action items",
    name_ar: "ملاحظات الاجتماع ← مهام عمل",
    desc_en: "Paste raw notes; AI extracts owners + deadlines to a sheet.",
    desc_ar: "ألصق ملاحظات خام؛ يستخرج الذكاء المسؤولين والمواعيد إلى جدول.",
    needs: ["openai"],
    prompt_en: "When I paste meeting notes, use AI to extract action items with owner + deadline and append each as a row to a Google Sheet.",
    prompt_ar: "عند لصق ملاحظات اجتماع، استخدم الذكاء لاستخراج المهام مع المسؤول والموعد وأضِف كل واحدة كصف في Google Sheet.",
  },

  // ── Social / content ────────────────────────────────────────
  {
    id: "youtube_new_video_notify",
    category: "social",
    icon: "▶️",
    name_en: "Alert when a YouTube channel posts",
    name_ar: "نبّهني عند نشر قناة YouTube",
    desc_en: "New uploads from a channel pinged to Telegram.",
    desc_ar: "إشعار على تيليجرام عند رفع جديد.",
    needs: ["telegram_bot"],
    prompt_en: "Check a YouTube channel every hour. When a new video is posted, send the title + link to me on Telegram.",
    prompt_ar: "تحقّق من قناة YouTube كل ساعة. عند نشر فيديو جديد، أرسل العنوان والرابط لي على تيليجرام.",
  },
  {
    id: "instagram_post_schedule",
    category: "social",
    icon: "📷",
    name_en: "Schedule Instagram posts from a Sheet",
    name_ar: "جدوَل منشورات Instagram من جدول",
    desc_en: "Rows in a Google Sheet → posted at scheduled times.",
    desc_ar: "صفوف في Google Sheet ← يتم نشرها في الأوقات المجدوَلة.",
    needs: [],
    prompt_en: "Read a Google Sheet of scheduled Instagram posts; when each post's scheduled time arrives, publish it via the Instagram Graph API (requires a business account).",
    prompt_ar: "اقرأ Google Sheet به منشورات Instagram مجدوَلة؛ عند وصول وقت كل منشور، انشره عبر Instagram Graph API (يتطلّب حسابًا تجاريًا).",
  },

  // ── Forms / leads ───────────────────────────────────────────
  {
    id: "form_lead_capture",
    category: "forms",
    icon: "📊",
    name_en: "Contact form → Sheet + Telegram",
    name_ar: "نموذج التواصل ← جدول + تيليجرام",
    desc_en: "Capture leads automatically and ping you.",
    desc_ar: "التقاط العملاء تلقائيًا وإبلاغك.",
    needs: ["telegram_bot"],
    prompt_en: "When someone submits my contact form (webhook), add them as a row in a Google Sheet and send me a Telegram message with their name + email.",
    prompt_ar: "عند إرسال نموذج التواصل (webhook)، أضِف الشخص كصف في Google Sheet وأرسل لي رسالة تيليجرام باسمه وبريده.",
  },
  {
    id: "typeform_to_notion",
    category: "forms",
    icon: "🧾",
    name_en: "Typeform → Notion database",
    name_ar: "Typeform ← قاعدة بيانات Notion",
    desc_en: "New form submissions become Notion rows.",
    desc_ar: "ردود النماذج الجديدة تصبح صفوفًا في Notion.",
    needs: ["notion"],
    prompt_en: "When a new Typeform response arrives, create a row in a Notion database with the response fields.",
    prompt_ar: "عند وصول رد Typeform جديد، أنشئ صفًا في قاعدة بيانات Notion بحقول الرد.",
  },

  // ── E-commerce ─────────────────────────────────────────────
  {
    id: "shopify_new_order_slack",
    category: "ecommerce",
    icon: "🛒",
    name_en: "New Shopify order → Slack",
    name_ar: "طلب Shopify جديد ← Slack",
    desc_en: "Ping the team when an order comes in.",
    desc_ar: "تنبيه الفريق عند وصول طلب.",
    needs: ["slack"],
    prompt_en: "When a new Shopify order is created (webhook), post the order summary to a Slack channel.",
    prompt_ar: "عند إنشاء طلب Shopify جديد (webhook)، انشر ملخص الطلب في قناة Slack.",
  },
  {
    id: "abandoned_cart_email",
    category: "ecommerce",
    icon: "🛍️",
    name_en: "Abandoned cart → AI follow-up email",
    name_ar: "سلة مهجورة ← بريد متابعة بالذكاء",
    desc_en: "1 hour after abandonment, send a personalized email.",
    desc_ar: "بعد ساعة من الهجر، أرسل بريدًا مخصّصًا.",
    needs: ["openai"],
    prompt_en: "1 hour after a customer abandons their cart, use AI to draft a personalized follow-up email mentioning the items they left and send it.",
    prompt_ar: "بعد ساعة من هجر السلة، استخدم الذكاء لصياغة بريد متابعة مخصّص يذكر المنتجات المتروكة وأرسله.",
  },

  // ── Salla store automations (KSA vertical) ─────────────────
  {
    id: "salla_order_alert",
    category: "ecommerce",
    name_en: "New Salla order → instant alert",
    name_ar: "طلب جديد في سلة ← تنبيه فوري",
    desc_en: "The moment an order comes in, get the details on Telegram (WhatsApp in production).",
    desc_ar: "لحظة وصول أي طلب، تصلك تفاصيله على تيليجرام (وواتساب في النسخة الكاملة).",
    needs: ["telegram_bot"],
    prompt_en: "When a new order comes into my Salla store, send me a Telegram message with the order number, customer name, items, and total.",
    prompt_ar: "عند وصول طلب جديد إلى متجري في سلة، أرسل لي رسالة على تيليجرام تتضمن رقم الطلب واسم العميل والمنتجات والإجمالي.",
  },
  {
    id: "salla_cod_confirm",
    category: "ecommerce",
    name_en: "COD order → confirmation message",
    name_ar: "طلب دفع عند الاستلام ← رسالة تأكيد",
    desc_en: "Auto-confirm cash-on-delivery orders before shipping to cut fake orders.",
    desc_ar: "تأكيد طلبات الدفع عند الاستلام تلقائيًا قبل الشحن لتقليل الطلبات الوهمية.",
    needs: ["telegram_bot"],
    prompt_en: "When a new cash-on-delivery order comes into my Salla store, send a confirmation message asking the customer to confirm before I ship it.",
    prompt_ar: "عند وصول طلب جديد بالدفع عند الاستلام إلى متجري في سلة، أرسل رسالة تأكيد تطلب من العميل تأكيد الطلب قبل الشحن.",
  },
  {
    id: "salla_abandoned_cart",
    category: "ecommerce",
    name_en: "Salla abandoned cart → follow-up",
    name_ar: "سلة مهجورة في سلة ← متابعة",
    desc_en: "Win back lost sales — message customers who left items in their cart.",
    desc_ar: "استعد المبيعات الضائعة — راسل العملاء الذين تركوا منتجات في سلتهم.",
    needs: ["telegram_bot"],
    prompt_en: "One hour after a customer abandons their cart on my Salla store, send a friendly follow-up message reminding them to complete the order.",
    prompt_ar: "بعد ساعة من ترك العميل سلته في متجري على سلة، أرسل رسالة متابعة ودّية تذكّره بإكمال الطلب.",
  },
  {
    id: "salla_daily_sales",
    category: "ecommerce",
    name_en: "Salla daily sales summary",
    name_ar: "ملخص مبيعات سلة اليومي",
    desc_en: "Every night, a summary of the day's orders and revenue.",
    desc_ar: "كل ليلة، ملخص لطلبات اليوم وإيراداته.",
    needs: ["telegram_bot"],
    prompt_en: "Every night at 11pm, send me a summary of my Salla store's orders today: total number of orders and total revenue.",
    prompt_ar: "كل ليلة الساعة 11 مساءً، أرسل لي ملخصًا لطلبات متجري في سلة اليوم: إجمالي عدد الطلبات وإجمالي الإيرادات.",
  },

  // ── Personal productivity ──────────────────────────────────
  {
    id: "github_to_notion",
    category: "personal",
    icon: "🐙",
    name_en: "GitHub issues → Notion task list",
    name_ar: "مشاكل GitHub ← قائمة مهام Notion",
    desc_en: "New GitHub issues become Notion tasks.",
    desc_ar: "المشاكل الجديدة في GitHub تصبح مهام في Notion.",
    needs: ["notion"],
    prompt_en: "When a new issue is opened in a GitHub repo, create a row in a Notion 'Tasks' database with title, link, and labels.",
    prompt_ar: "عند فتح مشكلة جديدة في مستودع GitHub، أنشئ صفًا في قاعدة 'Tasks' بـ Notion بالعنوان والرابط والوسوم.",
  },
  {
    id: "calendar_to_telegram",
    category: "personal",
    icon: "📅",
    name_en: "Tomorrow's calendar to Telegram tonight",
    name_ar: "تقويم الغد إلى تيليجرام الليلة",
    desc_en: "Every night at 9pm, list tomorrow's events.",
    desc_ar: "كل ليلة 9 مساءً، اعرض أحداث الغد.",
    needs: ["telegram_bot"],
    prompt_en: "Every night at 9pm, fetch tomorrow's events from my Google Calendar and send the list to me on Telegram.",
    prompt_ar: "كل ليلة 9 مساءً، اجلب أحداث الغد من Google Calendar وأرسل القائمة لي على تيليجرام.",
  },
  {
    id: "saved_articles_summary",
    category: "personal",
    icon: "📚",
    name_en: "Weekly summary of saved articles",
    name_ar: "ملخص أسبوعي للمقالات المحفوظة",
    desc_en: "Every Sunday: 1-paragraph summary of each saved article.",
    desc_ar: "كل أحد: ملخص فقرة واحدة لكل مقالة محفوظة.",
    needs: ["openai"],
    prompt_en: "Every Sunday evening, fetch articles I starred in Pocket this past week and use AI to write a 1-paragraph summary of each, then email the digest to me.",
    prompt_ar: "كل أحد مساءً، اجلب المقالات التي ميّزتها في Pocket هذا الأسبوع واستخدم الذكاء لكتابة ملخص فقرة واحدة لكل، ثم أرسل الملخص بالبريد.",
  },
];

// Heuristic: setup time roughly correlates with how many provider connections
// the template needs. Base 1 min for the build itself + 1.5 min per connection
// the user might still need to add.
function estimateSetup(needs) {
  const n = (needs || []).length;
  if (n === 0) return 1;
  if (n === 1) return 2;
  if (n === 2) return 4;
  return 5;
}

export function publicTemplates() {
  return TEMPLATES.map((t) => ({
    id: t.id,
    category: t.category,
    name_en: t.name_en, name_ar: t.name_ar,
    desc_en: t.desc_en, desc_ar: t.desc_ar,
    needs: t.needs,
    prompt_en: t.prompt_en, prompt_ar: t.prompt_ar,
    setup_minutes: estimateSetup(t.needs),
  }));
}

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id);
}
