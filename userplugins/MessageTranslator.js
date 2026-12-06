import definePlugin, { OptionType, StartAt } from "@utils/types";
import { definePluginSettings } from "@api/Settings";

const PLUGIN_NAME = "MessageTranslator";
const STYLE_ELEMENT_ID = "vc-message-translator-style";
const TOOLBAR_BTN_ID = "mt-toolbar-translate-btn";
const MODAL_ID = "mt-quick-translator-modal";
const HOVER_BTN_CLASS = "mt-msg-action-btn";
const INLINE_HOST_CLASS = "mt-inline-host";
const MAX_CACHE_ENTRIES = 400;
const MAX_ACTIVE_CARDS = 250;
const MAX_CHUNK_CHARS = 1200;

const GOOGLE_PA_URL = "https://translate-pa.googleapis.com/v1/translate";
const GOOGLE_PA_KEY = "AIzaSyDLEeFI5OtFBwYBIoK_jj5m32rZK5CkCXA";
const GOOGLE_GTX_URL = "https://translate.googleapis.com/translate_a/single";

const RTL_LANGUAGES = new Set(["ar", "fa", "ur", "iw", "he", "ps", "sd", "ug", "yi", "ckb", "dv"]);

const PINNED_TARGET_CODES = [
    "ar", "en", "zh-CN", "zh-TW", "ja", "ko", "es", "fr", "de",
    "tr", "ru", "pt", "it", "fa", "ur", "hi", "id", "uk"
];

const GOOGLE_LANGUAGES = [
    { code: "af", label: "Afrikaans" },
    { code: "sq", label: "Shqip (Albanian)" },
    { code: "am", label: "አማርኛ (Amharic)" },
    { code: "ar", label: "العربية (Arabic)" },
    { code: "hy", label: "Հայերեն (Armenian)" },
    { code: "as", label: "অসমীয়া (Assamese)" },
    { code: "ay", label: "Aymara" },
    { code: "az", label: "Azərbaycan (Azerbaijani)" },
    { code: "bm", label: "Bamanankan (Bambara)" },
    { code: "eu", label: "Euskara (Basque)" },
    { code: "be", label: "Беларуская (Belarusian)" },
    { code: "bn", label: "বাংলা (Bengali)" },
    { code: "bho", label: "भोजपुरी (Bhojpuri)" },
    { code: "bs", label: "Bosanski (Bosnian)" },
    { code: "bg", label: "Български (Bulgarian)" },
    { code: "ca", label: "Català (Catalan)" },
    { code: "ceb", label: "Cebuano" },
    { code: "ny", label: "Chichewa" },
    { code: "zh-CN", label: "简体中文 (Chinese Simplified)" },
    { code: "zh-TW", label: "繁體中文 (Chinese Traditional)" },
    { code: "co", label: "Corsu (Corsican)" },
    { code: "hr", label: "Hrvatski (Croatian)" },
    { code: "cs", label: "Čeština (Czech)" },
    { code: "da", label: "Dansk (Danish)" },
    { code: "dv", label: "ދިވެހި (Dhivehi)" },
    { code: "doi", label: "डोगरी (Dogri)" },
    { code: "nl", label: "Nederlands (Dutch)" },
    { code: "en", label: "English" },
    { code: "eo", label: "Esperanto" },
    { code: "et", label: "Eesti (Estonian)" },
    { code: "ee", label: "Eʋegbe (Ewe)" },
    { code: "tl", label: "Filipino" },
    { code: "fi", label: "Suomi (Finnish)" },
    { code: "fr", label: "Français (French)" },
    { code: "fy", label: "Frysk (Frisian)" },
    { code: "gl", label: "Galego (Galician)" },
    { code: "ka", label: "ქართული (Georgian)" },
    { code: "de", label: "Deutsch (German)" },
    { code: "el", label: "Ελληνικά (Greek)" },
    { code: "gn", label: "Guarani" },
    { code: "gu", label: "ગુજરાતી (Gujarati)" },
    { code: "ht", label: "Kreyòl Ayisyen (Haitian Creole)" },
    { code: "ha", label: "Hausa" },
    { code: "haw", label: "ʻŌlelo Hawaiʻi (Hawaiian)" },
    { code: "iw", label: "עברית (Hebrew)" },
    { code: "hi", label: "हिन्दी (Hindi)" },
    { code: "hmn", label: "Hmong" },
    { code: "hu", label: "Magyar (Hungarian)" },
    { code: "is", label: "Íslenska (Icelandic)" },
    { code: "ig", label: "Igbo" },
    { code: "ilo", label: "Ilocano" },
    { code: "id", label: "Bahasa Indonesia" },
    { code: "ga", label: "Gaeilge (Irish)" },
    { code: "it", label: "Italiano (Italian)" },
    { code: "ja", label: "日本語 (Japanese)" },
    { code: "jw", label: "Basa Jawa (Javanese)" },
    { code: "kn", label: "ಕನ್ನಡ (Kannada)" },
    { code: "kk", label: "Қазақ тілі (Kazakh)" },
    { code: "km", label: "ខ្មែរ (Khmer)" },
    { code: "rw", label: "Kinyarwanda" },
    { code: "gom", label: "कोंकणी (Konkani)" },
    { code: "ko", label: "한국어 (Korean)" },
    { code: "kri", label: "Krio" },
    { code: "ku", label: "Kurdî (Kurmanji)" },
    { code: "ckb", label: "کوردی سۆرانی (Kurdish Sorani)" },
    { code: "ky", label: "Кыргызча (Kyrgyz)" },
    { code: "lo", label: "ລາວ (Lao)" },
    { code: "la", label: "Latina (Latin)" },
    { code: "lv", label: "Latviešu (Latvian)" },
    { code: "ln", label: "Lingala" },
    { code: "lt", label: "Lietuvių (Lithuanian)" },
    { code: "lg", label: "Luganda" },
    { code: "lb", label: "Lëtzebuergesch (Luxembourgish)" },
    { code: "mk", label: "Македонски (Macedonian)" },
    { code: "mai", label: "मैथिली (Maithili)" },
    { code: "mg", label: "Malagasy" },
    { code: "ms", label: "Bahasa Melayu (Malay)" },
    { code: "ml", label: "മലയാളം (Malayalam)" },
    { code: "mt", label: "Malti (Maltese)" },
    { code: "mi", label: "Māori" },
    { code: "mr", label: "मराठी (Marathi)" },
    { code: "mni-Mtei", label: "Manipuri (Meiteilon)" },
    { code: "lus", label: "Mizo" },
    { code: "mn", label: "Монгол (Mongolian)" },
    { code: "my", label: "မြန်မာ (Burmese)" },
    { code: "ne", label: "नेपाली (Nepali)" },
    { code: "no", label: "Norsk (Norwegian)" },
    { code: "or", label: "ଓଡ଼ିଆ (Odia)" },
    { code: "om", label: "Oromoo (Oromo)" },
    { code: "ps", label: "پښتو (Pashto)" },
    { code: "fa", label: "فارسی (Persian)" },
    { code: "pl", label: "Polski (Polish)" },
    { code: "pt", label: "Português (Portuguese)" },
    { code: "pa", label: "ਪੰਜਾਬੀ (Punjabi)" },
    { code: "qu", label: "Runasimi (Quechua)" },
    { code: "ro", label: "Română (Romanian)" },
    { code: "ru", label: "Русский (Russian)" },
    { code: "sm", label: "Gagana Samoa (Samoan)" },
    { code: "sa", label: "संस्कृतम् (Sanskrit)" },
    { code: "gd", label: "Gàidhlig (Scots Gaelic)" },
    { code: "nso", label: "Sepedi" },
    { code: "sr", label: "Српски (Serbian)" },
    { code: "st", label: "Sesotho" },
    { code: "sn", label: "ChiShona (Shona)" },
    { code: "sd", label: "سنڌي (Sindhi)" },
    { code: "si", label: "සිංහල (Sinhala)" },
    { code: "sk", label: "Slovenčina (Slovak)" },
    { code: "sl", label: "Slovenščina (Slovenian)" },
    { code: "so", label: "Soomaali (Somali)" },
    { code: "es", label: "Español (Spanish)" },
    { code: "su", label: "Basa Sunda (Sundanese)" },
    { code: "sw", label: "Kiswahili (Swahili)" },
    { code: "sv", label: "Svenska (Swedish)" },
    { code: "tg", label: "Тоҷикӣ (Tajik)" },
    { code: "ta", label: "தமிழ் (Tamil)" },
    { code: "tt", label: "Татарча (Tatar)" },
    { code: "te", label: "తెలుగు (Telugu)" },
    { code: "th", label: "ไทย (Thai)" },
    { code: "ti", label: "ትግርኛ (Tigrinya)" },
    { code: "ts", label: "Xitsonga (Tsonga)" },
    { code: "tr", label: "Türkçe (Turkish)" },
    { code: "tk", label: "Türkmençe (Turkmen)" },
    { code: "ak", label: "Twi" },
    { code: "uk", label: "Українська (Ukrainian)" },
    { code: "ur", label: "اردو (Urdu)" },
    { code: "ug", label: "ئۇيغۇرچە (Uyghur)" },
    { code: "uz", label: "Oʻzbek (Uzbek)" },
    { code: "vi", label: "Tiếng Việt (Vietnamese)" },
    { code: "cy", label: "Cymraeg (Welsh)" },
    { code: "xh", label: "isiXhosa (Xhosa)" },
    { code: "yi", label: "ייִדיש (Yiddish)" },
    { code: "yo", label: "Yorùbá (Yoruba)" },
    { code: "zu", label: "isiZulu (Zulu)" }
];

const LANG_BY_CODE = Object.fromEntries(GOOGLE_LANGUAGES.map(l => [l.code, l]));
const LANG_BY_LOWER = Object.fromEntries(GOOGLE_LANGUAGES.map(l => [l.code.toLowerCase(), l.code]));

const LANG_SEARCH_ALIASES = {
    ar: "عربي العربية",
    en: "انجليزي إنكليزي إنجليزي",
    "zh-CN": "صيني صينية مبسطة الصين",
    "zh-TW": "صيني صينية تقليدية تايوان",
    ja: "ياباني اليابانية اليابان",
    ko: "كوري الكورية كوريا",
    es: "اسباني إسباني إسبانية",
    fr: "فرنسي فرنسية فرنسا",
    de: "الماني ألماني ألمانية",
    tr: "تركي تركية تركيا",
    ru: "روسي روسية روسيا",
    pt: "برتغالي برتغالية البرازيل",
    it: "ايطالي إيطالي إيطالية",
    fa: "فارسي فارسية ايران",
    ur: "اردو أردو باكستان",
    hi: "هندي هندية الهند",
    id: "اندونيسي إندونيسي إندونيسية",
    uk: "اوكراني أوكراني أوكرانية",
    nl: "هولندي هولندية",
    pl: "بولندي بولندية",
    sv: "سويدي سويدية",
    no: "نرويجي نرويجية",
    da: "دنماركي دنماركية",
    fi: "فنلندي فنلندية",
    el: "يوناني يونانية",
    iw: "عبري عبرية",
    th: "تايلندي تايلاندي",
    vi: "فيتنامي فيتنامية"
};

const UI_LANGUAGES = [
    { code: "ar", nativeName: "العربية" },
    { code: "en", nativeName: "English" },
    { code: "zh-CN", nativeName: "简体中文" },
    { code: "zh-TW", nativeName: "繁體中文" },
    { code: "ja", nativeName: "日本語" },
    { code: "ko", nativeName: "한국어" },
    { code: "es", nativeName: "Español" },
    { code: "fr", nativeName: "Français" },
    { code: "de", nativeName: "Deutsch" },
    { code: "pt", nativeName: "Português" },
    { code: "ru", nativeName: "Русский" },
    { code: "tr", nativeName: "Türkçe" },
    { code: "it", nativeName: "Italiano" },
    { code: "pl", nativeName: "Polski" },
    { code: "nl", nativeName: "Nederlands" },
    { code: "id", nativeName: "Bahasa Indonesia" },
    { code: "vi", nativeName: "Tiếng Việt" },
    { code: "th", nativeName: "ไทย" },
    { code: "hi", nativeName: "हिन्दी" },
    { code: "uk", nativeName: "Українська" }
];

const UI_LANG_NAMES = Object.fromEntries(UI_LANGUAGES.map(l => [l.code, l.nativeName]));

const UI_TRANSLATIONS = {
    ar: {
        pluginDescription: "مترجم فوري لأي رسالة في ديسكورد أو أي نص لأكثر من 130 لغة بضغطة زر مع تبديل اللغة مباشرة 🌐",
        settingsTitle: "🌐 مترجم الرسائل الفوري",
        settingsSubtitle: "ترجمة أي رسالة في السيرفر أو الخاص لأكثر من 130 لغة بضغطة زر.",
        openQuickBtn: "🌐 فتح المترجم الحر (Alt + T)",
        howToUseTip: "طريقة الاستخدام: مرّر على أي رسالة واضغط أيقونة الترجمة 🌐، أو كلك يمين ← «ترجمة الرسالة» / «ترجمة إلى لغة أخرى».",
        defaultTargetLabel: "لغة الترجمة الافتراضية:",
        targetAutoOption: "تلقائي — لغة الديسكورد ({lang})",
        uiLanguageLabel: "لغة واجهة البلوقن:",
        uiAutoOption: "تلقائي — لغة الديسكورد ({lang})",
        providerLabel: "مزوّد الترجمة:",
        providerAuto: "تلقائي (Google PA + GTX احتياطي)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "إظهار زر الترجمة السريع عند تمرير الماوس على الرسالة",
        showToolbarToggle: "إظهار أيقونة المترجم الحر في الشريط العلوي",
        showContextToggle: "إضافة خيارات الترجمة لقائمة الكلك يمين على الرسائل",
        shortcutToggle: "اختصار الكيبورد (Alt + T) لفتح المترجم الحر",
        popularGroup: "الأكثر استخداماً",
        allLanguagesGroup: "جميع اللغات (133)",
        hoverTranslate: "ترجمة الرسالة",
        hoverHide: "إخفاء الترجمة",
        toolbarTitle: "مترجم الرسائل السريع (Alt + T)",
        ctxTranslate: "🌐 ترجمة ({lang})",
        ctxTranslateTo: "🌐 ترجمة إلى لغة أخرى...",
        ctxMoreLanguages: "🔍 اختيار من كل اللغات (130+)...",
        ctxHideTranslation: "✕ إخفاء الترجمة",
        translating: "جاري الترجمة...",
        translatedFrom: "مترجمة من {source} ← {target}",
        autoDetect: "كشف تلقائي",
        copyBtn: "📋 نسخ",
        copiedToast: "📋 تم نسخ الترجمة.",
        copyFailToast: "تعذر النسخ التلقائي للحافظة.",
        retryBtn: "🔄 إعادة المحاولة",
        closeLabel: "إغلاق",
        hideLabel: "إخفاء",
        noTextToast: "لا يوجد نص قابل للترجمة في هذه الرسالة.",
        translateError: "تعذر ترجمة النص حالياً — حاول مرة أخرى.",
        clearVisibleBtn: "🗑️ إخفاء الترجمات المعروضة ({count})",
        clearedToast: "تم إخفاء جميع الترجمات المعروضة.",
        modalTitle: "🌐 المترجم الفوري السريع",
        sourceLangLabel: "من لغة:",
        targetLangLabel: "إلى لغة:",
        swapTitle: "تبديل اللغتين",
        searchLangPlaceholder: "ابحث عن أي لغة (مثلاً: Chinese, صيني, Japanese...)",
        inputPlaceholder: "اكتب أو الصق أي نص أو رسالة تريد ترجمتها...",
        outputPlaceholder: "ستظهر الترجمة هنا...",
        translateNowBtn: "🌐 ترجمة الآن",
        grabDraftBtn: "📥 جلب من مربع الكتابة",
        insertChatBtn: "💬 إدراج في الشات",
        insertedToast: "💬 تم إدراج الترجمة في مربع الكتابة.",
        noDraftToast: "مربع الكتابة فارغ حالياً."
    },
    en: {
        pluginDescription: "Instant translator for any Discord message or custom text across 130+ languages with inline language switching 🌐",
        settingsTitle: "🌐 Message Translator",
        settingsSubtitle: "Translate any message in servers or DMs to 130+ languages in one click.",
        openQuickBtn: "🌐 Open Translator (Alt + T)",
        howToUseTip: "How to use: Hover over any message and click 🌐, or right-click → \"Translate\" / \"Translate to...\".",
        defaultTargetLabel: "Default Target Language:",
        targetAutoOption: "Auto — Discord Language ({lang})",
        uiLanguageLabel: "Plugin UI Language:",
        uiAutoOption: "Auto — Discord Language ({lang})",
        providerLabel: "Translation Service:",
        providerAuto: "Auto (Google PA + GTX Fallback)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Show 1-click translate icon when hovering over messages",
        showToolbarToggle: "Show quick translator icon in Discord's top toolbar",
        showContextToggle: "Add translate options to message right-click menu",
        shortcutToggle: "Keyboard shortcut (Alt + T) to open Quick Translator",
        popularGroup: "Popular Languages",
        allLanguagesGroup: "All Languages (133)",
        hoverTranslate: "Translate Message",
        hoverHide: "Hide Translation",
        toolbarTitle: "Quick Translator (Alt + T)",
        ctxTranslate: "🌐 Translate ({lang})",
        ctxTranslateTo: "🌐 Translate to...",
        ctxMoreLanguages: "🔍 Choose from all 130+ languages...",
        ctxHideTranslation: "✕ Hide Translation",
        translating: "Translating...",
        translatedFrom: "Translated from {source} → {target}",
        autoDetect: "Auto Detect",
        copyBtn: "📋 Copy",
        copiedToast: "📋 Translation copied.",
        copyFailToast: "Could not copy automatically to clipboard.",
        retryBtn: "🔄 Retry",
        closeLabel: "Close",
        hideLabel: "Hide",
        noTextToast: "No translatable text found in this message.",
        translateError: "Could not translate right now — please try again.",
        clearVisibleBtn: "🗑️ Hide Active Translations ({count})",
        clearedToast: "Cleared all displayed translations.",
        modalTitle: "🌐 Quick Message Translator",
        sourceLangLabel: "From:",
        targetLangLabel: "To:",
        swapTitle: "Swap languages",
        searchLangPlaceholder: "Filter languages (e.g., Arabic, Chinese, Japanese...)",
        inputPlaceholder: "Type or paste any text or message to translate...",
        outputPlaceholder: "Translation will appear here...",
        translateNowBtn: "🌐 Translate",
        grabDraftBtn: "📥 Grab Chat Draft",
        insertChatBtn: "💬 Insert into Chat",
        insertedToast: "💬 Translation inserted into chat box.",
        noDraftToast: "Chat input box is empty."
    },
    "zh-CN": {
        pluginDescription: "支持 130+ 种语言的 Discord 消息即时翻译插件，悬停或右键一键翻译并随时切换目标语言 🌐",
        settingsTitle: "🌐 即时消息翻译",
        settingsSubtitle: "一键将服务器或私信中的任意消息翻译为 130+ 种语言。",
        openQuickBtn: "🌐 打开快捷翻译器 (Alt + T)",
        howToUseTip: "使用方法：将鼠标悬停在任意消息上点击 🌐，或右键消息 →「翻译」/「翻译为其他语言...」。",
        defaultTargetLabel: "默认目标语言：",
        targetAutoOption: "自动 — 跟随 Discord ({lang})",
        uiLanguageLabel: "插件界面语言：",
        uiAutoOption: "自动 — 跟随 Discord ({lang})",
        providerLabel: "翻译引擎：",
        providerAuto: "自动 (Google PA + GTX 备用)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "悬停消息时显示一键翻译按钮",
        showToolbarToggle: "在顶部工具栏显示快捷翻译图标",
        showContextToggle: "在消息右键菜单中添加翻译选项",
        shortcutToggle: "使用快捷键 (Alt + T) 打开快捷翻译器",
        popularGroup: "常用语言",
        allLanguagesGroup: "全部语言 (133)",
        hoverTranslate: "翻译消息",
        hoverHide: "隐藏翻译",
        toolbarTitle: "快捷翻译器 (Alt + T)",
        ctxTranslate: "🌐 翻译 ({lang})",
        ctxTranslateTo: "🌐 翻译为...",
        ctxMoreLanguages: "🔍 从全部 130+ 种语言中选择...",
        ctxHideTranslation: "✕ 隐藏翻译",
        translating: "正在翻译...",
        translatedFrom: "从 {source} 翻译 → {target}",
        autoDetect: "自动检测",
        copyBtn: "📋 复制",
        copiedToast: "📋 已复制翻译内容。",
        copyFailToast: "无法自动复制到剪贴板。",
        retryBtn: "🔄 重试",
        closeLabel: "关闭",
        hideLabel: "隐藏",
        noTextToast: "该消息中没有可翻译的文本。",
        translateError: "暂时无法翻译 — 请稍后重试。",
        clearVisibleBtn: "🗑️ 隐藏全部已翻译卡片 ({count})",
        clearedToast: "已隐藏所有翻译卡片。",
        modalTitle: "🌐 快捷文本翻译器",
        sourceLangLabel: "源语言：",
        targetLangLabel: "目标语言：",
        swapTitle: "互换语言",
        searchLangPlaceholder: "搜索语言 (例如: Arabic, 中文, Japanese...)",
        inputPlaceholder: "输入或粘贴要翻译的任意文本或消息...",
        outputPlaceholder: "翻译结果将显示在这里...",
        translateNowBtn: "🌐 立即翻译",
        grabDraftBtn: "📥 获取输入框文本",
        insertChatBtn: "💬 插入到聊天框",
        insertedToast: "💬 已将翻译插入聊天输入框。",
        noDraftToast: "聊天输入框目前为空。"
    },
    "zh-TW": {
        pluginDescription: "支援 130+ 種語言的 Discord 訊息即時翻譯外掛，懸停或右鍵一鍵翻譯並隨時切換目標語言 🌐",
        settingsTitle: "🌐 即時訊息翻譯",
        settingsSubtitle: "一鍵將伺服器或私訊中的任意訊息翻譯為 130+ 種語言。",
        openQuickBtn: "🌐 開啟快捷翻譯器 (Alt + T)",
        howToUseTip: "使用方式：將滑鼠停在訊息上點擊 🌐，或右鍵訊息 →「翻譯」/「翻譯為其他語言...」。",
        defaultTargetLabel: "預設目標語言：",
        targetAutoOption: "自動 — 跟隨 Discord ({lang})",
        uiLanguageLabel: "外掛介面語言：",
        uiAutoOption: "自動 — 跟隨 Discord ({lang})",
        providerLabel: "翻譯引擎：",
        providerAuto: "自動 (Google PA + GTX 備援)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "滑鼠懸停訊息時顯示一鍵翻譯按鈕",
        showToolbarToggle: "在頂部工具列顯示快捷翻譯圖示",
        showContextToggle: "在訊息右鍵選單中加入翻譯選項",
        shortcutToggle: "使用快速鍵 (Alt + T) 開啟快捷翻譯器",
        popularGroup: "常用語言",
        allLanguagesGroup: "全部語言 (133)",
        hoverTranslate: "翻譯訊息",
        hoverHide: "隱藏翻譯",
        toolbarTitle: "快捷翻譯器 (Alt + T)",
        ctxTranslate: "🌐 翻譯 ({lang})",
        ctxTranslateTo: "🌐 翻譯為...",
        ctxMoreLanguages: "🔍 從全部 130+ 種語言中選擇...",
        ctxHideTranslation: "✕ 隱藏翻譯",
        translating: "翻譯中...",
        translatedFrom: "自 {source} 翻譯 → {target}",
        autoDetect: "自動偵測",
        copyBtn: "📋 複製",
        copiedToast: "📋 已複製翻譯內容。",
        copyFailToast: "無法自動複製到剪貼簿。",
        retryBtn: "🔄 重試",
        closeLabel: "關閉",
        hideLabel: "隱藏",
        noTextToast: "此訊息中沒有可翻譯的文字。",
        translateError: "暫時無法翻譯 — 請稍後重試。",
        clearVisibleBtn: "🗑️ 隱藏所有已翻譯卡片 ({count})",
        clearedToast: "已隱藏所有翻譯卡片。",
        modalTitle: "🌐 快捷文字翻譯器",
        sourceLangLabel: "來源語言：",
        targetLangLabel: "目標語言：",
        swapTitle: "互換語言",
        searchLangPlaceholder: "搜尋語言 (例如: Arabic, 中文, Japanese...)",
        inputPlaceholder: "輸入或貼上要翻譯的任意文字或訊息...",
        outputPlaceholder: "翻譯結果將顯示於此...",
        translateNowBtn: "🌐 立即翻譯",
        grabDraftBtn: "📥 取得輸入框文字",
        insertChatBtn: "💬 插入至聊天室",
        insertedToast: "💬 已將翻譯插入聊天輸入框。",
        noDraftToast: "聊天輸入框目前為空。"
    },
    ja: {
        pluginDescription: "130以上の言語に対応した Discord メッセージ即時翻訳プラグイン 🌐",
        settingsTitle: "🌐 メッセージ翻訳",
        settingsSubtitle: "サーバーやDMのメッセージをワンクリックで130以上の言語に翻訳します。",
        openQuickBtn: "🌐 クイック翻訳を開く (Alt + T)",
        howToUseTip: "使い方: メッセージにカーソルを合わせて 🌐 をクリック、または右クリック →「翻訳」/「別の言語に翻訳...」。",
        defaultTargetLabel: "既定の翻訳先言語:",
        targetAutoOption: "自動 — Discord の言語 ({lang})",
        uiLanguageLabel: "UI言語:",
        uiAutoOption: "自動 — Discord の言語 ({lang})",
        providerLabel: "翻訳エンジン:",
        providerAuto: "自動 (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "ホバー時に翻訳ボタンを表示",
        showToolbarToggle: "上部ツールバーに翻訳ボタンを表示",
        showContextToggle: "右クリックメニューに翻訳項目を追加",
        shortcutToggle: "ショートカット (Alt + T) で翻訳モーダルを開く",
        popularGroup: "よく使う言語",
        allLanguagesGroup: "すべての言語 (133)",
        hoverTranslate: "メッセージを翻訳",
        hoverHide: "翻訳を隠す",
        toolbarTitle: "クイック翻訳 (Alt + T)",
        ctxTranslate: "🌐 翻訳 ({lang})",
        ctxTranslateTo: "🌐 別の言語に翻訳...",
        ctxMoreLanguages: "🔍 130以上の言語から選択...",
        ctxHideTranslation: "✕ 翻訳を隠す",
        translating: "翻訳中...",
        translatedFrom: "{source} → {target} に翻訳",
        autoDetect: "自動検出",
        copyBtn: "📋 コピー",
        copiedToast: "📋 翻訳をコピーしました。",
        copyFailToast: "クリップボードへのコピーに失敗しました。",
        retryBtn: "🔄 再試行",
        closeLabel: "閉じる",
        hideLabel: "非表示",
        noTextToast: "翻訳できるテキストがありません。",
        translateError: "翻訳に失敗しました — もう一度お試しください。",
        clearVisibleBtn: "🗑️ 表示中の翻訳をすべて隠す ({count})",
        clearedToast: "表示中の翻訳をクリアしました。",
        modalTitle: "🌐 クイック翻訳",
        sourceLangLabel: "翻訳元:",
        targetLangLabel: "翻訳先:",
        swapTitle: "言語を入れ替え",
        searchLangPlaceholder: "言語を検索...",
        inputPlaceholder: "翻訳したいテキストを入力または貼り付け...",
        outputPlaceholder: "翻訳結果がここに表示されます...",
        translateNowBtn: "🌐 翻訳する",
        grabDraftBtn: "📥 入力欄のテキストを取得",
        insertChatBtn: "💬 チャット欄に挿入",
        insertedToast: "💬 チャット入力欄に挿入しました。",
        noDraftToast: "チャット入力欄が空です。"
    },
    ko: {
        pluginDescription: "130개 이상의 언어로 Discord 메시지를 즉시 번역하는 플러그인 🌐",
        settingsTitle: "🌐 메시지 번역기",
        settingsSubtitle: "서버나 DM의 모든 메시지를 클릭 한 번으로 130개 이상의 언어로 번역하세요.",
        openQuickBtn: "🌐 빠른 번역기 열기 (Alt + T)",
        howToUseTip: "사용법: 메시지에 마우스를 올려 🌐를 클릭하거나 우클릭 → «번역» / «다른 언어로 번역...».",
        defaultTargetLabel: "기본 번역 언어:",
        targetAutoOption: "자동 — Discord 언어 ({lang})",
        uiLanguageLabel: "플러그인 언어:",
        uiAutoOption: "자동 — Discord 언어 ({lang})",
        providerLabel: "번역 엔진:",
        providerAuto: "자동 (Google PA + GTX 백업)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "메시지 호버 시 번역 버튼 표시",
        showToolbarToggle: "상단 툴바에 빠른 번역 버튼 표시",
        showContextToggle: "메시지 우클릭 메뉴에 번역 옵션 추가",
        shortcutToggle: "단축키 (Alt + T)로 번역 창 열기",
        popularGroup: "자주 쓰는 언어",
        allLanguagesGroup: "전체 언어 (133)",
        hoverTranslate: "메시지 번역",
        hoverHide: "번역 숨기기",
        toolbarTitle: "빠른 번역기 (Alt + T)",
        ctxTranslate: "🌐 번역 ({lang})",
        ctxTranslateTo: "🌐 다른 언어로 번역...",
        ctxMoreLanguages: "🔍 130개 이상의 언어에서 선택...",
        ctxHideTranslation: "✕ 번역 숨기기",
        translating: "번역 중...",
        translatedFrom: "{source} → {target} 번역됨",
        autoDetect: "자동 감지",
        copyBtn: "📋 복사",
        copiedToast: "📋 번역이 복사되었습니다.",
        copyFailToast: "클립보드에 복사하지 못했습니다.",
        retryBtn: "🔄 다시 시도",
        closeLabel: "닫기",
        hideLabel: "숨기기",
        noTextToast: "번역할 수 있는 텍스트가 없습니다.",
        translateError: "지금 번역할 수 없습니다 — 다시 시도해주세요.",
        clearVisibleBtn: "🗑️ 표시된 번역 모두 숨기기 ({count})",
        clearedToast: "표시된 모든 번역을 지웠습니다.",
        modalTitle: "🌐 빠른 번역기",
        sourceLangLabel: "원본 언어:",
        targetLangLabel: "대상 언어:",
        swapTitle: "언어 바꾸기",
        searchLangPlaceholder: "언어 검색...",
        inputPlaceholder: "번역할 텍스트를 입력하거나 붙여넣으세요...",
        outputPlaceholder: "번역 결과가 여기에 표시됩니다...",
        translateNowBtn: "🌐 번역하기",
        grabDraftBtn: "📥 채팅 입력창 글 가져오기",
        insertChatBtn: "💬 채팅창에 넣기",
        insertedToast: "💬 채팅 입력창에 삽입되었습니다.",
        noDraftToast: "채팅 입력창이 비어 있습니다."
    },
    es: {
        pluginDescription: "Traductor instantáneo para cualquier mensaje de Discord o texto a más de 130 idiomas con selector rápido 🌐",
        settingsTitle: "🌐 Traductor de Mensajes",
        settingsSubtitle: "Traduce cualquier mensaje de servidores o MD a más de 130 idiomas con un clic.",
        openQuickBtn: "🌐 Abrir Traductor (Alt + T)",
        howToUseTip: "Uso: pasa el cursor sobre cualquier mensaje y pulsa 🌐, o clic derecho → «Traducir» / «Traducir a...».",
        defaultTargetLabel: "Idioma de destino predeterminado:",
        targetAutoOption: "Automático — Idioma de Discord ({lang})",
        uiLanguageLabel: "Idioma del plugin:",
        uiAutoOption: "Automático — Idioma de Discord ({lang})",
        providerLabel: "Proveedor:",
        providerAuto: "Automático (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Mostrar botón de traducción al pasar el cursor",
        showToolbarToggle: "Mostrar icono en la barra superior de Discord",
        showContextToggle: "Añadir opciones de traducción al menú contextual",
        shortcutToggle: "Atajo de teclado (Alt + T) para abrir traductor rápido",
        popularGroup: "Idiomas populares",
        allLanguagesGroup: "Todos los idiomas (133)",
        hoverTranslate: "Traducir mensaje",
        hoverHide: "Ocultar traducción",
        toolbarTitle: "Traductor rápido (Alt + T)",
        ctxTranslate: "🌐 Traducir ({lang})",
        ctxTranslateTo: "🌐 Traducir a...",
        ctxMoreLanguages: "🔍 Elegir entre más de 130 idiomas...",
        ctxHideTranslation: "✕ Ocultar traducción",
        translating: "Traduciendo...",
        translatedFrom: "Traducido de {source} → {target}",
        autoDetect: "Detección automática",
        copyBtn: "📋 Copiar",
        copiedToast: "📋 Traducción copiada.",
        copyFailToast: "No se pudo copiar al portapapeles.",
        retryBtn: "🔄 Reintentar",
        closeLabel: "Cerrar",
        hideLabel: "Ocultar",
        noTextToast: "No hay texto traducible en este mensaje.",
        translateError: "Error al traducir — inténtalo de nuevo.",
        clearVisibleBtn: "🗑️ Ocultar traducciones activas ({count})",
        clearedToast: "Traducciones ocultadas.",
        modalTitle: "🌐 Traductor Rápido",
        sourceLangLabel: "De:",
        targetLangLabel: "A:",
        swapTitle: "Intercambiar idiomas",
        searchLangPlaceholder: "Buscar idioma...",
        inputPlaceholder: "Escribe o pega el texto que quieras traducir...",
        outputPlaceholder: "La traducción aparecerá aquí...",
        translateNowBtn: "🌐 Traducir",
        grabDraftBtn: "📥 Traer borrador del chat",
        insertChatBtn: "💬 Insertar en el chat",
        insertedToast: "💬 Traducción insertada en el chat.",
        noDraftToast: "El cuadro de chat está vacío."
    },
    fr: {
        pluginDescription: "Traducteur instantané pour tout message Discord vers plus de 130 langues en un clic 🌐",
        settingsTitle: "🌐 Traducteur de Messages",
        settingsSubtitle: "Traduisez n'importe quel message de serveur ou MP dans plus de 130 langues.",
        openQuickBtn: "🌐 Ouvrir le traducteur (Alt + T)",
        howToUseTip: "Astuce : survolez un message et cliquez sur 🌐, ou clic droit → « Traduire » / « Traduire vers... ».",
        defaultTargetLabel: "Langue cible par défaut :",
        targetAutoOption: "Auto — Langue Discord ({lang})",
        uiLanguageLabel: "Langue de l'interface :",
        uiAutoOption: "Auto — Langue Discord ({lang})",
        providerLabel: "Moteur de traduction :",
        providerAuto: "Auto (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Afficher le bouton de traduction au survol des messages",
        showToolbarToggle: "Afficher le bouton dans la barre supérieure",
        showContextToggle: "Ajouter la traduction au menu contextuel",
        shortcutToggle: "Raccourci clavier (Alt + T) pour ouvrir le traducteur",
        popularGroup: "Langues populaires",
        allLanguagesGroup: "Toutes les langues (133)",
        hoverTranslate: "Traduire le message",
        hoverHide: "Masquer la traduction",
        toolbarTitle: "Traducteur rapide (Alt + T)",
        ctxTranslate: "🌐 Traduire ({lang})",
        ctxTranslateTo: "🌐 Traduire vers...",
        ctxMoreLanguages: "🔍 Choisir parmi 130+ langues...",
        ctxHideTranslation: "✕ Masquer la traduction",
        translating: "Traduction en cours...",
        translatedFrom: "Traduit de {source} → {target}",
        autoDetect: "Détection automatique",
        copyBtn: "📋 Copier",
        copiedToast: "📋 Traduction copiée.",
        copyFailToast: "Impossible de copier dans le presse-papiers.",
        retryBtn: "🔄 Réessayer",
        closeLabel: "Fermer",
        hideLabel: "Masquer",
        noTextToast: "Aucun texte traduisible dans ce message.",
        translateError: "Échec de la traduction — veuillez réessayer.",
        clearVisibleBtn: "🗑️ Masquer les traductions affichées ({count})",
        clearedToast: "Traductions masquées.",
        modalTitle: "🌐 Traducteur Rapide",
        sourceLangLabel: "De :",
        targetLangLabel: "Vers :",
        swapTitle: "Inverser les langues",
        searchLangPlaceholder: "Filtrer les langues...",
        inputPlaceholder: "Saisissez ou collez un texte à traduire...",
        outputPlaceholder: "La traduction s'affichera ici...",
        translateNowBtn: "🌐 Traduire",
        grabDraftBtn: "📥 Récupérer le brouillon",
        insertChatBtn: "💬 Insérer dans le chat",
        insertedToast: "💬 Traduction insérée dans le champ de texte.",
        noDraftToast: "Le champ de discussion est vide."
    },
    de: {
        pluginDescription: "Sofortübersetzer für jede Discord-Nachricht oder eigenen Text in über 130 Sprachen 🌐",
        settingsTitle: "🌐 Nachrichtenübersetzer",
        settingsSubtitle: "Übersetze Server- oder DM-Nachrichten mit einem Klick in über 130 Sprachen.",
        openQuickBtn: "🌐 Übersetzer öffnen (Alt + T)",
        howToUseTip: "Tipp: Nachricht überfahren und auf 🌐 klicken, oder Rechtsklick → „Übersetzen“ / „Übersetzen nach...“.",
        defaultTargetLabel: "Standard-Zielsprache:",
        targetAutoOption: "Automatisch — Discord-Sprache ({lang})",
        uiLanguageLabel: "Plugin-Oberflächensprache:",
        uiAutoOption: "Automatisch — Discord-Sprache ({lang})",
        providerLabel: "Übersetzungsdienst:",
        providerAuto: "Auto (Google PA + GTX Fallback)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Übersetzen-Button beim Überfahren von Nachrichten anzeigen",
        showToolbarToggle: "Schnellübersetzer in der oberen Leiste anzeigen",
        showContextToggle: "Übersetzungsoptionen zum Rechtsklick-Menü hinzufügen",
        shortcutToggle: "Tastenkürzel (Alt + T) für Schnellübersetzer",
        popularGroup: "Beliebte Sprachen",
        allLanguagesGroup: "Alle Sprachen (133)",
        hoverTranslate: "Nachricht übersetzen",
        hoverHide: "Übersetzung ausblenden",
        toolbarTitle: "Schnellübersetzer (Alt + T)",
        ctxTranslate: "🌐 Übersetzen ({lang})",
        ctxTranslateTo: "🌐 Übersetzen nach...",
        ctxMoreLanguages: "🔍 Aus über 130 Sprachen wählen...",
        ctxHideTranslation: "✕ Übersetzung ausblenden",
        translating: "Übersetze...",
        translatedFrom: "Übersetzt aus {source} → {target}",
        autoDetect: "Automatisch erkennen",
        copyBtn: "📋 Kopieren",
        copiedToast: "📋 Übersetzung kopiert.",
        copyFailToast: "Kopieren fehlgeschlagen.",
        retryBtn: "🔄 Erneut versuchen",
        closeLabel: "Schließen",
        hideLabel: "Ausblenden",
        noTextToast: "Kein übersetzbarer Text gefunden.",
        translateError: "Übersetzung fehlgeschlagen — bitte erneut versuchen.",
        clearVisibleBtn: "🗑️ Aktive Übersetzungen ausblenden ({count})",
        clearedToast: "Alle Übersetzungen ausgeblendet.",
        modalTitle: "🌐 Schnellübersetzer",
        sourceLangLabel: "Von:",
        targetLangLabel: "Nach:",
        swapTitle: "Sprachen tauschen",
        searchLangPlaceholder: "Sprache suchen...",
        inputPlaceholder: "Text zum Übersetzen eingeben oder einfügen...",
        outputPlaceholder: "Übersetzung erscheint hier...",
        translateNowBtn: "🌐 Übersetzen",
        grabDraftBtn: "📥 Chat-Entwurf holen",
        insertChatBtn: "💬 In Chat einfügen",
        insertedToast: "💬 Übersetzung in den Chat eingefügt.",
        noDraftToast: "Das Eingabefeld ist leer."
    },
    tr: {
        pluginDescription: "Discord'daki her mesajı veya metni 130+ dile anında çeviren eklenti 🌐",
        settingsTitle: "🌐 Mesaj Çevirici",
        settingsSubtitle: "Sunucu veya DM mesajlarını tek tıkla 130+ dile çevirin.",
        openQuickBtn: "🌐 Hızlı Çeviriciyi Aç (Alt + T)",
        howToUseTip: "Kullanım: Mesajın üzerine gelip 🌐 simgesine tıklayın veya sağ tık → «Çevir» / «Şu dile çevir...».",
        defaultTargetLabel: "Varsayılan Hedef Dil:",
        targetAutoOption: "Otomatik — Discord Dili ({lang})",
        uiLanguageLabel: "Eklenti Arayüz Dili:",
        uiAutoOption: "Otomatik — Discord Dili ({lang})",
        providerLabel: "Çeviri Sağlayıcısı:",
        providerAuto: "Otomatik (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Mesajın üzerine gelince hızlı çeviri butonunu göster",
        showToolbarToggle: "Üst araç çubuğunda hızlı çeviri simgesini göster",
        showContextToggle: "Sağ tık menüsüne çeviri seçeneklerini ekle",
        shortcutToggle: "Hızlı çevirici klavye kısayolu (Alt + T)",
        popularGroup: "Popüler Diller",
        allLanguagesGroup: "Tüm Diller (133)",
        hoverTranslate: "Mesajı Çevir",
        hoverHide: "Çeviriyi Gizle",
        toolbarTitle: "Hızlı Çevirici (Alt + T)",
        ctxTranslate: "🌐 Çevir ({lang})",
        ctxTranslateTo: "🌐 Şu dile çevir...",
        ctxMoreLanguages: "🔍 130+ dilden seç...",
        ctxHideTranslation: "✕ Çeviriyi Gizle",
        translating: "Çevriliyor...",
        translatedFrom: "{source} → {target} çevirisi",
        autoDetect: "Otomatik Algıla",
        copyBtn: "📋 Kopyala",
        copiedToast: "📋 Çeviri kopyalandı.",
        copyFailToast: "Panoya kopyalanamadı.",
        retryBtn: "🔄 Tekrar Dene",
        closeLabel: "Kapat",
        hideLabel: "Gizle",
        noTextToast: "Bu mesajda çevrilecek metin yok.",
        translateError: "Şu anda çeviri yapılamadı — lütfen tekrar deneyin.",
        clearVisibleBtn: "🗑️ Açık Çevirileri Gizle ({count})",
        clearedToast: "Tüm görünen çeviriler gizlendi.",
        modalTitle: "🌐 Hızlı Metin Çevirici",
        sourceLangLabel: "Kaynak:",
        targetLangLabel: "Hedef:",
        swapTitle: "Dilleri değiştir",
        searchLangPlaceholder: "Dil ara...",
        inputPlaceholder: "Çevirmek istediğiniz metni yazın veya yapıştırın...",
        outputPlaceholder: "Çeviri burada görünecek...",
        translateNowBtn: "🌐 Çevir",
        grabDraftBtn: "📥 Yazı Kutusundan Al",
        insertChatBtn: "💬 Sohbete Ekle",
        insertedToast: "💬 Çeviri sohbet kutusuna eklendi.",
        noDraftToast: "Sohbet kutusu şu an boş."
    },
    ru: {
        pluginDescription: "Мгновенный переводчик любых сообщений Discord и текста на 130+ языков в один клик 🌐",
        settingsTitle: "🌐 Переводчик сообщений",
        settingsSubtitle: "Переводите сообщения на серверах и в ЛС на 130+ языков одним нажатием.",
        openQuickBtn: "🌐 Открыть переводчик (Alt + T)",
        howToUseTip: "Как использовать: наведите на сообщение и нажмите 🌐, или ПКМ → «Перевести» / «Перевести на...».",
        defaultTargetLabel: "Язык перевода по умолчанию:",
        targetAutoOption: "Авто — Язык Discord ({lang})",
        uiLanguageLabel: "Язык интерфейса плагина:",
        uiAutoOption: "Авто — Язык Discord ({lang})",
        providerLabel: "Сервис перевода:",
        providerAuto: "Авто (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Показывать кнопку перевода при наведении на сообщение",
        showToolbarToggle: "Показывать кнопку переводчика на верхней панели",
        showContextToggle: "Добавить перевод в контекстное меню сообщения",
        shortcutToggle: "Горячая клавиша (Alt + T) для быстрого переводчика",
        popularGroup: "Популярные языки",
        allLanguagesGroup: "Все языки (133)",
        hoverTranslate: "Перевести сообщение",
        hoverHide: "Скрыть перевод",
        toolbarTitle: "Быстрый переводчик (Alt + T)",
        ctxTranslate: "🌐 Перевести ({lang})",
        ctxTranslateTo: "🌐 Перевести на...",
        ctxMoreLanguages: "🔍 Выбрать из 130+ языков...",
        ctxHideTranslation: "✕ Скрыть перевод",
        translating: "Перевод...",
        translatedFrom: "Переведено: {source} → {target}",
        autoDetect: "Автоопределение",
        copyBtn: "📋 Копировать",
        copiedToast: "📋 Перевод скопирован.",
        copyFailToast: "Не удалось скопировать в буфер обмена.",
        retryBtn: "🔄 Повторить",
        closeLabel: "Закрыть",
        hideLabel: "Скрыть",
        noTextToast: "В сообщении нет текста для перевода.",
        translateError: "Не удалось перевести — попробуйте ещё раз.",
        clearVisibleBtn: "🗑️ Скрыть все переводы ({count})",
        clearedToast: "Все отображаемые переводы скрыты.",
        modalTitle: "🌐 Быстрый переводчик",
        sourceLangLabel: "С языка:",
        targetLangLabel: "На язык:",
        swapTitle: "Поменять языки местами",
        searchLangPlaceholder: "Поиск языка...",
        inputPlaceholder: "Введите или вставьте текст для перевода...",
        outputPlaceholder: "Перевод появится здесь...",
        translateNowBtn: "🌐 Перевести",
        grabDraftBtn: "📥 Взять из поля ввода",
        insertChatBtn: "💬 Вставить в чат",
        insertedToast: "💬 Перевод вставлен в поле ввода.",
        noDraftToast: "Поле ввода пустое."
    },
    pt: {
        pluginDescription: "Tradutor instantâneo para qualquer mensagem do Discord ou texto para mais de 130 idiomas 🌐",
        settingsTitle: "🌐 Tradutor de Mensagens",
        settingsSubtitle: "Traduza qualquer mensagem de servidores ou DMs para mais de 130 idiomas com um clique.",
        openQuickBtn: "🌐 Abrir Tradutor (Alt + T)",
        howToUseTip: "Como usar: passe o mouse sobre a mensagem e clique em 🌐, ou botão direito → «Traduzir» / «Traduzir para...».",
        defaultTargetLabel: "Idioma de destino padrão:",
        targetAutoOption: "Automático — Idioma do Discord ({lang})",
        uiLanguageLabel: "Idioma do plugin:",
        uiAutoOption: "Automático — Idioma do Discord ({lang})",
        providerLabel: "Serviço de tradução:",
        providerAuto: "Automático (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Mostrar botão de tradução ao passar o mouse",
        showToolbarToggle: "Mostrar botão na barra superior do Discord",
        showContextToggle: "Adicionar opções de tradução ao menu de contexto",
        shortcutToggle: "Atalho (Alt + T) para abrir tradutor rápido",
        popularGroup: "Idiomas populares",
        allLanguagesGroup: "Todos os idiomas (133)",
        hoverTranslate: "Traduzir mensagem",
        hoverHide: "Ocultar tradução",
        toolbarTitle: "Tradutor Rápido (Alt + T)",
        ctxTranslate: "🌐 Traduzir ({lang})",
        ctxTranslateTo: "🌐 Traduzir para...",
        ctxMoreLanguages: "🔍 Escolher entre 130+ idiomas...",
        ctxHideTranslation: "✕ Ocultar tradução",
        translating: "Traduzindo...",
        translatedFrom: "Traduzido de {source} → {target}",
        autoDetect: "Detectar idioma",
        copyBtn: "📋 Copiar",
        copiedToast: "📋 Tradução copiada.",
        copyFailToast: "Falha ao copiar para a área de transferência.",
        retryBtn: "🔄 Tentar novamente",
        closeLabel: "Fechar",
        hideLabel: "Ocultar",
        noTextToast: "Nenhum texto traduzível encontrado.",
        translateError: "Não foi possível traduzir — tente novamente.",
        clearVisibleBtn: "🗑️ Ocultar traduções ativas ({count})",
        clearedToast: "Traduções ocultadas.",
        modalTitle: "🌐 Tradutor Rápido",
        sourceLangLabel: "De:",
        targetLangLabel: "Para:",
        swapTitle: "Inverter idiomas",
        searchLangPlaceholder: "Filtrar idiomas...",
        inputPlaceholder: "Digite ou cole qualquer texto para traduzir...",
        outputPlaceholder: "A tradução aparecerá aqui...",
        translateNowBtn: "🌐 Traduzir",
        grabDraftBtn: "📥 Pegar rascunho do chat",
        insertChatBtn: "💬 Inserir no chat",
        insertedToast: "💬 Tradução inserida no chat.",
        noDraftToast: "A caixa de chat está vazia."
    },
    it: {
        pluginDescription: "Traduttore istantaneo per qualsiasi messaggio Discord o testo in oltre 130 lingue 🌐",
        settingsTitle: "🌐 Traduttore Messaggi",
        settingsSubtitle: "Traduci qualsiasi messaggio da server o DM in oltre 130 lingue con un clic.",
        openQuickBtn: "🌐 Apri Traduttore (Alt + T)",
        howToUseTip: "Uso: passa il mouse su un messaggio e clicca 🌐, oppure tasto destro → «Traduci» / «Traduci in...».",
        defaultTargetLabel: "Lingua di destinazione predefinita:",
        targetAutoOption: "Automatica — Lingua Discord ({lang})",
        uiLanguageLabel: "Lingua interfaccia plugin:",
        uiAutoOption: "Automatica — Lingua Discord ({lang})",
        providerLabel: "Servizio di traduzione:",
        providerAuto: "Automatico (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Mostra icona traduzione rapida al passaggio del mouse",
        showToolbarToggle: "Mostra icona traduttore nella barra superiore",
        showContextToggle: "Aggiungi opzioni traduzione al menu contestuale",
        shortcutToggle: "Scorciatoia (Alt + T) per aprire il traduttore rapido",
        popularGroup: "Lingue popolari",
        allLanguagesGroup: "Tutte le lingue (133)",
        hoverTranslate: "Traduci messaggio",
        hoverHide: "Nascondi traduzione",
        toolbarTitle: "Traduttore rapido (Alt + T)",
        ctxTranslate: "🌐 Traduci ({lang})",
        ctxTranslateTo: "🌐 Traduci in...",
        ctxMoreLanguages: "🔍 Scegli tra 130+ lingue...",
        ctxHideTranslation: "✕ Nascondi traduzione",
        translating: "Traduzione in corso...",
        translatedFrom: "Tradotto da {source} → {target}",
        autoDetect: "Rilevamento automatico",
        copyBtn: "📋 Copia",
        copiedToast: "📋 Traduzione copiata.",
        copyFailToast: "Copia negli appunti non riuscita.",
        retryBtn: "🔄 Riprova",
        closeLabel: "Chiudi",
        hideLabel: "Nascondi",
        noTextToast: "Nessun testo traducibile trovato.",
        translateError: "Impossibile tradurre al momento — riprova.",
        clearVisibleBtn: "🗑️ Nascondi traduzioni attive ({count})",
        clearedToast: "Tutte le traduzioni nascoste.",
        modalTitle: "🌐 Traduttore Rapido",
        sourceLangLabel: "Da:",
        targetLangLabel: "A:",
        swapTitle: "Scambia lingue",
        searchLangPlaceholder: "Filtra lingue...",
        inputPlaceholder: "Scrivi o incolla il testo da tradurre...",
        outputPlaceholder: "La traduzione apparirà qui...",
        translateNowBtn: "🌐 Traduci",
        grabDraftBtn: "📥 Prendi bozza chat",
        insertChatBtn: "💬 Inserisci in chat",
        insertedToast: "💬 Traduzione inserita nella chat.",
        noDraftToast: "La casella della chat è vuota."
    },
    pl: {
        pluginDescription: "Natychmiastowy tłumacz dowolnej wiadomości Discord na ponad 130 języków jednym kliknięciem 🌐",
        settingsTitle: "🌐 Tłumacz Wiadomości",
        settingsSubtitle: "Tłumacz wiadomości na serwerach i w DM na ponad 130 języków.",
        openQuickBtn: "🌐 Otwórz Tłumacz (Alt + T)",
        howToUseTip: "Użycie: najedź na wiadomość i kliknij 🌐 lub PPM → «Przetłumacz» / «Przetłumacz na...».",
        defaultTargetLabel: "Domyślny język docelowy:",
        targetAutoOption: "Automatycznie — Język Discorda ({lang})",
        uiLanguageLabel: "Język interfejsu wtyczki:",
        uiAutoOption: "Automatycznie — Język Discorda ({lang})",
        providerLabel: "Silnik tłumaczenia:",
        providerAuto: "Automatyczny (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Pokaż przycisk tłumaczenia po najechaniu na wiadomość",
        showToolbarToggle: "Pokaż ikonę tłumacza na górnym pasku",
        showContextToggle: "Dodaj opcje tłumaczenia do menu kontekstowego",
        shortcutToggle: "Skrót (Alt + T) otwierający szybki tłumacz",
        popularGroup: "Popularne języki",
        allLanguagesGroup: "Wszystkie języki (133)",
        hoverTranslate: "Przetłumacz wiadomość",
        hoverHide: "Ukryj tłumaczenie",
        toolbarTitle: "Szybki Tłumacz (Alt + T)",
        ctxTranslate: "🌐 Przetłumacz ({lang})",
        ctxTranslateTo: "🌐 Przetłumacz na...",
        ctxMoreLanguages: "🔍 Wybierz spośród 130+ języków...",
        ctxHideTranslation: "✕ Ukryj tłumaczenie",
        translating: "Tłumaczenie...",
        translatedFrom: "Przetłumaczono z {source} → {target}",
        autoDetect: "Wykryj automatycznie",
        copyBtn: "📋 Kopiuj",
        copiedToast: "📋 Skopiowano tłumaczenie.",
        copyFailToast: "Nie udało się skopiować do schowka.",
        retryBtn: "🔄 Ponów",
        closeLabel: "Zamknij",
        hideLabel: "Ukryj",
        noTextToast: "Brak tekstu do przetłumaczenia.",
        translateError: "Nie można teraz przetłumaczyć — spróbuj ponownie.",
        clearVisibleBtn: "🗑️ Ukryj aktywne tłumaczenia ({count})",
        clearedToast: "Ukryto wszystkie tłumaczenia.",
        modalTitle: "🌐 Szybki Tłumacz",
        sourceLangLabel: "Z:",
        targetLangLabel: "Na:",
        swapTitle: "Zamień języki",
        searchLangPlaceholder: "Szukaj języka...",
        inputPlaceholder: "Wpisz lub wklej tekst do przetłumaczenia...",
        outputPlaceholder: "Tłumaczenie pojawi się tutaj...",
        translateNowBtn: "🌐 Tłumacz",
        grabDraftBtn: "📥 Pobierz z pola czatu",
        insertChatBtn: "💬 Wstaw na czat",
        insertedToast: "💬 Wstawiono tłumaczenie do pola czatu.",
        noDraftToast: "Pole czatu jest puste."
    },
    nl: {
        pluginDescription: "Directe vertaler voor elk Discord-bericht of eigen tekst in meer dan 130 talen 🌐",
        settingsTitle: "🌐 Berichtenvertaler",
        settingsSubtitle: "Vertaal elk bericht in servers of DM's met één klik naar 130+ talen.",
        openQuickBtn: "🌐 Vertaler Openen (Alt + T)",
        howToUseTip: "Gebruik: zweef over een bericht en klik op 🌐, of rechtsklik → «Vertalen» / «Vertalen naar...».",
        defaultTargetLabel: "Standaard doeltaal:",
        targetAutoOption: "Automatisch — Discord-taal ({lang})",
        uiLanguageLabel: "Taal van plug-in:",
        uiAutoOption: "Automatisch — Discord-taal ({lang})",
        providerLabel: "Vertaalservice:",
        providerAuto: "Automatisch (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Vertaalknop tonen bij zweven over bericht",
        showToolbarToggle: "Snelle vertaalknop tonen in bovenste balk",
        showContextToggle: "Vertaalopties toevoegen aan contextmenu",
        shortcutToggle: "Sneltoets (Alt + T) voor snelle vertaler",
        popularGroup: "Populaire talen",
        allLanguagesGroup: "Alle talen (133)",
        hoverTranslate: "Bericht vertalen",
        hoverHide: "Vertaling verbergen",
        toolbarTitle: "Snelle Vertaler (Alt + T)",
        ctxTranslate: "🌐 Vertalen ({lang})",
        ctxTranslateTo: "🌐 Vertalen naar...",
        ctxMoreLanguages: "🔍 Kies uit 130+ talen...",
        ctxHideTranslation: "✕ Vertaling verbergen",
        translating: "Vertalen...",
        translatedFrom: "Vertaald uit {source} → {target}",
        autoDetect: "Automatisch herkennen",
        copyBtn: "📋 Kopiëren",
        copiedToast: "📋 Vertaling gekopieerd.",
        copyFailToast: "Kopiëren naar klembord mislukt.",
        retryBtn: "🔄 Opnieuw",
        closeLabel: "Sluiten",
        hideLabel: "Verbergen",
        noTextToast: "Geen vertaalbare tekst gevonden.",
        translateError: "Vertalen mislukt — probeer het opnieuw.",
        clearVisibleBtn: "🗑️ Actieve vertalingen verbergen ({count})",
        clearedToast: "Alle vertalingen verborgen.",
        modalTitle: "🌐 Snelle Vertaler",
        sourceLangLabel: "Van:",
        targetLangLabel: "Naar:",
        swapTitle: "Talen wisselen",
        searchLangPlaceholder: "Zoek taal...",
        inputPlaceholder: "Typ of plak tekst om te vertalen...",
        outputPlaceholder: "Vertaling verschijnt hier...",
        translateNowBtn: "🌐 Vertalen",
        grabDraftBtn: "📥 Haal concept uit chat",
        insertChatBtn: "💬 Invoegen in chat",
        insertedToast: "💬 Vertaling ingevoegd in chatvak.",
        noDraftToast: "Het chatvak is leeg."
    },
    id: {
        pluginDescription: "Penerjemah instan untuk pesan Discord atau teks apa saja ke 130+ bahasa dalam satu klik 🌐",
        settingsTitle: "🌐 Penerjemah Pesan",
        settingsSubtitle: "Terjemahkan pesan di server atau DM ke 130+ bahasa dengan satu klik.",
        openQuickBtn: "🌐 Buka Penerjemah (Alt + T)",
        howToUseTip: "Cara pakai: arahkan kursor ke pesan lalu klik 🌐, atau klik kanan → «Terjemahkan» / «Terjemahkan ke...».",
        defaultTargetLabel: "Bahasa target default:",
        targetAutoOption: "Otomatis — Bahasa Discord ({lang})",
        uiLanguageLabel: "Bahasa antarmuka plugin:",
        uiAutoOption: "Otomatis — Bahasa Discord ({lang})",
        providerLabel: "Layanan terjemahan:",
        providerAuto: "Otomatis (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Tampilkan tombol terjemahkan saat kursor di atas pesan",
        showToolbarToggle: "Tampilkan ikon penerjemah cepat di bilah atas",
        showContextToggle: "Tambahkan opsi terjemahan di menu klik kanan",
        shortcutToggle: "Pintasan keyboard (Alt + T) untuk membuka penerjemah",
        popularGroup: "Bahasa Populer",
        allLanguagesGroup: "Semua Bahasa (133)",
        hoverTranslate: "Terjemahkan Pesan",
        hoverHide: "Sembunyikan Terjemahan",
        toolbarTitle: "Penerjemah Cepat (Alt + T)",
        ctxTranslate: "🌐 Terjemahkan ({lang})",
        ctxTranslateTo: "🌐 Terjemahkan ke...",
        ctxMoreLanguages: "🔍 Pilih dari 130+ bahasa...",
        ctxHideTranslation: "✕ Sembunyikan Terjemahan",
        translating: "Menerjemahkan...",
        translatedFrom: "Diterjemahkan dari {source} → {target}",
        autoDetect: "Deteksi Otomatis",
        copyBtn: "📋 Salin",
        copiedToast: "📋 Terjemahan disalin.",
        copyFailToast: "Gagal menyalin ke papan klip.",
        retryBtn: "🔄 Coba Lagi",
        closeLabel: "Tutup",
        hideLabel: "Sembunyikan",
        noTextToast: "Tidak ada teks yang dapat diterjemahkan.",
        translateError: "Gagal menerjemahkan saat ini — coba lagi.",
        clearVisibleBtn: "🗑️ Sembunyikan Semua Terjemahan ({count})",
        clearedToast: "Semua terjemahan disembunyikan.",
        modalTitle: "🌐 Penerjemah Cepat",
        sourceLangLabel: "Dari:",
        targetLangLabel: "Ke:",
        swapTitle: "Tukar bahasa",
        searchLangPlaceholder: "Cari bahasa...",
        inputPlaceholder: "Ketik atau tempel teks untuk diterjemahkan...",
        outputPlaceholder: "Hasil terjemahan akan muncul di sini...",
        translateNowBtn: "🌐 Terjemahkan",
        grabDraftBtn: "📥 Ambil dari Kotak Chat",
        insertChatBtn: "💬 Masukkan ke Chat",
        insertedToast: "💬 Terjemahan dimasukkan ke kotak chat.",
        noDraftToast: "Kotak chat masih kosong."
    },
    vi: {
        pluginDescription: "Trình dịch nhanh cho mọi tin nhắn Discord hoặc văn bản sang hơn 130 ngôn ngữ chỉ với 1 nhấp chuột 🌐",
        settingsTitle: "🌐 Trình Dịch Tin Nhắn",
        settingsSubtitle: "Dịch mọi tin nhắn trong máy chủ hoặc tin nhắn riêng sang 130+ ngôn ngữ.",
        openQuickBtn: "🌐 Mở Trình Dịch (Alt + T)",
        howToUseTip: "Cách dùng: Di chuột vào tin nhắn và nhấn 🌐, hoặc chuột phải → «Dịch» / «Dịch sang...».",
        defaultTargetLabel: "Ngôn ngữ đích mặc định:",
        targetAutoOption: "Tự động — Theo Discord ({lang})",
        uiLanguageLabel: "Ngôn ngữ giao diện:",
        uiAutoOption: "Tự động — Theo Discord ({lang})",
        providerLabel: "Nguồn dịch:",
        providerAuto: "Tự động (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Hiện nút dịch nhanh khi di chuột qua tin nhắn",
        showToolbarToggle: "Hiện nút trình dịch nhanh trên thanh công cụ",
        showContextToggle: "Thêm tùy chọn dịch vào menu chuột phải",
        shortcutToggle: "Phím tắt (Alt + T) mở trình dịch nhanh",
        popularGroup: "Ngôn ngữ phổ biến",
        allLanguagesGroup: "Tất cả ngôn ngữ (133)",
        hoverTranslate: "Dịch tin nhắn",
        hoverHide: "Ẩn bản dịch",
        toolbarTitle: "Trình Dịch Nhanh (Alt + T)",
        ctxTranslate: "🌐 Dịch ({lang})",
        ctxTranslateTo: "🌐 Dịch sang...",
        ctxMoreLanguages: "🔍 Chọn trong 130+ ngôn ngữ...",
        ctxHideTranslation: "✕ Ẩn bản dịch",
        translating: "Đang dịch...",
        translatedFrom: "Dịch từ {source} → {target}",
        autoDetect: "Tự nhận diện",
        copyBtn: "📋 Sao chép",
        copiedToast: "📋 Đã sao chép bản dịch.",
        copyFailToast: "Không thể sao chép vào bộ nhớ tạm.",
        retryBtn: "🔄 Thử lại",
        closeLabel: "Đóng",
        hideLabel: "Ẩn",
        noTextToast: "Không có văn bản để dịch.",
        translateError: "Không thể dịch lúc này — vui lòng thử lại.",
        clearVisibleBtn: "🗑️ Ẩn tất cả bản dịch ({count})",
        clearedToast: "Đã ẩn toàn bộ bản dịch.",
        modalTitle: "🌐 Trình Dịch Nhanh",
        sourceLangLabel: "Từ:",
        targetLangLabel: "Sang:",
        swapTitle: "Đổi ngôn ngữ",
        searchLangPlaceholder: "Tìm ngôn ngữ...",
        inputPlaceholder: "Nhập hoặc dán văn bản cần dịch...",
        outputPlaceholder: "Kết quả dịch sẽ hiển thị tại đây...",
        translateNowBtn: "🌐 Dịch ngay",
        grabDraftBtn: "📥 Lấy từ ô chat",
        insertChatBtn: "💬 Chèn vào ô chat",
        insertedToast: "💬 Đã chèn bản dịch vào ô chat.",
        noDraftToast: "Ô nhập chat hiện đang trống."
    },
    th: {
        pluginDescription: "ตัวแปลข้อความ Discord แบบทันทีสำหรับทุกข้อความหรือข้อความใดๆ กว่า 130 ภาษาในคลิกเดียว 🌐",
        settingsTitle: "🌐 ตัวแปลข้อความ",
        settingsSubtitle: "แปลข้อความในเซิร์ฟเวอร์หรือแชทส่วนตัวเป็น 130+ ภาษาในคลิกเดียว",
        openQuickBtn: "🌐 เปิดตัวแปลด่วน (Alt + T)",
        howToUseTip: "วิธีใช้: วางเมาส์บนข้อความแล้วคลิก 🌐 หรือคลิกขวา → «แปลข้อความ» / «แปลเป็นภาษาอื่น...»",
        defaultTargetLabel: "ภาษาเป้าหมายเริ่มต้น:",
        targetAutoOption: "อัตโนมัติ — ตามภาษา Discord ({lang})",
        uiLanguageLabel: "ภาษาของปลั๊กอิน:",
        uiAutoOption: "อัตโนมัติ — ตามภาษา Discord ({lang})",
        providerLabel: "ผู้ให้บริการแปล:",
        providerAuto: "อัตโนมัติ (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "แสดงปุ่มแปลคลิกเดียวเมื่อวางเมาส์บนข้อความ",
        showToolbarToggle: "แสดงไอคอนตัวแปลด่วนบนแถบเครื่องมือด้านบน",
        showContextToggle: "เพิ่มตัวเลือกการแปลในเมนูคลิกขวา",
        shortcutToggle: "คีย์ลัด (Alt + T) เปิดตัวแปลด่วน",
        popularGroup: "ภาษายอดนิยม",
        allLanguagesGroup: "ทุกภาษา (133)",
        hoverTranslate: "แปลข้อความ",
        hoverHide: "ซ่อนคำแปล",
        toolbarTitle: "ตัวแปลด่วน (Alt + T)",
        ctxTranslate: "🌐 แปล ({lang})",
        ctxTranslateTo: "🌐 แปลเป็นภาษาอื่น...",
        ctxMoreLanguages: "🔍 เลือกจาก 130+ ภาษา...",
        ctxHideTranslation: "✕ ซ่อนคำแปล",
        translating: "กำลังแปล...",
        translatedFrom: "แปลจาก {source} → {target}",
        autoDetect: "ตรวจจับอัตโนมัติ",
        copyBtn: "📋 คัดลอก",
        copiedToast: "📋 คัดลอกคำแปลแล้ว",
        copyFailToast: "ไม่สามารถคัดลอกอัตโนมัติได้",
        retryBtn: "🔄 ลองใหม่",
        closeLabel: "ปิด",
        hideLabel: "ซ่อน",
        noTextToast: "ไม่พบข้อความที่แปลได้",
        translateError: "ไม่สามารถแปลได้ในขณะนี้ — โปรดลองอีกครั้ง",
        clearVisibleBtn: "🗑️ ซ่อนคำแปลทั้งหมด ({count})",
        clearedToast: "ซ่อนคำแปลทั้งหมดแล้ว",
        modalTitle: "🌐 ตัวแปลข้อความด่วน",
        sourceLangLabel: "จากภาษา:",
        targetLangLabel: "เป็นภาษา:",
        swapTitle: "สลับภาษา",
        searchLangPlaceholder: "ค้นหาภาษา...",
        inputPlaceholder: "พิมพ์หรือวางข้อความที่ต้องการแปล...",
        outputPlaceholder: "คำแปลจะแสดงที่นี่...",
        translateNowBtn: "🌐 แปลเลย",
        grabDraftBtn: "📥 ดึงข้อความจากช่องแชท",
        insertChatBtn: "💬 ใส่ลงในช่องแชท",
        insertedToast: "💬 ใส่คำแปลลงในช่องแชทแล้ว",
        noDraftToast: "ช่องแชทว่างเปล่า"
    },
    hi: {
        pluginDescription: "किसी भी Discord संदेश या टेक्स्ट को 130+ भाषाओं में एक क्लिक में अनुवाद करने वाला प्लगइन 🌐",
        settingsTitle: "🌐 संदेश अनुवादक",
        settingsSubtitle: "सर्वर या DM के किसी भी संदेश को 130+ भाषाओं में तुरंत अनुवाद करें।",
        openQuickBtn: "🌐 अनुवादक खोलें (Alt + T)",
        howToUseTip: "कैसे उपयोग करें: किसी भी संदेश पर माउस ले जाकर 🌐 पर क्लिक करें, या राइट-क्लिक → «अनुवाद करें» / «अन्य भाषा में अनुवाद करें...»।",
        defaultTargetLabel: "डिफ़ॉल्ट लक्ष्य भाषा:",
        targetAutoOption: "ऑटो — Discord भाषा ({lang})",
        uiLanguageLabel: "प्लगइन भाषा:",
        uiAutoOption: "ऑटो — Discord भाषा ({lang})",
        providerLabel: "अनुवाद सेवा:",
        providerAuto: "ऑटो (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "संदेश पर होवर करने पर अनुवाद बटन दिखाएँ",
        showToolbarToggle: "ऊपरी टूलबार में त्वरित अनुवादक आइकन दिखाएँ",
        showContextToggle: "राइट-क्लिक मेनू में अनुवाद विकल्प जोड़ें",
        shortcutToggle: "त्वरित अनुवादक खोलने का शॉर्टकट (Alt + T)",
        popularGroup: "लोकप्रिय भाषाएँ",
        allLanguagesGroup: "सभी भाषाएँ (133)",
        hoverTranslate: "संदेश का अनुवाद करें",
        hoverHide: "अनुवाद छुपाएँ",
        toolbarTitle: "त्वरित अनुवादक (Alt + T)",
        ctxTranslate: "🌐 अनुवाद करें ({lang})",
        ctxTranslateTo: "🌐 भाषा चुनकर अनुवाद करें...",
        ctxMoreLanguages: "🔍 130+ भाषाओं में से चुनें...",
        ctxHideTranslation: "✕ अनुवाद छुपाएँ",
        translating: "अनुवाद हो रहा है...",
        translatedFrom: "{source} से {target} में अनुवादित",
        autoDetect: "स्वतः पहचानें",
        copyBtn: "📋 कॉपी",
        copiedToast: "📋 अनुवाद कॉपी हो गया।",
        copyFailToast: "क्लिपबोर्ड में कॉपी नहीं हो सका।",
        retryBtn: "🔄 पुनः प्रयास करें",
        closeLabel: "बंद करें",
        hideLabel: "छुपाएँ",
        noTextToast: "इस संदेश में अनुवाद करने योग्य टेक्स्ट नहीं है।",
        translateError: "अभी अनुवाद नहीं हो सका — पुनः प्रयास करें।",
        clearVisibleBtn: "🗑️ सभी अनुवाद छुपाएँ ({count})",
        clearedToast: "सभी दिखाई दे रहे अनुवाद छुपा दिए गए।",
        modalTitle: "🌐 त्वरित अनुवादक",
        sourceLangLabel: "स्रोत भाषा:",
        targetLangLabel: "लक्ष्य भाषा:",
        swapTitle: "भाषाएँ बदलें",
        searchLangPlaceholder: "भाषा खोजें...",
        inputPlaceholder: "अनुवाद के लिए कोई भी टेक्स्ट लिखें या पेस्ट करें...",
        outputPlaceholder: "अनुवाद यहाँ दिखाई देगा...",
        translateNowBtn: "🌐 अनुवाद करें",
        grabDraftBtn: "📥 चैट बॉक्स से टेक्स्ट लाएँ",
        insertChatBtn: "💬 चैट में डालें",
        insertedToast: "💬 अनुवाद चैट बॉक्स में डाला गया।",
        noDraftToast: "चैट बॉक्स अभी खाली है।"
    },
    uk: {
        pluginDescription: "Миттєвий перекладач будь-яких повідомлень Discord та тексту на 130+ мов в один клік 🌐",
        settingsTitle: "🌐 Перекладач Повідомлень",
        settingsSubtitle: "Перекладайте повідомлення на серверах і в особистих чатах на 130+ мов.",
        openQuickBtn: "🌐 Відкрити перекладач (Alt + T)",
        howToUseTip: "Як користуватися: наведіть на повідомлення й натисніть 🌐, або ПКМ → «Перекласти» / «Перекласти на...».",
        defaultTargetLabel: "Цільова мова за замовчуванням:",
        targetAutoOption: "Авто — Мова Discord ({lang})",
        uiLanguageLabel: "Мова інтерфейсу плагіна:",
        uiAutoOption: "Авто — Мова Discord ({lang})",
        providerLabel: "Сервіс перекладу:",
        providerAuto: "Авто (Google PA + GTX)",
        providerPa: "Google Translate (PA)",
        providerGtx: "Google Translate (GTX)",
        showHoverToggle: "Показувати кнопку перекладу при наведенні на повідомлення",
        showToolbarToggle: "Показувати кнопку перекладача на верхній панелі",
        showContextToggle: "Додати переклад до контекстного меню повідомлень",
        shortcutToggle: "Гаряча клавіша (Alt + T) для швидкого перекладача",
        popularGroup: "Популярні мови",
        allLanguagesGroup: "Усі мови (133)",
        hoverTranslate: "Перекласти повідомлення",
        hoverHide: "Сховати переклад",
        toolbarTitle: "Швидкий перекладач (Alt + T)",
        ctxTranslate: "🌐 Перекласти ({lang})",
        ctxTranslateTo: "🌐 Перекласти на...",
        ctxMoreLanguages: "🔍 Обрати зі 130+ мов...",
        ctxHideTranslation: "✕ Сховати переклад",
        translating: "Переклад...",
        translatedFrom: "Перекладено: {source} → {target}",
        autoDetect: "Автовизначення",
        copyBtn: "📋 Копіювати",
        copiedToast: "📋 Переклад скопійовано.",
        copyFailToast: "Не вдалося скопіювати в буфер обміну.",
        retryBtn: "🔄 Повторити",
        closeLabel: "Закрити",
        hideLabel: "Сховати",
        noTextToast: "У повідомленні немає тексту для перекладу.",
        translateError: "Не вдалося перекласти — спробуйте ще раз.",
        clearVisibleBtn: "🗑️ Сховати всі переклади ({count})",
        clearedToast: "Усі переклади приховано.",
        modalTitle: "🌐 Швидкий перекладач",
        sourceLangLabel: "З мови:",
        targetLangLabel: "На мову:",
        swapTitle: "Поміняти мови місцями",
        searchLangPlaceholder: "Пошук мови...",
        inputPlaceholder: "Введіть або вставте текст для перекладу...",
        outputPlaceholder: "Переклад з'явиться тут...",
        translateNowBtn: "🌐 Перекласти",
        grabDraftBtn: "📥 Взяти з поля вводу",
        insertChatBtn: "💬 Вставити в чат",
        insertedToast: "💬 Переклад вставлено в поле вводу.",
        noDraftToast: "Поле вводу порожнє."
    }
};

let pluginRunning = false;
let toolbarPollTimer = null;
let hoverRafId = 0;
let hoverTimerId = null;
let lastHoveredMsgId = "";
let lastActiveUiKey = "";
let fluxUnsubs = [];

const uiSubscribers = new Set();
const translationCache = new Map();
const activeTranslations = new Map(); // messageId -> { state, sourceLang, targetLang, translatedText, originalText, errorMsg, channelId }

function getVencordRef() {
    if (typeof Vencord !== "undefined" && Vencord) return Vencord;
    if (typeof window !== "undefined" && window.Vencord) return window.Vencord;
    return {};
}

function getCommonRef() {
    if (typeof Common !== "undefined" && Common) return Common;
    const vc = getVencordRef();
    return (vc.Webpack && vc.Webpack.Common) || {};
}

function getReactRef() {
    const c = getCommonRef();
    if (c && c.React && typeof c.React.createElement === "function") return c.React;
    if (typeof React !== "undefined" && React && typeof React.createElement === "function") return React;
    return null;
}

function getStoreSafe(name, ...props) {
    try {
        if (typeof findStore === "function") {
            const s = findStore(name);
            if (s) return s;
        }
    } catch {}
    try {
        const vc = getVencordRef();
        if (vc.Webpack && typeof vc.Webpack.findStore === "function") {
            const s = vc.Webpack.findStore(name);
            if (s) return s;
        }
        if (props.length && typeof findByProps === "function") {
            const p = findByProps(...props);
            if (p) return p;
        }
        if (props.length && vc.Webpack && typeof vc.Webpack.findByProps === "function") {
            const p = vc.Webpack.findByProps(...props);
            if (p) return p;
        }
    } catch {}
    return null;
}

function showSafeToast(message, type) {
    const c = getCommonRef();
    try {
        if (typeof c.showToast === "function") {
            const toastType = (c.Toasts && c.Toasts.Type && c.Toasts.Type[type]) || type || "message";
            c.showToast(message, toastType);
            return;
        }
    } catch {}
    try {
        if (c.Toasts && typeof c.Toasts.show === "function") {
            c.Toasts.show({ text: message, message, type: type || "message" });
        }
    } catch {}
}

function subscribeUi(cb) {
    uiSubscribers.add(cb);
    return () => uiSubscribers.delete(cb);
}

function notifyUi() {
    for (const cb of uiSubscribers) {
        try { cb(); } catch {}
    }
}

function escapeHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function detectDiscordLocale() {
    try {
        const LocaleStore = getStoreSafe("LocaleStore");
        if (LocaleStore && typeof LocaleStore.locale === "string" && LocaleStore.locale.trim()) {
            return LocaleStore.locale.trim();
        }
    } catch {}
    try {
        const c = getCommonRef();
        const intlLocale = c?.i18n?.intl?.currentLocale || c?.i18n?.t?.getLocale?.();
        if (typeof intlLocale === "string" && intlLocale.trim()) {
            return intlLocale.trim();
        }
    } catch {}
    try {
        const UserSettingsProtoStore = getStoreSafe("UserSettingsProtoStore");
        const protoLocale = UserSettingsProtoStore?.settings?.localization?.locale?.localeCode;
        if (typeof protoLocale === "string" && protoLocale.trim()) {
            return protoLocale.trim();
        }
    } catch {}
    try {
        if (typeof document !== "undefined" && document.documentElement?.lang) {
            return String(document.documentElement.lang).trim();
        }
    } catch {}
    try {
        if (typeof navigator !== "undefined" && navigator.language) {
            return String(navigator.language).trim();
        }
    } catch {}
    return "en-US";
}

function normalizeUiLanguageCode(raw) {
    if (typeof raw !== "string") return null;
    const s = raw.trim().replace(/_/g, "-").toLowerCase();
    if (!s || s === "auto") return null;
    if (s === "zh-tw" || s === "zh-hk" || s === "zh-mo" || s.includes("hant")) return "zh-TW";
    if (s === "zh" || s.startsWith("zh-")) return "zh-CN";
    if (UI_TRANSLATIONS[raw.trim()]) return raw.trim();
    const base = s.split("-")[0];
    if (UI_TRANSLATIONS[base]) return base;
    return "en";
}

function normalizeGoogleLangCode(raw, allowAuto = false) {
    if (typeof raw !== "string") return allowAuto ? "auto" : "en";
    const trimmed = raw.trim();
    if (!trimmed || trimmed.toLowerCase() === "auto") return allowAuto ? "auto" : "en";
    const s = trimmed.replace(/_/g, "-").toLowerCase();
    if (s === "zh-tw" || s === "zh-hk" || s === "zh-mo" || s.includes("hant")) return "zh-TW";
    if (s === "zh" || s.startsWith("zh-")) return "zh-CN";
    if (s === "he" || s === "iw" || s.startsWith("he-") || s.startsWith("iw-")) return "iw";
    if (s === "fil") return "tl";
    if (s === "jv") return "jw";
    if (s === "nb" || s === "nn" || s.startsWith("no")) return "no";
    if (LANG_BY_LOWER[s]) return LANG_BY_LOWER[s];
    const base = s.split("-")[0];
    if (LANG_BY_LOWER[base]) return LANG_BY_LOWER[base];
    return "en";
}

function getEffectiveUiLanguage() {
    let chosen = "auto";
    try {
        if (typeof settings !== "undefined" && settings?.store?.uiLanguage) {
            chosen = String(settings.store.uiLanguage);
        } else {
            const saved = getVencordRef()?.Settings?.plugins?.[PLUGIN_NAME]?.uiLanguage;
            if (saved) chosen = String(saved);
        }
    } catch {}

    if (chosen && chosen !== "auto") {
        return normalizeUiLanguageCode(chosen) || "en";
    }
    return normalizeUiLanguageCode(detectDiscordLocale()) || "en";
}

function getEffectiveTargetLang() {
    let chosen = "auto";
    try {
        if (typeof settings !== "undefined" && settings?.store?.targetLang) {
            chosen = String(settings.store.targetLang);
        } else {
            const saved = getVencordRef()?.Settings?.plugins?.[PLUGIN_NAME]?.targetLang;
            if (saved) chosen = String(saved);
        }
    } catch {}

    if (chosen && chosen !== "auto") {
        return normalizeGoogleLangCode(chosen, false);
    }
    return normalizeGoogleLangCode(detectDiscordLocale(), false);
}

function getUiDirection(langCode) {
    return (langCode || getEffectiveUiLanguage()) === "ar" ? "rtl" : "ltr";
}

function getTargetDirection(targetCode) {
    return RTL_LANGUAGES.has(targetCode) ? "rtl" : "ltr";
}

function getLanguageDisplayLabel(code) {
    if (!code || code === "auto") return t("autoDetect");
    const norm = normalizeGoogleLangCode(code, false);
    return LANG_BY_CODE[norm]?.label || code;
}

function getLanguageShortLabel(code) {
    const label = getLanguageDisplayLabel(code);
    const idx = label.indexOf(" (");
    return idx > 0 ? label.slice(0, idx) : label;
}

function t(key, vars) {
    const lang = getEffectiveUiLanguage();
    const dict = UI_TRANSLATIONS[lang] || UI_TRANSLATIONS.en;
    let template = (dict && dict[key]) || UI_TRANSLATIONS.en[key] || key;
    if (vars && typeof vars === "object") {
        for (const [k, v] of Object.entries(vars)) {
            template = template.replaceAll(`{${k}}`, String(v ?? ""));
        }
    }
    return template;
}

// ---------- SVG Icons ----------

const TRANSLATE_ICON_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>';
const TRANSLATE_TOOLBAR_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>';

function makeReactTranslateIcon(props) {
    const R = getReactRef();
    if (!R || typeof R.createElement !== "function") return null;
    const h = R.createElement;
    return h("svg", {
        className: props?.className,
        width: props?.width || 20,
        height: props?.height || 20,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round"
    },
        h("path", { d: "m5 8 6 6" }),
        h("path", { d: "m4 14 6-6 2-3" }),
        h("path", { d: "M2 5h12" }),
        h("path", { d: "M7 2h1" }),
        h("path", { d: "m22 22-5-10-5 10" }),
        h("path", { d: "M14 18h6" })
    );
}

// ---------- Discord Mention/Token Preparation & Text Extraction ----------

function resolveDiscordEntities(rawText, guildId) {
    if (!rawText) return "";
    const UserStore = getStoreSafe("UserStore");
    const RelationshipStore = getStoreSafe("RelationshipStore");
    const GuildMemberStore = getStoreSafe("GuildMemberStore");
    const ChannelStore = getStoreSafe("ChannelStore");
    const GuildRoleStore = getStoreSafe("GuildRoleStore");

    return String(rawText)
        .replace(/<@!?(\d+)>/g, (_, uid) => {
            try {
                const memberNick = guildId && GuildMemberStore?.getNick?.(guildId, uid);
                const friendNick = RelationshipStore?.getNickname?.(uid);
                const user = UserStore?.getUser?.(uid);
                const name = memberNick || friendNick || user?.globalName || user?.global_name || user?.username;
                return name ? `@${name}` : `@user`;
            } catch {
                return "@user";
            }
        })
        .replace(/<#(\d+)>/g, (_, cid) => {
            try {
                const ch = ChannelStore?.getChannel?.(cid);
                return ch?.name ? `#${ch.name}` : "#channel";
            } catch {
                return "#channel";
            }
        })
        .replace(/<@&(\d+)>/g, (_, rid) => {
            try {
                const roles = guildId && (GuildRoleStore?.getRolesSnapshot?.(guildId) || GuildRoleStore?.getRoles?.(guildId));
                const role = roles && roles[rid];
                return role?.name ? `@${role.name}` : "@role";
            } catch {
                return "@role";
            }
        })
        .replace(/<a?:([a-zA-Z0-9_~]+):\d+>/g, ":$1:");
}

function maskUntranslatableTokens(text) {
    const tokens = [];
    const pushToken = value => {
        const idx = tokens.length;
        tokens.push(value);
        return `⟦${idx}⟧`;
    };

    const masked = String(text)
        .replace(/```[\s\S]*?```/g, m => pushToken(m))
        .replace(/`[^`\n]+`/g, m => pushToken(m))
        .replace(/<t:\d+(?::[tTdDfFR])?>/g, m => pushToken(m))
        .replace(/https?:\/\/[^\s<>\)\]]+/gi, m => pushToken(m));

    return { masked, tokens };
}

function restoreMaskedTokens(text, tokens) {
    if (!tokens || !tokens.length) return String(text || "");
    return String(text || "").replace(/⟦\s*(\d+)\s*⟧/g, (full, idxStr) => {
        const idx = Number(idxStr);
        return Number.isInteger(idx) && idx >= 0 && idx < tokens.length ? tokens[idx] : full;
    });
}

function splitTextIntoChunks(text, maxChars) {
    const str = String(text || "");
    if (str.length <= maxChars) return [str];

    const chunks = [];
    let rest = str;
    while (rest.length > maxChars) {
        let cut = rest.lastIndexOf("\n", maxChars);
        if (cut < Math.floor(maxChars * 0.45)) cut = rest.lastIndexOf(" ", maxChars);
        if (cut <= 0) cut = maxChars;
        chunks.push(rest.slice(0, cut));
        rest = rest.slice(cut).replace(/^\s+/, "");
    }
    if (rest) chunks.push(rest);
    return chunks;
}

// ---------- Translation Providers (Google PA + Google GTX Fallback) ----------

async function fetchGooglePa(chunk, sourceLang, targetLang) {
    const params = new URLSearchParams({
        "params.client": "gtx",
        "dataTypes": "TRANSLATION",
        "key": GOOGLE_PA_KEY,
        "query.sourceLanguage": sourceLang || "auto",
        "query.targetLanguage": targetLang,
        "query.text": chunk
    });
    const res = await fetch(`${GOOGLE_PA_URL}?${params.toString()}`);
    if (!res.ok) {
        throw new Error(`PA HTTP ${res.status}`);
    }
    const data = await res.json();
    if (!data || typeof data.translation !== "string") {
        throw new Error("Invalid PA response");
    }
    return {
        text: data.translation,
        sourceLanguage: data.sourceLanguage || data?.detectedLanguages?.srclangs?.[0] || sourceLang || "auto"
    };
}

async function fetchGoogleGtx(chunk, sourceLang, targetLang) {
    const params = new URLSearchParams({
        client: "gtx",
        sl: sourceLang || "auto",
        tl: targetLang,
        dt: "t",
        q: chunk
    });
    const res = await fetch(`${GOOGLE_GTX_URL}?${params.toString()}`);
    if (!res.ok) {
        throw new Error(`GTX HTTP ${res.status}`);
    }
    const data = await res.json();
    const parts = Array.isArray(data?.[0]) ? data[0] : [];
    const translated = parts.map(p => (Array.isArray(p) && typeof p[0] === "string" ? p[0] : "")).join("");
    if (!translated && chunk.trim()) {
        throw new Error("Empty GTX response");
    }
    const detected = (typeof data?.[2] === "string" && data[2]) || sourceLang || "auto";
    return {
        text: translated,
        sourceLanguage: detected
    };
}

async function translateChunkWithProvider(chunk, sourceLang, targetLang, serviceMode) {
    if (serviceMode === "gtx") {
        const res = await fetchGoogleGtx(chunk, sourceLang, targetLang);
        return { ...res, provider: "gtx" };
    }
    if (serviceMode === "pa") {
        const res = await fetchGooglePa(chunk, sourceLang, targetLang);
        return { ...res, provider: "pa" };
    }
    try {
        const res = await fetchGooglePa(chunk, sourceLang, targetLang);
        return { ...res, provider: "pa" };
    } catch {
        const res = await fetchGoogleGtx(chunk, sourceLang, targetLang);
        return { ...res, provider: "gtx" };
    }
}

function setCacheEntry(key, val) {
    if (translationCache.has(key)) translationCache.delete(key);
    translationCache.set(key, val);
    while (translationCache.size > MAX_CACHE_ENTRIES) {
        const oldestKey = translationCache.keys().next().value;
        translationCache.delete(oldestKey);
    }
}

async function translateText(rawText, sourceLang = "auto", targetLang = null, guildId = null) {
    const src = sourceLang === "auto" ? "auto" : normalizeGoogleLangCode(sourceLang, true);
    const tgt = targetLang ? normalizeGoogleLangCode(targetLang, false) : getEffectiveTargetLang();
    const serviceMode = String(settings?.store?.service || "auto");
    const prepared = resolveDiscordEntities(rawText, guildId).trim();

    if (!prepared) {
        return { text: "", sourceLanguage: src, targetLanguage: tgt, provider: serviceMode };
    }

    const cacheKey = `${serviceMode}:${src}:${tgt}:${prepared}`;
    if (translationCache.has(cacheKey)) {
        const cached = translationCache.get(cacheKey);
        translationCache.delete(cacheKey);
        translationCache.set(cacheKey, cached);
        return cached;
    }

    const { masked, tokens } = maskUntranslatableTokens(prepared);
    const chunks = splitTextIntoChunks(masked, MAX_CHUNK_CHARS);

    let detectedSource = src;
    let usedProvider = serviceMode;
    const translatedChunks = [];

    for (const chunk of chunks) {
        const res = await translateChunkWithProvider(chunk, src, tgt, serviceMode);
        translatedChunks.push(res.text);
        if (res.sourceLanguage && res.sourceLanguage !== "auto") {
            detectedSource = res.sourceLanguage;
        }
        usedProvider = res.provider;
    }

    const finalText = restoreMaskedTokens(translatedChunks.join("\n"), tokens);
    const result = {
        text: finalText,
        sourceLanguage: detectedSource || "auto",
        targetLanguage: tgt,
        provider: usedProvider
    };

    setCacheEntry(cacheKey, result);
    return result;
}

// ---------- Message Content Lookup & Inline Translation Cards ----------

function getMessageFromStore(channelId, messageId) {
    const MessageStore = getStoreSafe("MessageStore");
    if (!MessageStore) return null;
    try {
        if (typeof MessageStore.getMessage === "function") {
            const msg = MessageStore.getMessage(String(channelId), String(messageId));
            if (msg) return msg;
        }
        if (typeof MessageStore.getMessages === "function") {
            const list = MessageStore.getMessages(String(channelId));
            if (list && typeof list.get === "function") {
                const msg = list.get(String(messageId));
                if (msg) return msg;
            }
            const arr = list?._array;
            if (Array.isArray(arr)) {
                return arr.find(m => String(m?.id) === String(messageId)) || null;
            }
        }
    } catch {}
    return null;
}

function getSelectedTextIfInsideMessage(msgEl) {
    try {
        if (typeof window === "undefined") return "";
        const sel = window.getSelection?.();
        const text = sel ? String(sel.toString() || "").trim() : "";
        if (!text) return "";
        if (!msgEl || !sel.anchorNode || msgEl.contains(sel.anchorNode)) {
            return text;
        }
    } catch {}
    return "";
}

function extractTranslatableMessageText(message, msgEl) {
    const selected = getSelectedTextIfInsideMessage(msgEl);
    if (selected) return { text: selected, guildId: message?.guild_id || null };

    let resolved = message;
    if (!resolved || (!resolved.content && !resolved.messageSnapshots?.length && !resolved.embeds?.length)) {
        const cid = resolved?.channel_id || resolved?.channelId;
        const mid = resolved?.id;
        if (cid && mid) {
            const fromStore = getMessageFromStore(cid, mid);
            if (fromStore) resolved = fromStore;
        }
    }

    const parts = [];
    if (resolved?.content) parts.push(String(resolved.content));
    const snap = resolved?.messageSnapshots?.[0]?.message;
    if (!parts.length && snap?.content) parts.push(String(snap.content));
    if (!parts.length && Array.isArray(resolved?.embeds)) {
        for (const em of resolved.embeds) {
            if (em?.title || em?.rawTitle) parts.push(String(em.title || em.rawTitle));
            if (em?.description || em?.rawDescription) parts.push(String(em.description || em.rawDescription));
            if (parts.length) break;
        }
    }
    if (!parts.length && msgEl) {
        const contentEl = document.getElementById(`message-content-${resolved?.id}`)
            || msgEl.querySelector?.('[id^="message-content-"], [class*="messageContent_"]');
        const domTxt = contentEl ? String(contentEl.textContent || "").trim() : "";
        if (domTxt) parts.push(domTxt);
    }

    let guildId = resolved?.guild_id || null;
    if (!guildId && resolved?.channel_id) {
        try {
            const ch = getStoreSafe("ChannelStore")?.getChannel?.(String(resolved.channel_id));
            if (ch?.guild_id) guildId = String(ch.guild_id);
        } catch {}
    }

    return { text: parts.join("\n").trim(), guildId };
}

function buildLanguageSelectHtml(selectedCode, includeAutoOption = false) {
    const normSel = selectedCode === "auto" && includeAutoOption ? "auto" : normalizeGoogleLangCode(selectedCode, false);
    const pinnedSet = new Set(PINNED_TARGET_CODES);
    const popularOpts = PINNED_TARGET_CODES
        .map(code => LANG_BY_CODE[code])
        .filter(Boolean)
        .map(l => `<option value="${escapeHtml(l.code)}" ${normSel === l.code ? "selected" : ""}>${escapeHtml(l.label)}</option>`)
        .join("");

    const otherOpts = GOOGLE_LANGUAGES
        .filter(l => !pinnedSet.has(l.code))
        .map(l => `<option value="${escapeHtml(l.code)}" ${normSel === l.code ? "selected" : ""}>${escapeHtml(l.label)}</option>`)
        .join("");

    const autoLangName = getLanguageShortLabel(normalizeGoogleLangCode(detectDiscordLocale(), false));
    const autoHtml = includeAutoOption
        ? `<option value="auto" ${normSel === "auto" ? "selected" : ""}>${escapeHtml(t("targetAutoOption", { lang: autoLangName }))}</option>`
        : "";

    return `${autoHtml}<optgroup label="${escapeHtml(t("popularGroup"))}">${popularOpts}</optgroup><optgroup label="${escapeHtml(t("allLanguagesGroup"))}">${otherOpts}</optgroup>`;
}

function renderInlineCardIntoElement(hostEl, msgId, entry) {
    const uiDir = getUiDirection();
    const txtDir = getTargetDirection(entry.targetLang);

    if (entry.state === "loading") {
        hostEl.innerHTML = `
            <div class="mt-inline-card mt-loading" dir="${uiDir}">
                <div class="mt-card-head">
                    <span class="mt-badge">🌐 ${escapeHtml(t("translating"))}</span>
                    <button type="button" class="mt-mini-btn mt-close-inline" title="${escapeHtml(t("hideLabel"))}">✕</button>
                </div>
            </div>
        `;
        hostEl.querySelector(".mt-close-inline")?.addEventListener("click", ev => {
            ev.stopPropagation();
            dismissMessageTranslation(msgId);
        });
        return;
    }

    if (entry.state === "error") {
        hostEl.innerHTML = `
            <div class="mt-inline-card mt-error" dir="${uiDir}">
                <div class="mt-card-head">
                    <span class="mt-badge mt-badge-err">⚠️ ${escapeHtml(entry.errorMsg || t("translateError"))}</span>
                    <div class="mt-card-actions">
                        <button type="button" class="mt-mini-btn mt-retry-inline">${escapeHtml(t("retryBtn"))}</button>
                        <button type="button" class="mt-mini-btn mt-close-inline" title="${escapeHtml(t("hideLabel"))}">✕</button>
                    </div>
                </div>
            </div>
        `;
        hostEl.querySelector(".mt-retry-inline")?.addEventListener("click", ev => {
            ev.stopPropagation();
            translateMessageById(entry.channelId, msgId, entry.targetLang, entry.originalText, entry.guildId);
        });
        hostEl.querySelector(".mt-close-inline")?.addEventListener("click", ev => {
            ev.stopPropagation();
            dismissMessageTranslation(msgId);
        });
        return;
    }

    const srcLabel = getLanguageShortLabel(entry.sourceLang);
    const tgtLabel = getLanguageShortLabel(entry.targetLang);
    hostEl.innerHTML = `
        <div class="mt-inline-card" dir="${uiDir}">
            <div class="mt-card-head">
                <span class="mt-badge">🌐 ${escapeHtml(t("translatedFrom", { source: srcLabel, target: tgtLabel }))}</span>
                <div class="mt-card-actions">
                    <select class="mt-inline-select" title="${escapeHtml(t("targetLangLabel"))}">${buildLanguageSelectHtml(entry.targetLang, false)}</select>
                    <button type="button" class="mt-mini-btn mt-copy-inline" title="${escapeHtml(t("copyBtn"))}">${escapeHtml(t("copyBtn"))}</button>
                    <button type="button" class="mt-mini-btn mt-close-inline" title="${escapeHtml(t("hideLabel"))}">✕</button>
                </div>
            </div>
            <div class="mt-card-body" dir="${txtDir}">${escapeHtml(entry.translatedText)}</div>
        </div>
    `;

    hostEl.querySelector(".mt-inline-select")?.addEventListener("change", ev => {
        ev.stopPropagation();
        const nextLang = ev.target.value;
        translateMessageById(entry.channelId, msgId, nextLang, entry.originalText, entry.guildId);
    });
    hostEl.querySelector(".mt-copy-inline")?.addEventListener("click", async ev => {
        ev.stopPropagation();
        await copyTextSafe(entry.translatedText);
    });
    hostEl.querySelector(".mt-close-inline")?.addEventListener("click", ev => {
        ev.stopPropagation();
        dismissMessageTranslation(msgId);
    });
}

function attachCardToMessageDom(msgId) {
    if (typeof document === "undefined") return;
    const entry = activeTranslations.get(String(msgId));
    const msgEl = (entry?.channelId && document.getElementById(`chat-messages-${entry.channelId}-${msgId}`))
        || document.querySelector(`[id^="chat-messages-"][id$="-${msgId}"]`);
    if (!msgEl) return;

    const existingHost = msgEl.querySelector(`.${INLINE_HOST_CLASS}[data-mt-msg-id="${msgId}"]`);
    if (!entry) {
        existingHost?.remove();
        return;
    }

    let container = document.getElementById(`message-accessories-${msgId}`);
    if (!container || !msgEl.contains(container)) {
        container = msgEl.querySelector?.('[id^="message-accessories-"]')
            || msgEl.querySelector?.('[class*="contents_"]');
    }
    if (!container) return;

    const host = existingHost || document.createElement("div");
    if (!existingHost) {
        host.className = INLINE_HOST_CLASS;
        host.dataset.mtMsgId = String(msgId);
        container.appendChild(host);
    } else if (host.parentElement !== container) {
        container.appendChild(host);
    }

    renderInlineCardIntoElement(host, String(msgId), entry);
}

function syncVisibleInlineCards() {
    if (typeof document === "undefined") return;
    if (!pluginRunning || !activeTranslations.size) {
        document.querySelectorAll(`.${INLINE_HOST_CLASS}`).forEach(el => el.remove());
        return;
    }
    for (const msgId of activeTranslations.keys()) {
        const existing = document.querySelector(`.${INLINE_HOST_CLASS}[data-mt-msg-id="${msgId}"]`);
        const msgEl = existing?.closest?.('[id^="chat-messages-"]') || document.querySelector(`[id^="chat-messages-"][id$="-${msgId}"]`);
        if (msgEl && !existing) {
            attachCardToMessageDom(msgId);
        }
    }
}

function setActiveTranslation(msgId, entry) {
    const key = String(msgId);
    if (activeTranslations.has(key)) activeTranslations.delete(key);
    activeTranslations.set(key, entry);
    while (activeTranslations.size > MAX_ACTIVE_CARDS) {
        const oldestKey = activeTranslations.keys().next().value;
        activeTranslations.delete(oldestKey);
        if (typeof document !== "undefined") {
            document.querySelector(`.${INLINE_HOST_CLASS}[data-mt-msg-id="${oldestKey}"]`)?.remove();
        }
    }
    attachCardToMessageDom(key);
    refreshAllVisibleHoverButtons();
    notifyUi();
}

function dismissMessageTranslation(msgId) {
    const key = String(msgId);
    activeTranslations.delete(key);
    if (typeof document !== "undefined") {
        document.querySelectorAll(`.${INLINE_HOST_CLASS}[data-mt-msg-id="${key}"]`).forEach(el => el.remove());
    }
    refreshAllVisibleHoverButtons();
    notifyUi();
}

function clearAllInlineTranslations() {
    activeTranslations.clear();
    if (typeof document !== "undefined") {
        document.querySelectorAll(`.${INLINE_HOST_CLASS}`).forEach(el => el.remove());
    }
    refreshAllVisibleHoverButtons();
    notifyUi();
}

async function translateMessageById(channelId, msgId, targetLangOverride = null, rawTextOverride = null, guildIdOverride = null) {
    const key = String(msgId);
    const msgEl = typeof document !== "undefined"
        ? document.getElementById(`chat-messages-${channelId}-${key}`) || document.querySelector(`[id^="chat-messages-"][id$="-${key}"]`)
        : null;
    const message = getMessageFromStore(channelId, key) || { id: key, channel_id: String(channelId) };
    const extracted = rawTextOverride != null
        ? { text: String(rawTextOverride).trim(), guildId: guildIdOverride }
        : extractTranslatableMessageText(message, msgEl);

    if (!extracted.text) {
        showSafeToast(t("noTextToast"), "MESSAGE");
        return;
    }

    const targetLang = targetLangOverride
        ? normalizeGoogleLangCode(targetLangOverride, false)
        : getEffectiveTargetLang();

    setActiveTranslation(key, {
        state: "loading",
        channelId: String(channelId || message.channel_id || ""),
        guildId: extracted.guildId,
        originalText: extracted.text,
        sourceLang: "auto",
        targetLang,
        translatedText: "",
        errorMsg: ""
    });

    try {
        const res = await translateText(extracted.text, "auto", targetLang, extracted.guildId);
        if (!pluginRunning) return;
        setActiveTranslation(key, {
            state: "done",
            channelId: String(channelId || message.channel_id || ""),
            guildId: extracted.guildId,
            originalText: extracted.text,
            sourceLang: res.sourceLanguage || "auto",
            targetLang: res.targetLanguage || targetLang,
            translatedText: res.text,
            errorMsg: ""
        });
    } catch {
        if (!pluginRunning) return;
        setActiveTranslation(key, {
            state: "error",
            channelId: String(channelId || message.channel_id || ""),
            guildId: extracted.guildId,
            originalText: extracted.text,
            sourceLang: "auto",
            targetLang,
            translatedText: "",
            errorMsg: t("translateError")
        });
    }
}

async function toggleMessageTranslation(channelId, msgId, msgEl) {
    const key = String(msgId);
    if (activeTranslations.has(key)) {
        dismissMessageTranslation(key);
        return;
    }
    const message = getMessageFromStore(channelId, key) || { id: key, channel_id: String(channelId) };
    const extracted = extractTranslatableMessageText(message, msgEl);
    await translateMessageById(channelId, key, null, extracted.text || null, extracted.guildId);
}

// ---------- 1-Click Hover Button on Every Message ----------

function parseChatMessageElement(el) {
    if (!el) return null;
    const msgEl = el.closest?.('[id^="chat-messages-"]');
    if (!msgEl || !msgEl.id) return null;
    const m = msgEl.id.match(/^chat-messages-(\d+)-(\d+)$/);
    if (!m) return null;
    return { msgEl, channelId: m[1], messageId: m[2] };
}

function updateHoverButtonVisual(btn, translated) {
    if (!btn) return;
    btn.classList.toggle("is-translated", translated);
    btn.setAttribute("aria-label", translated ? t("hoverHide") : t("hoverTranslate"));
    btn.title = translated ? t("hoverHide") : t("hoverTranslate");
    btn.innerHTML = TRANSLATE_ICON_SVG;
}

function injectHoverButtonIntoMessage(msgEl, channelId, messageId) {
    if (!pluginRunning || !settings.store.showHoverButton || !msgEl) return;

    const buttonsInner = msgEl.querySelector?.('[class*="buttons_"] [class*="buttonsInner_"]')
        || msgEl.querySelector?.('[class*="buttonsInner_"]');
    if (!buttonsInner) return;

    const existing = buttonsInner.querySelector(`.${HOVER_BTN_CLASS}`);
    if (existing) {
        if (existing.dataset.messageId !== messageId) {
            existing.dataset.channelId = channelId;
            existing.dataset.messageId = messageId;
        }
        updateHoverButtonVisual(existing, activeTranslations.has(String(messageId)));
        return;
    }

    const btn = document.createElement("div");
    btn.className = HOVER_BTN_CLASS;
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    btn.dataset.channelId = channelId;
    btn.dataset.messageId = messageId;
    updateHoverButtonVisual(btn, activeTranslations.has(String(messageId)));

    const handleActivate = async ev => {
        ev.preventDefault();
        ev.stopPropagation();
        await toggleMessageTranslation(btn.dataset.channelId, btn.dataset.messageId, msgEl);
    };

    btn.addEventListener("click", handleActivate);
    btn.addEventListener("keydown", ev => {
        if (ev.key === "Enter" || ev.key === " ") {
            handleActivate(ev);
        }
    });

    buttonsInner.insertBefore(btn, buttonsInner.firstChild);
}

function refreshAllVisibleHoverButtons() {
    if (typeof document === "undefined") return;
    document.querySelectorAll(`.${HOVER_BTN_CLASS}`).forEach(btn => {
        const mid = btn.dataset?.messageId;
        if (mid) updateHoverButtonVisual(btn, activeTranslations.has(String(mid)));
    });
}

function removeAllHoverButtons() {
    if (typeof document === "undefined") return;
    document.querySelectorAll(`.${HOVER_BTN_CLASS}`).forEach(btn => btn.remove());
}

function onDocumentMouseOver(ev) {
    if (!pluginRunning || !settings.store.showHoverButton) return;
    const parsed = parseChatMessageElement(ev.target);
    if (!parsed) return;

    const { msgEl, channelId, messageId } = parsed;
    if (activeTranslations.has(String(messageId))) {
        attachCardToMessageDom(messageId);
    }
    if (lastHoveredMsgId === messageId && msgEl.querySelector?.(`.${HOVER_BTN_CLASS}`)) {
        return;
    }
    lastHoveredMsgId = messageId;

    if (hoverRafId) cancelAnimationFrame(hoverRafId);
    if (hoverTimerId) clearTimeout(hoverTimerId);

    hoverRafId = requestAnimationFrame(() => {
        hoverRafId = 0;
        injectHoverButtonIntoMessage(msgEl, channelId, messageId);
    });
    hoverTimerId = setTimeout(() => {
        hoverTimerId = null;
        injectHoverButtonIntoMessage(msgEl, channelId, messageId);
    }, 45);
}

// ---------- Top Toolbar Button ----------

function findHeaderToolbarElement() {
    if (typeof document === "undefined") return null;
    const candidates = document.querySelectorAll('section[aria-label] [class*="toolbar_"], header [class*="toolbar_"], [class*="upperContainer_"] [class*="toolbar_"]');
    for (const el of candidates) {
        if (!el || el.closest(`#${MODAL_ID}, #ma-archive-modal, .qw-root`)) continue;
        const rect = el.getBoundingClientRect?.();
        if (rect && rect.width > 40 && rect.height > 20 && rect.top < 120) {
            return el;
        }
    }
    return null;
}

function updateToolbarLocalization(btn) {
    if (!btn) return;
    btn.setAttribute("aria-label", t("toolbarTitle"));
    btn.title = t("toolbarTitle");
}

function ensureToolbarButton() {
    if (!pluginRunning || typeof document === "undefined") return;
    const existing = document.getElementById(TOOLBAR_BTN_ID);
    if (!settings.store.showToolbarButton) {
        existing?.remove();
        return;
    }

    const toolbar = findHeaderToolbarElement();
    if (!toolbar) return;
    if (existing && toolbar.contains(existing)) {
        updateToolbarLocalization(existing);
        return;
    }

    existing?.remove();

    const btn = document.createElement("div");
    btn.id = TOOLBAR_BTN_ID;
    btn.className = "mt-toolbar-btn";
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    updateToolbarLocalization(btn);
    btn.innerHTML = TRANSLATE_TOOLBAR_SVG;

    const onOpen = ev => {
        ev.preventDefault();
        ev.stopPropagation();
        if (isQuickModalOpen()) closeQuickModal();
        else {
            const sel = getSelectedTextIfInsideMessage(null);
            openQuickTranslatorModal(sel || "");
        }
    };
    btn.addEventListener("click", onOpen);
    btn.addEventListener("keydown", ev => {
        if (ev.key === "Enter" || ev.key === " ") onOpen(ev);
    });

    toolbar.insertBefore(btn, toolbar.firstChild);
}

function removeToolbarButton() {
    if (typeof document === "undefined") return;
    document.getElementById(TOOLBAR_BTN_ID)?.remove();
}

// ---------- Clipboard & Discord Chat Draft Helpers ----------

async function copyTextSafe(text) {
    try {
        if (navigator?.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            showSafeToast(t("copiedToast"), "SUCCESS");
            return true;
        }
    } catch {}
    showSafeToast(t("copyFailToast"), "FAILURE");
    return false;
}

function getCurrentChatDraft() {
    try {
        const SelectedChannelStore = getStoreSafe("SelectedChannelStore");
        const DraftStore = getStoreSafe("DraftStore");
        const cid = SelectedChannelStore?.getChannelId?.();
        if (cid && DraftStore && typeof DraftStore.getDraft === "function") {
            return String(DraftStore.getDraft(cid, 0) || "").trim();
        }
    } catch {}
    return "";
}

function insertTextIntoDiscordChat(text) {
    const clean = String(text || "");
    if (!clean) return false;
    try {
        const vc = getVencordRef();
        if (vc.Util && typeof vc.Util.insertTextIntoChatInputBox === "function") {
            vc.Util.insertTextIntoChatInputBox(clean);
            showSafeToast(t("insertedToast"), "SUCCESS");
            return true;
        }
    } catch {}
    try {
        const c = getCommonRef();
        const cd = c.ComponentDispatch || (typeof findByProps === "function" ? findByProps("dispatchToLastSubscribed") : null);
        if (cd && typeof cd.dispatchToLastSubscribed === "function") {
            cd.dispatchToLastSubscribed("INSERT_TEXT", { rawText: clean, plainText: clean });
            showSafeToast(t("insertedToast"), "SUCCESS");
            return true;
        }
    } catch {}
    copyTextSafe(clean);
    return false;
}

// ---------- Quick Free-Text & Any-Language Modal (Alt + T) ----------

let quickSourceLang = "auto";
let quickTargetLang = "";
let quickInputText = "";
let quickOutputText = "";
let quickDetectedLang = "";
let quickLangFilter = "";
let quickDebounceTimer = null;

function isQuickModalOpen() {
    return typeof document !== "undefined" && Boolean(document.getElementById(MODAL_ID));
}

function closeQuickModal() {
    if (quickDebounceTimer) {
        clearTimeout(quickDebounceTimer);
        quickDebounceTimer = null;
    }
    if (typeof document === "undefined") return;
    document.getElementById(MODAL_ID)?.remove();
}

function filterLangListHtml(selectedCode, includeAuto, query) {
    const q = String(query || "").trim().toLowerCase();
    const list = GOOGLE_LANGUAGES.filter(l => {
        if (!q) return true;
        const alias = LANG_SEARCH_ALIASES[l.code] || "";
        return l.label.toLowerCase().includes(q) || l.code.toLowerCase().includes(q) || alias.toLowerCase().includes(q);
    });
    if (q) {
        return list.map(l => `<option value="${escapeHtml(l.code)}" ${selectedCode === l.code ? "selected" : ""}>${escapeHtml(l.label)}</option>`).join("");
    }
    const pinnedSet = new Set(PINNED_TARGET_CODES);
    const pop = PINNED_TARGET_CODES.map(c => LANG_BY_CODE[c]).filter(Boolean)
        .map(l => `<option value="${escapeHtml(l.code)}" ${selectedCode === l.code ? "selected" : ""}>${escapeHtml(l.label)}</option>`).join("");
    const rest = GOOGLE_LANGUAGES.filter(l => !pinnedSet.has(l.code))
        .map(l => `<option value="${escapeHtml(l.code)}" ${selectedCode === l.code ? "selected" : ""}>${escapeHtml(l.label)}</option>`).join("");
    const autoOpt = includeAuto
        ? `<option value="auto" ${selectedCode === "auto" ? "selected" : ""}>${escapeHtml(t("autoDetect"))}</option>`
        : "";
    return `${autoOpt}<optgroup label="${escapeHtml(t("popularGroup"))}">${pop}</optgroup><optgroup label="${escapeHtml(t("allLanguagesGroup"))}">${rest}</optgroup>`;
}

async function runQuickModalTranslation() {
    const modal = document.getElementById(MODAL_ID);
    if (!modal) return;
    const outEl = modal.querySelector(".mt-quick-output");
    const statusEl = modal.querySelector(".mt-quick-status");
    const text = String(quickInputText || "").trim();
    const tgt = quickTargetLang || getEffectiveTargetLang();

    if (!text) {
        quickOutputText = "";
        quickDetectedLang = "";
        if (outEl) {
            outEl.value = "";
            outEl.setAttribute("dir", getTargetDirection(tgt));
        }
        if (statusEl) statusEl.textContent = "";
        return;
    }

    if (statusEl) statusEl.textContent = `⏳ ${t("translating")}`;
    try {
        const res = await translateText(text, quickSourceLang || "auto", tgt, null);
        if (!isQuickModalOpen()) return;
        quickOutputText = res.text;
        quickDetectedLang = res.sourceLanguage || quickSourceLang;
        if (outEl) {
            outEl.value = res.text;
            outEl.setAttribute("dir", getTargetDirection(res.targetLanguage || tgt));
        }
        if (statusEl) {
            statusEl.textContent = t("translatedFrom", {
                source: getLanguageShortLabel(quickDetectedLang),
                target: getLanguageShortLabel(res.targetLanguage || tgt)
            });
        }
    } catch {
        if (statusEl) statusEl.textContent = `⚠️ ${t("translateError")}`;
    }
}

function renderQuickModalBody() {
    const modal = document.getElementById(MODAL_ID);
    if (!modal) return;

    const dir = getUiDirection();
    const dialog = modal.querySelector(".mt-modal");
    if (dialog) {
        dialog.setAttribute("dir", dir);
        dialog.setAttribute("aria-label", t("modalTitle"));
    }
    const tgt = quickTargetLang || getEffectiveTargetLang();

    const titleEl = modal.querySelector(".mt-modal-title");
    if (titleEl) titleEl.textContent = t("modalTitle");

    const closeBtn = modal.querySelector(".mt-close-btn");
    if (closeBtn) closeBtn.setAttribute("aria-label", t("closeLabel"));

    const srcLbl = modal.querySelector(".mt-src-label");
    if (srcLbl) srcLbl.textContent = t("sourceLangLabel");

    const tgtLbl = modal.querySelector(".mt-tgt-label");
    if (tgtLbl) tgtLbl.textContent = t("targetLangLabel");

    const swapBtn = modal.querySelector(".mt-swap-btn");
    if (swapBtn) swapBtn.title = t("swapTitle");

    const filterInp = modal.querySelector(".mt-lang-filter");
    if (filterInp) filterInp.setAttribute("placeholder", t("searchLangPlaceholder"));

    const srcSel = modal.querySelector(".mt-src-select");
    if (srcSel) {
        srcSel.innerHTML = filterLangListHtml(quickSourceLang, true, quickLangFilter);
        srcSel.value = quickSourceLang;
    }

    const tgtSel = modal.querySelector(".mt-tgt-select");
    if (tgtSel) {
        tgtSel.innerHTML = filterLangListHtml(tgt, false, quickLangFilter);
        if (tgtSel.querySelector(`option[value="${tgt}"]`)) {
            tgtSel.value = tgt;
        } else if (tgtSel.options.length > 0) {
            quickTargetLang = tgtSel.options[0].value;
            tgtSel.value = quickTargetLang;
        }
    }

    const inEl = modal.querySelector(".mt-quick-input");
    if (inEl) {
        inEl.setAttribute("placeholder", t("inputPlaceholder"));
        if (inEl.value !== quickInputText) inEl.value = quickInputText;
    }

    const outEl = modal.querySelector(".mt-quick-output");
    if (outEl) {
        outEl.setAttribute("placeholder", t("outputPlaceholder"));
        outEl.setAttribute("dir", getTargetDirection(tgt));
        outEl.value = quickOutputText;
    }

    const trBtn = modal.querySelector(".mt-translate-now-btn");
    if (trBtn) trBtn.textContent = t("translateNowBtn");

    const draftBtn = modal.querySelector(".mt-grab-draft-btn");
    if (draftBtn) draftBtn.textContent = t("grabDraftBtn");

    const cpBtn = modal.querySelector(".mt-copy-modal-btn");
    if (cpBtn) cpBtn.textContent = t("copyBtn");

    const insBtn = modal.querySelector(".mt-insert-chat-btn");
    if (insBtn) insBtn.textContent = t("insertChatBtn");
}

function openQuickTranslatorModal(initialText = "", initialTargetLang = null) {
    if (typeof document === "undefined") return;
    closeQuickModal();
    injectPluginStyles();

    if (initialText) quickInputText = String(initialText);
    if (initialTargetLang) quickTargetLang = normalizeGoogleLangCode(initialTargetLang, false);
    else if (!quickTargetLang) quickTargetLang = getEffectiveTargetLang();
    quickOutputText = "";
    quickDetectedLang = "";
    quickLangFilter = "";

    const backdrop = document.createElement("div");
    backdrop.id = MODAL_ID;
    backdrop.className = "mt-backdrop";
    backdrop.innerHTML = `
        <div class="mt-modal" role="dialog" aria-modal="true">
            <div class="mt-modal-header">
                <div class="mt-modal-title"></div>
                <button type="button" class="mt-btn mt-close-btn">✕</button>
            </div>
            <div class="mt-modal-body">
                <input type="text" class="mt-input mt-lang-filter" value="" />
                <div class="mt-lang-row">
                    <div class="mt-lang-col">
                        <label class="mt-muted mt-src-label"></label>
                        <select class="mt-select mt-src-select"></select>
                    </div>
                    <button type="button" class="mt-btn mt-swap-btn">⇄</button>
                    <div class="mt-lang-col">
                        <label class="mt-muted mt-tgt-label"></label>
                        <select class="mt-select mt-tgt-select"></select>
                    </div>
                </div>
                <textarea class="mt-textarea mt-quick-input" rows="4"></textarea>
                <div class="mt-modal-actions">
                    <button type="button" class="mt-btn mt-btn-primary mt-translate-now-btn"></button>
                    <button type="button" class="mt-btn mt-grab-draft-btn"></button>
                    <span class="mt-muted mt-quick-status"></span>
                </div>
                <textarea class="mt-textarea mt-quick-output" rows="4" readonly></textarea>
                <div class="mt-modal-actions">
                    <button type="button" class="mt-btn mt-copy-modal-btn"></button>
                    <button type="button" class="mt-btn mt-btn-primary mt-insert-chat-btn"></button>
                </div>
            </div>
        </div>
    `;

    backdrop.addEventListener("click", ev => {
        if (ev.target === backdrop) closeQuickModal();
    });
    backdrop.querySelector(".mt-close-btn")?.addEventListener("click", closeQuickModal);

    backdrop.querySelector(".mt-lang-filter")?.addEventListener("input", ev => {
        quickLangFilter = ev.target.value || "";
        const srcSel = backdrop.querySelector(".mt-src-select");
        const tgtSel = backdrop.querySelector(".mt-tgt-select");
        if (srcSel) srcSel.innerHTML = filterLangListHtml(quickSourceLang, true, quickLangFilter);
        if (tgtSel) {
            tgtSel.innerHTML = filterLangListHtml(quickTargetLang || getEffectiveTargetLang(), false, quickLangFilter);
            if (tgtSel.options.length > 0 && tgtSel.value) {
                quickTargetLang = tgtSel.value;
            }
        }
    });

    backdrop.querySelector(".mt-src-select")?.addEventListener("change", ev => {
        quickSourceLang = ev.target.value || "auto";
        runQuickModalTranslation();
    });

    backdrop.querySelector(".mt-tgt-select")?.addEventListener("change", ev => {
        quickTargetLang = ev.target.value || getEffectiveTargetLang();
        runQuickModalTranslation();
    });

    backdrop.querySelector(".mt-swap-btn")?.addEventListener("click", () => {
        const curSrc = quickSourceLang === "auto" ? normalizeGoogleLangCode(quickDetectedLang || detectDiscordLocale(), false) : quickSourceLang;
        const curTgt = quickTargetLang || getEffectiveTargetLang();
        quickSourceLang = curTgt;
        quickTargetLang = curSrc;
        if (quickOutputText) quickInputText = quickOutputText;
        renderQuickModalBody();
        runQuickModalTranslation();
    });

    const inputEl = backdrop.querySelector(".mt-quick-input");
    inputEl?.addEventListener("input", ev => {
        quickInputText = ev.target.value || "";
        if (quickDebounceTimer) clearTimeout(quickDebounceTimer);
        quickDebounceTimer = setTimeout(() => {
            quickDebounceTimer = null;
            runQuickModalTranslation();
        }, 420);
    });

    backdrop.querySelector(".mt-translate-now-btn")?.addEventListener("click", () => runQuickModalTranslation());

    backdrop.querySelector(".mt-grab-draft-btn")?.addEventListener("click", () => {
        const draft = getCurrentChatDraft();
        if (!draft) {
            showSafeToast(t("noDraftToast"), "MESSAGE");
            return;
        }
        quickInputText = draft;
        if (inputEl) inputEl.value = draft;
        runQuickModalTranslation();
    });

    backdrop.querySelector(".mt-copy-modal-btn")?.addEventListener("click", () => {
        if (quickOutputText) copyTextSafe(quickOutputText);
    });

    backdrop.querySelector(".mt-insert-chat-btn")?.addEventListener("click", () => {
        if (!quickOutputText) return;
        closeQuickModal();
        insertTextIntoDiscordChat(quickOutputText);
    });

    document.body.appendChild(backdrop);
    renderQuickModalBody();
    inputEl?.focus();

    if (quickInputText.trim()) {
        runQuickModalTranslation();
    }
}

// ---------- UI Localization Refresh ----------

function refreshLocalizedUi() {
    if (typeof document !== "undefined") {
        updateToolbarLocalization(document.getElementById(TOOLBAR_BTN_ID));
    }
    refreshAllVisibleHoverButtons();
    for (const msgId of activeTranslations.keys()) {
        attachCardToMessageDom(msgId);
    }
    if (isQuickModalOpen()) {
        renderQuickModalBody();
    }
    notifyUi();
}

// ---------- Keyboard Shortcut (Alt + T) ----------

function onGlobalKeyDown(ev) {
    if (!pluginRunning) return;
    if (ev.key === "Escape" && isQuickModalOpen()) {
        ev.preventDefault();
        ev.stopPropagation();
        closeQuickModal();
        return;
    }
    if (!settings.store.enableShortcut) return;
    if (ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && String(ev.key || "").toLowerCase() === "t") {
        const tag = ev.target?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || ev.target?.isContentEditable) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (isQuickModalOpen()) closeQuickModal();
        else {
            const sel = getSelectedTextIfInsideMessage(null);
            openQuickTranslatorModal(sel || "");
        }
    }
}

// ---------- Styles ----------

function injectPluginStyles() {
    if (typeof document === "undefined" || document.getElementById(STYLE_ELEMENT_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ELEMENT_ID;
    style.textContent = `
        .${HOVER_BTN_CLASS} {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            border-radius: 4px;
            cursor: pointer;
            color: var(--interactive-normal, #b5bac1);
            transition: color 0.12s ease, background 0.12s ease;
        }
        .${HOVER_BTN_CLASS}:hover {
            color: var(--interactive-hover, #dbdee1);
            background: var(--background-modifier-hover, rgba(255,255,255,0.07));
        }
        .${HOVER_BTN_CLASS}.is-translated {
            color: #38bdf8;
        }
        .mt-toolbar-btn {
            position: relative;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            margin: 0 4px;
            border-radius: 6px;
            cursor: pointer;
            color: var(--interactive-normal, #b5bac1);
            transition: color 0.12s ease, background 0.12s ease;
        }
        .mt-toolbar-btn:hover {
            color: var(--interactive-hover, #ffffff);
            background: var(--background-modifier-hover, rgba(255,255,255,0.08));
        }
        .${INLINE_HOST_CLASS} {
            display: block;
            margin-top: 6px;
            max-width: 100%;
        }
        .mt-inline-card {
            background: rgba(56, 189, 248, 0.08);
            border: 1px solid rgba(56, 189, 248, 0.25);
            border-inline-start: 3px solid #38bdf8;
            border-radius: 8px;
            padding: 8px 10px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            text-align: start;
            color: var(--text-normal, #f2f3f5);
        }
        .mt-inline-card.mt-error {
            background: rgba(239, 68, 68, 0.09);
            border-color: rgba(239, 68, 68, 0.35);
            border-inline-start-color: #ef4444;
        }
        .mt-card-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            flex-wrap: wrap;
        }
        .mt-badge {
            font-size: 11px;
            font-weight: 700;
            color: #7dd3fc;
        }
        .mt-badge-err {
            color: #fca5a5;
        }
        .mt-card-actions {
            display: flex;
            align-items: center;
            gap: 5px;
            flex-wrap: wrap;
        }
        .mt-inline-select {
            background: var(--background-tertiary, #1e1f22);
            border: 1px solid rgba(255,255,255,0.14);
            color: var(--text-normal, #ffffff);
            border-radius: 5px;
            padding: 2px 6px;
            font-size: 11px;
            max-width: 170px;
            outline: none;
            cursor: pointer;
        }
        .mt-mini-btn {
            border: 1px solid rgba(255,255,255,0.12);
            background: var(--background-secondary, #2b2d31);
            color: var(--text-normal, #ffffff);
            border-radius: 5px;
            padding: 2px 7px;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
        }
        .mt-mini-btn:hover { opacity: 0.9; }
        .mt-card-body {
            white-space: pre-wrap;
            word-break: break-word;
            unicode-bidi: plaintext;
            font-size: 13.5px;
            line-height: 1.5;
            user-select: text;
        }
        .mt-backdrop {
            position: fixed;
            inset: 0;
            z-index: 99992;
            background: rgba(0, 0, 0, 0.72);
            backdrop-filter: blur(4px);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .mt-modal {
            width: min(640px, 95vw);
            max-height: 88vh;
            background: var(--background-primary, #313338);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 14px;
            box-shadow: 0 24px 60px rgba(0,0,0,0.55);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            text-align: start;
            color: var(--text-normal, #dcddde);
        }
        .mt-modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 14px 18px;
            background: var(--background-secondary, #2b2d31);
            border-bottom: 1px solid rgba(255,255,255,0.08);
        }
        .mt-modal-title {
            font-size: 15.5px;
            font-weight: 800;
            color: #ffffff;
        }
        .mt-modal-body {
            padding: 14px 18px 18px;
            display: flex;
            flex-direction: column;
            gap: 10px;
            overflow-y: auto;
        }
        .mt-lang-row {
            display: flex;
            align-items: flex-end;
            gap: 8px;
            flex-wrap: wrap;
        }
        .mt-lang-col {
            flex: 1;
            min-width: 180px;
            display: flex;
            flex-direction: column;
            gap: 4px;
        }
        .mt-textarea {
            width: 100%;
            box-sizing: border-box;
            background: var(--background-tertiary, #1e1f22);
            border: 1px solid rgba(255,255,255,0.12);
            color: var(--text-normal, #ffffff);
            border-radius: 8px;
            padding: 10px;
            font-size: 13.5px;
            font-family: inherit;
            resize: vertical;
            outline: none;
        }
        .mt-textarea:focus { border-color: #38bdf8; }
        .mt-modal-actions {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }
        .mt-muted {
            font-size: 12px;
            color: var(--text-muted, #949ba4);
        }
        .mt-input, .mt-select {
            background: var(--background-tertiary, #1e1f22);
            border: 1px solid rgba(255,255,255,0.12);
            color: var(--text-normal, #ffffff);
            border-radius: 7px;
            padding: 7px 10px;
            font-size: 13px;
            outline: none;
        }
        .mt-input:focus, .mt-select:focus { border-color: #38bdf8; }
        .mt-btn {
            border: 1px solid rgba(255,255,255,0.1);
            background: var(--button-secondary-background, #383a40);
            color: var(--text-normal, #ffffff);
            padding: 6px 11px;
            border-radius: 7px;
            cursor: pointer;
            font-size: 12px;
            font-weight: 600;
        }
        .mt-btn:hover { opacity: 0.92; }
        .mt-btn-primary {
            background: #0284c7;
            border-color: #38bdf8;
            color: #ffffff;
        }
        .mt-btn-danger {
            background: rgba(239, 68, 68, 0.18);
            border-color: rgba(239, 68, 68, 0.35);
            color: #fca5a5;
        }
        .mt-settings-root {
            text-align: start;
            display: flex;
            flex-direction: column;
            gap: 12px;
            color: var(--text-normal, #dcddde);
            font-size: 13px;
        }
        .mt-settings-card {
            background: var(--background-secondary, #2b2d31);
            border: 1px solid rgba(255,255,255,0.08);
            border-radius: 10px;
            padding: 14px;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        .mt-toggle {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            cursor: pointer;
        }
    `;
    document.head.appendChild(style);
}

function removePluginStyles() {
    if (typeof document === "undefined") return;
    document.getElementById(STYLE_ELEMENT_ID)?.remove();
}

// ---------- Settings UI Panel ----------

function MessageTranslatorSettingsPanel() {
    const R = getReactRef();
    const c = getCommonRef();
    const useStateFn = R?.useState || c.useState;
    const useEffectFn = R?.useEffect || c.useEffect;

    const s = settings.use([
        "targetLang",
        "uiLanguage",
        "service",
        "showHoverButton",
        "showToolbarButton",
        "showContextMenu",
        "enableShortcut"
    ]) || settings.store;

    if (!R || typeof R.createElement !== "function" || !useStateFn || !useEffectFn) {
        return null;
    }

    const [, setTick] = useStateFn(0);

    useEffectFn(() => {
        injectPluginStyles();
        const unsub = subscribeUi(() => setTick(v => v + 1));
        return () => {
            unsub();
            if (!pluginRunning) removePluginStyles();
        };
    }, []);

    const h = R.createElement;
    const uiLang = getEffectiveUiLanguage();
    const dir = getUiDirection(uiLang);
    const detectedUiName = UI_LANG_NAMES[normalizeUiLanguageCode(detectDiscordLocale()) || "en"] || "English";
    const detectedTargetName = getLanguageShortLabel(normalizeGoogleLangCode(detectDiscordLocale(), false));
    const pinnedSet = new Set(PINNED_TARGET_CODES);

    const renderTargetOptions = () => [
        h("option", { key: "auto", value: "auto" }, t("targetAutoOption", { lang: detectedTargetName })),
        h("optgroup", { key: "pop", label: t("popularGroup") },
            PINNED_TARGET_CODES.map(code => LANG_BY_CODE[code]).filter(Boolean).map(l =>
                h("option", { key: l.code, value: l.code }, l.label)
            )
        ),
        h("optgroup", { key: "all", label: t("allLanguagesGroup") },
            GOOGLE_LANGUAGES.filter(l => !pinnedSet.has(l.code)).map(l =>
                h("option", { key: l.code, value: l.code }, l.label)
            )
        )
    ];

    return h("div", { className: "mt-settings-root", dir },
        h("div", { className: "mt-settings-card" },
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("div", null,
                    h("div", { style: { fontWeight: 700, fontSize: "14px", color: "#fff" } }, t("settingsTitle")),
                    h("div", { className: "mt-muted" }, t("settingsSubtitle"))
                ),
                h("button", {
                    type: "button",
                    className: "mt-btn mt-btn-primary",
                    onClick: () => openQuickTranslatorModal("")
                }, t("openQuickBtn"))
            ),
            h("div", { className: "mt-muted" }, t("howToUseTip"))
        ),
        h("div", { className: "mt-settings-card" },
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("span", null, t("defaultTargetLabel")),
                h("select", {
                    className: "mt-select",
                    style: { maxWidth: "280px" },
                    value: s.targetLang || "auto",
                    onChange: e => {
                        settings.store.targetLang = e.target.value || "auto";
                        refreshLocalizedUi();
                    }
                }, ...renderTargetOptions())
            ),
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("span", null, t("uiLanguageLabel")),
                h("select", {
                    className: "mt-select",
                    value: s.uiLanguage || "auto",
                    onChange: e => {
                        settings.store.uiLanguage = e.target.value || "auto";
                        refreshLocalizedUi();
                    }
                },
                    h("option", { key: "auto", value: "auto" }, t("uiAutoOption", { lang: detectedUiName })),
                    UI_LANGUAGES.map(l => h("option", { key: l.code, value: l.code }, l.nativeName))
                )
            ),
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("span", null, t("providerLabel")),
                h("select", {
                    className: "mt-select",
                    value: s.service || "auto",
                    onChange: e => { settings.store.service = e.target.value || "auto"; }
                },
                    h("option", { value: "auto" }, t("providerAuto")),
                    h("option", { value: "pa" }, t("providerPa")),
                    h("option", { value: "gtx" }, t("providerGtx"))
                )
            )
        ),
        h("div", { className: "mt-settings-card" },
            h("label", { className: "mt-toggle" },
                h("span", null, t("showHoverToggle")),
                h("input", {
                    type: "checkbox",
                    checked: Boolean(s.showHoverButton),
                    onChange: e => {
                        settings.store.showHoverButton = e.target.checked;
                        if (!e.target.checked) removeAllHoverButtons();
                    }
                })
            ),
            h("label", { className: "mt-toggle" },
                h("span", null, t("showToolbarToggle")),
                h("input", {
                    type: "checkbox",
                    checked: Boolean(s.showToolbarButton),
                    onChange: e => {
                        settings.store.showToolbarButton = e.target.checked;
                        ensureToolbarButton();
                    }
                })
            ),
            h("label", { className: "mt-toggle" },
                h("span", null, t("showContextToggle")),
                h("input", {
                    type: "checkbox",
                    checked: Boolean(s.showContextMenu),
                    onChange: e => { settings.store.showContextMenu = e.target.checked; }
                })
            ),
            h("label", { className: "mt-toggle" },
                h("span", null, t("shortcutToggle")),
                h("input", {
                    type: "checkbox",
                    checked: Boolean(s.enableShortcut),
                    onChange: e => { settings.store.enableShortcut = e.target.checked; }
                })
            ),
            activeTranslations.size > 0 && h("div", { style: { display: "flex", justifyContent: "flex-end" } },
                h("button", {
                    type: "button",
                    className: "mt-btn mt-btn-danger",
                    onClick: () => {
                        clearAllInlineTranslations();
                        showSafeToast(t("clearedToast"), "MESSAGE");
                    }
                }, t("clearVisibleBtn", { count: activeTranslations.size }))
            )
        )
    );
}

function renderMessageTranslatorSettingsPanel() {
    const R = getReactRef();
    if (!R || typeof R.createElement !== "function") return null;
    return R.createElement(MessageTranslatorSettingsPanel, null);
}

const settings = definePluginSettings({
    panel: {
        type: OptionType.COMPONENT,
        description: "MessageTranslator settings",
        component: renderMessageTranslatorSettingsPanel
    },
    targetLang: {
        type: OptionType.CUSTOM,
        default: "auto"
    },
    uiLanguage: {
        type: OptionType.CUSTOM,
        default: "auto"
    },
    service: {
        type: OptionType.CUSTOM,
        default: "auto"
    },
    showHoverButton: {
        type: OptionType.CUSTOM,
        default: true
    },
    showToolbarButton: {
        type: OptionType.CUSTOM,
        default: true
    },
    showContextMenu: {
        type: OptionType.CUSTOM,
        default: true
    },
    enableShortcut: {
        type: OptionType.CUSTOM,
        default: true
    }
});

// ---------- Message Context Menu Patch ----------

function messageContextPatch(children, ctx) {
    try {
        if (!settings.store.showContextMenu) return;
        const message = ctx && ctx.message;
        if (!message || !message.id || !Array.isArray(children)) return;
        const c = getCommonRef();
        const R = getReactRef();
        const Menu = c.Menu;
        if (!R || !Menu || !Menu.MenuGroup || !Menu.MenuItem) return;

        const msgEl = typeof document !== "undefined"
            ? document.getElementById(`chat-messages-${message.channel_id}-${message.id}`)
            : null;
        const extracted = extractTranslatableMessageText(message, msgEl);
        if (!extracted.text) return;

        const defaultTarget = getEffectiveTargetLang();
        const defaultTargetName = getLanguageShortLabel(defaultTarget);
        const alreadyTranslated = activeTranslations.has(String(message.id));

        const subMenuItems = [
            ...PINNED_TARGET_CODES.map(code =>
                R.createElement(Menu.MenuItem, {
                    key: `mt-lang-${code}`,
                    id: `mt-translate-to-${code}`,
                    label: LANG_BY_CODE[code]?.label || code,
                    action: () => translateMessageById(message.channel_id, message.id, code, extracted.text, extracted.guildId)
                })
            ),
            R.createElement(Menu.MenuItem, {
                key: "mt-more-langs",
                id: "mt-translate-more-langs",
                label: t("ctxMoreLanguages"),
                action: () => openQuickTranslatorModal(extracted.text, defaultTarget)
            })
        ];

        const groupItems = [
            R.createElement(Menu.MenuItem, {
                key: "mt-translate-default",
                id: "mt-translate-default",
                label: t("ctxTranslate", { lang: defaultTargetName }),
                icon: makeReactTranslateIcon,
                leadingAccessory: { type: "icon", icon: makeReactTranslateIcon },
                action: () => translateMessageById(message.channel_id, message.id, defaultTarget, extracted.text, extracted.guildId)
            }),
            R.createElement(Menu.MenuItem, {
                key: "mt-translate-sub",
                id: "mt-translate-sub",
                label: t("ctxTranslateTo")
            }, ...subMenuItems)
        ];

        if (alreadyTranslated) {
            groupItems.push(
                R.createElement(Menu.MenuItem, {
                    key: "mt-hide-translation",
                    id: "mt-hide-translation",
                    label: t("ctxHideTranslation"),
                    action: () => dismissMessageTranslation(message.id)
                })
            );
        }

        children.push(
            R.createElement(Menu.MenuGroup, null, ...groupItems)
        );
    } catch {}
}

// ---------- Plugin Export (Must stay last because evalUserPlugin rewrites `export default` to `return`) ----------

export default definePlugin({
    name: PLUGIN_NAME,
    get description() {
        return t("pluginDescription");
    },
    authors: [{ name: "iMAboud", id: 0n }],
    tags: ["Chat", "Utility", "Shortcuts"],
    startAt: StartAt?.WebpackReady || "WebpackReady",
    settings,
    contextMenus: {
        message: messageContextPatch
    },

    start() {
        if (pluginRunning) return;
        pluginRunning = true;
        lastActiveUiKey = `${settings.store.uiLanguage || "auto"}:${settings.store.targetLang || "auto"}:${detectDiscordLocale()}`;
        injectPluginStyles();

        if (typeof document !== "undefined") {
            document.addEventListener("mouseover", onDocumentMouseOver, true);
        }
        if (typeof window !== "undefined") {
            window.addEventListener("keydown", onGlobalKeyDown, true);
        }

        const syncLocaleIfNeeded = () => {
            if (!pluginRunning) return;
            const nextKey = `${settings.store.uiLanguage || "auto"}:${settings.store.targetLang || "auto"}:${detectDiscordLocale()}`;
            if (nextKey !== lastActiveUiKey) {
                lastActiveUiKey = nextKey;
                refreshLocalizedUi();
            }
        };

        try {
            const LocaleStore = getStoreSafe("LocaleStore");
            if (LocaleStore && typeof LocaleStore.addChangeListener === "function") {
                LocaleStore.addChangeListener(syncLocaleIfNeeded);
                fluxUnsubs.push(() => LocaleStore.removeChangeListener?.(syncLocaleIfNeeded));
            }
        } catch {}

        try {
            if (typeof MutationObserver !== "undefined" && typeof document !== "undefined" && document.documentElement) {
                const langObserver = new MutationObserver(syncLocaleIfNeeded);
                langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
                fluxUnsubs.push(() => langObserver.disconnect());
            }
        } catch {}

        const c = getCommonRef();
        const fd = c.FluxDispatcher || (typeof FluxDispatcher !== "undefined" ? FluxDispatcher : null);
        if (fd && typeof fd.subscribe === "function") {
            const onNav = () => setTimeout(() => {
                ensureToolbarButton();
                syncVisibleInlineCards();
            }, 140);
            for (const evt of ["CHANNEL_SELECT", "GUILD_SELECT", "CONNECTION_OPEN"]) {
                try {
                    fd.subscribe(evt, onNav);
                    fluxUnsubs.push(() => fd.unsubscribe?.(evt, onNav));
                } catch {}
            }
            for (const evt of ["I18N_LOAD_MODULES_SUCCESS", "USER_SETTINGS_PROTO_UPDATE", "LOCALIZATION_SET_LOCALE"]) {
                try {
                    const onLocaleEvt = () => setTimeout(syncLocaleIfNeeded, 30);
                    fd.subscribe(evt, onLocaleEvt);
                    fluxUnsubs.push(() => fd.unsubscribe?.(evt, onLocaleEvt));
                } catch {}
            }
        }

        ensureToolbarButton();
        toolbarPollTimer = setInterval(() => {
            ensureToolbarButton();
            syncVisibleInlineCards();
            syncLocaleIfNeeded();
        }, 1600);
    },

    stop() {
        pluginRunning = false;
        lastHoveredMsgId = "";
        lastActiveUiKey = "";
        if (toolbarPollTimer) {
            clearInterval(toolbarPollTimer);
            toolbarPollTimer = null;
        }
        if (hoverRafId) {
            cancelAnimationFrame(hoverRafId);
            hoverRafId = 0;
        }
        if (hoverTimerId) {
            clearTimeout(hoverTimerId);
            hoverTimerId = null;
        }
        if (quickDebounceTimer) {
            clearTimeout(quickDebounceTimer);
            quickDebounceTimer = null;
        }
        while (fluxUnsubs.length) {
            try { fluxUnsubs.pop()(); } catch {}
        }
        if (typeof document !== "undefined") {
            document.removeEventListener("mouseover", onDocumentMouseOver, true);
        }
        if (typeof window !== "undefined") {
            window.removeEventListener("keydown", onGlobalKeyDown, true);
        }
        closeQuickModal();
        clearAllInlineTranslations();
        removeToolbarButton();
        removeAllHoverButtons();
        removePluginStyles();
        uiSubscribers.clear();
        translationCache.clear();
    }
});
