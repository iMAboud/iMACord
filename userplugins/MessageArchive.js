import definePlugin, { OptionType, StartAt } from "@utils/types";
import { definePluginSettings } from "@api/Settings";

const PLUGIN_NAME = "MessageArchive";
const DATASTORE_KEY = "MessageArchive_items_v1";
const IDB_FALLBACK_NAME = "VencordMessageArchiveDB";
const IDB_FALLBACK_STORE = "archive_store";
const STYLE_ELEMENT_ID = "vc-message-archive-style";
const TOOLBAR_BTN_ID = "ma-toolbar-archive-btn";
const MODAL_ID = "ma-archive-modal";
const HOVER_BTN_CLASS = "ma-msg-action-btn";

const DEFAULT_FOLDERS = ["عام", "مهم", "أصدقاء", "شغل", "أكواد"];
const FOLDER_KEY_MAP = {
    "عام": "folderGeneral",
    "مهم": "folderImportant",
    "أصدقاء": "folderFriends",
    "شغل": "folderWork",
    "أكواد": "folderCode"
};

const RTL_LANGUAGES = new Set(["ar", "he"]);

const SUPPORTED_LANGUAGES = [
    { code: "ar", nativeName: "العربية", dateLocale: "ar-SA" },
    { code: "en", nativeName: "English", dateLocale: "en-US" },
    { code: "zh-CN", nativeName: "简体中文", dateLocale: "zh-CN" },
    { code: "zh-TW", nativeName: "繁體中文", dateLocale: "zh-TW" },
    { code: "ja", nativeName: "日本語", dateLocale: "ja-JP" },
    { code: "ko", nativeName: "한국어", dateLocale: "ko-KR" },
    { code: "es", nativeName: "Español", dateLocale: "es-ES" },
    { code: "fr", nativeName: "Français", dateLocale: "fr-FR" },
    { code: "de", nativeName: "Deutsch", dateLocale: "de-DE" },
    { code: "pt", nativeName: "Português", dateLocale: "pt-BR" },
    { code: "ru", nativeName: "Русский", dateLocale: "ru-RU" },
    { code: "tr", nativeName: "Türkçe", dateLocale: "tr-TR" },
    { code: "it", nativeName: "Italiano", dateLocale: "it-IT" },
    { code: "pl", nativeName: "Polski", dateLocale: "pl-PL" },
    { code: "nl", nativeName: "Nederlands", dateLocale: "nl-NL" },
    { code: "id", nativeName: "Bahasa Indonesia", dateLocale: "id-ID" },
    { code: "vi", nativeName: "Tiếng Việt", dateLocale: "vi-VN" },
    { code: "th", nativeName: "ไทย", dateLocale: "th-TH" },
    { code: "hi", nativeName: "हिन्दी", dateLocale: "hi-IN" },
    { code: "uk", nativeName: "Українська", dateLocale: "uk-UA" },
    { code: "sv", nativeName: "Svenska", dateLocale: "sv-SE" },
    { code: "no", nativeName: "Norsk", dateLocale: "nb-NO" },
    { code: "da", nativeName: "Dansk", dateLocale: "da-DK" },
    { code: "fi", nativeName: "Suomi", dateLocale: "fi-FI" },
    { code: "cs", nativeName: "Čeština", dateLocale: "cs-CZ" },
    { code: "el", nativeName: "Ελληνικά", dateLocale: "el-GR" },
    { code: "hu", nativeName: "Magyar", dateLocale: "hu-HU" },
    { code: "ro", nativeName: "Română", dateLocale: "ro-RO" },
    { code: "bg", nativeName: "Български", dateLocale: "bg-BG" },
    { code: "hr", nativeName: "Hrvatski", dateLocale: "hr-HR" },
    { code: "lt", nativeName: "Lietuvių", dateLocale: "lt-LT" },
    { code: "he", nativeName: "עברית", dateLocale: "he-IL" }
];

const LANGUAGE_INFO_BY_CODE = Object.fromEntries(SUPPORTED_LANGUAGES.map(l => [l.code, l]));

const TRANSLATIONS = {
    ar: {
        pluginDescription: "أرشيف سريع لحفظ الرسائل المهمة في السيرفرات أو الخاص مع الأصدقاء بضغطة زر والرجوع لها فوراً 📦",
        settingsTitle: "📦 أرشيف الرسائل",
        settingsSavedSummary: "المحفوظة: {total} رسالة (خاص: {dm} • سيرفرات: {srv})",
        openArchiveNow: "📦 فتح الأرشيف الآن",
        howToSaveTip: "طريقة الحفظ: مرّر الماوس على أي رسالة واضغط أيقونة الحفظ 🔖، أو كلك يمين على الرسالة ← «حفظ في الأرشيف».",
        languageLabel: "لغة الإضافة:",
        languageAutoOption: "تلقائي — لغة ديسكورد ({lang})",
        showHoverToggle: "إظهار زر الأرشفة بضغطة واحدة عند تمرير الماوس على الرسالة",
        showToolbarToggle: "إظهار زر الأرشيف في الشريط العلوي للديسكورد",
        shortcutToggle: "اختصار الكيبورد (Alt + A) لفتح الأرشيف بسرعة",
        toastToggle: "إظهار تنبيه عند حفظ أو إزالة رسالة",
        defaultFolderLabel: "التصنيف الافتراضي للحفظ السريع:",
        exportBtn: "⬇️ تصدير نسخة احتياطية (JSON)",
        exportShort: "⬇️ تصدير",
        exportTitle: "تصدير نسخة احتياطية JSON",
        importBtn: "⬆️ استيراد نسخة احتياطية",
        clearAllBtn: "🗑️ مسح كل الأرشيف",
        clearConfirmBtn: "⚠️ تأكيد مسح الأرشيف بالكامل",
        clearedToast: "تم مسح جميع الرسائل من الأرشيف.",
        removedToast: "تمت إزالة الرسالة من الأرشيف.",
        savedToast: "📥 تم حفظ الرسالة في الأرشيف ({folder})",
        jumpFailToast: "تعذر الانتقال إلى الرسالة — قد تكون القناة غير متاحة.",
        copiedToast: "📋 تم نسخ نص الرسالة.",
        copyFailToast: "تعذر النسخ التلقائي للحافظة.",
        exportedToast: "تم تصدير نسخة احتياطية من الأرشيف.",
        exportFailToast: "تعذر تصدير الملف.",
        importedToast: "تم استيراد {count} رسالة جديدة للأرشيف.",
        importFailToast: "فشل استيراد الملف — تأكد أنه ملف JSON صحيح للأرشيف.",
        hoverSave: "حفظ في الأرشيف",
        hoverRemove: "إزالة من الأرشيف",
        hoverRemoveTitle: "محفوظة في الأرشيف — اضغط للإزالة",
        toolbarLabel: "أرشيف الرسائل",
        toolbarTitle: "أرشيف الرسائل (Alt + A)",
        modalTitle: "📦 أرشيف الرسائل المهمة",
        closeLabel: "إغلاق",
        searchPlaceholder: "ابحث في الرسائل، أسماء الأصدقاء، السيرفرات، أو الملاحظات...",
        modalSummary: "إجمالي: {total} • خاص: {dm} • سيرفرات: {srv}",
        tabAll: "الكل ({count})",
        tabDm: "💬 الخاص والأصدقاء ({count})",
        tabServer: "🏠 السيرفرات ({count})",
        tabPinned: "⭐ المثبّتة ({count})",
        allFolders: "كل التصنيفات",
        emptyTitle: "الأرشيف فارغ حالياً",
        emptyNoMatch: "لا توجد رسائل تطابق البحث أو الفلتر",
        emptyHint: "مرّر الماوس على أي رسالة (في الخاص أو السيرفر) واضغط أيقونة الحفظ 🔖 أو كلك يمين ← «حفظ في الأرشيف».",
        noTextMsg: "(رسالة بدون نص — مرفق أو تضمين)",
        folderTitle: "تصنيف الرسالة",
        notePlaceholder: "اكتب ملاحظتك على هذه الرسالة...",
        save: "حفظ",
        cancel: "إلغاء",
        jumpBtn: "↗️ الانتقال للرسالة",
        copyBtn: "📋 نسخ",
        noteBtn: "📝 ملاحظة",
        pinBtn: "☆ تثبيت",
        pinnedBtn: "⭐ مثبّتة",
        deleteBtn: "🗑️ حذف",
        ctxSave: "📦 حفظ في الأرشيف",
        ctxRemove: "🗑️ إزالة من الأرشيف",
        dmScopeName: "الخاص والأصدقاء (DM)",
        dmGroupFallback: "مجموعة خاصة",
        dmChatFallback: "محادثة خاصة",
        dmWith: "مع {name}",
        serverFallback: "سيرفر",
        unknownUser: "مستخدم",
        attachmentFallback: "ملف مرفق",
        folderGeneral: "عام",
        folderImportant: "مهم",
        folderFriends: "أصدقاء",
        folderWork: "شغل",
        folderCode: "أكواد"
    },
    en: {
        pluginDescription: "Quick archive to save important messages from servers or friend DMs in one click and jump back anytime 📦",
        settingsTitle: "📦 Message Archive",
        settingsSavedSummary: "Saved: {total} messages (DMs: {dm} • Servers: {srv})",
        openArchiveNow: "📦 Open Archive Now",
        howToSaveTip: "How to save: Hover over any message and click the 🔖 bookmark icon, or right-click a message → \"Save to Archive\".",
        languageLabel: "Plugin Language:",
        languageAutoOption: "Auto — Discord Language ({lang})",
        showHoverToggle: "Show 1-click archive button when hovering over a message",
        showToolbarToggle: "Show archive button in Discord's top toolbar",
        shortcutToggle: "Keyboard shortcut (Alt + A) to open archive quickly",
        toastToggle: "Show notification toast when saving or removing a message",
        defaultFolderLabel: "Default folder for quick save:",
        exportBtn: "⬇️ Export Backup (JSON)",
        exportShort: "⬇️ Export",
        exportTitle: "Export JSON backup",
        importBtn: "⬆️ Import Backup",
        clearAllBtn: "🗑️ Clear Entire Archive",
        clearConfirmBtn: "⚠️ Confirm Clear All",
        clearedToast: "All archived messages have been cleared.",
        removedToast: "Message removed from archive.",
        savedToast: "📥 Saved message to archive ({folder})",
        jumpFailToast: "Could not jump to message — the channel may be unavailable.",
        copiedToast: "📋 Message text copied.",
        copyFailToast: "Failed to copy automatically to clipboard.",
        exportedToast: "Archive backup exported.",
        exportFailToast: "Failed to export file.",
        importedToast: "Imported {count} new message(s) to archive.",
        importFailToast: "Failed to import file — please select a valid archive JSON.",
        hoverSave: "Save to Archive",
        hoverRemove: "Remove from Archive",
        hoverRemoveTitle: "Saved in Archive — click to remove",
        toolbarLabel: "Message Archive",
        toolbarTitle: "Message Archive (Alt + A)",
        modalTitle: "📦 Saved Message Archive",
        closeLabel: "Close",
        searchPlaceholder: "Search messages, friends, servers, or notes...",
        modalSummary: "Total: {total} • DMs: {dm} • Servers: {srv}",
        tabAll: "All ({count})",
        tabDm: "💬 DMs & Friends ({count})",
        tabServer: "🏠 Servers ({count})",
        tabPinned: "⭐ Pinned ({count})",
        allFolders: "All Folders",
        emptyTitle: "Archive is empty",
        emptyNoMatch: "No messages match your search or filter",
        emptyHint: "Hover over any message (DM or server) and click 🔖 or right-click → \"Save to Archive\".",
        noTextMsg: "(No text — attachment or embed)",
        folderTitle: "Message folder",
        notePlaceholder: "Write a note for this message...",
        save: "Save",
        cancel: "Cancel",
        jumpBtn: "↗️ Jump to Message",
        copyBtn: "📋 Copy",
        noteBtn: "📝 Note",
        pinBtn: "☆ Pin",
        pinnedBtn: "⭐ Pinned",
        deleteBtn: "🗑️ Delete",
        ctxSave: "📦 Save to Archive",
        ctxRemove: "🗑️ Remove from Archive",
        dmScopeName: "Direct Messages",
        dmGroupFallback: "Group DM",
        dmChatFallback: "Direct Message",
        dmWith: "With {name}",
        serverFallback: "Server",
        unknownUser: "User",
        attachmentFallback: "Attachment",
        folderGeneral: "General",
        folderImportant: "Important",
        folderFriends: "Friends",
        folderWork: "Work",
        folderCode: "Code"
    },
    "zh-CN": {
        pluginDescription: "一键快速归档服务器或好友私信中的重要消息，随时搜索并跳转回原消息 📦",
        settingsTitle: "📦 消息归档",
        settingsSavedSummary: "已保存: {total} 条消息 (私信: {dm} • 服务器: {srv})",
        openArchiveNow: "📦 立即打开归档",
        howToSaveTip: "保存方法：将鼠标悬停在任意消息上点击 🔖 图标，或右键消息 → 「保存到归档」。",
        languageLabel: "插件语言：",
        languageAutoOption: "自动 — 跟随 Discord ({lang})",
        showHoverToggle: "悬停消息时显示一键归档按钮",
        showToolbarToggle: "在 Discord 顶部工具栏显示归档按钮",
        shortcutToggle: "使用快捷键 (Alt + A) 快速打开归档",
        toastToggle: "保存或移除消息时显示提示",
        defaultFolderLabel: "快速保存默认分类：",
        exportBtn: "⬇️ 导出备份 (JSON)",
        exportShort: "⬇️ 导出",
        exportTitle: "导出 JSON 备份",
        importBtn: "⬆️ 导入备份",
        clearAllBtn: "🗑️ 清空全部归档",
        clearConfirmBtn: "⚠️ 确认清空全部",
        clearedToast: "已清空全部归档消息。",
        removedToast: "已从归档中移除消息。",
        savedToast: "📥 已将消息保存到归档 ({folder})",
        jumpFailToast: "无法跳转到该消息 — 频道可能不可用。",
        copiedToast: "📋 已复制消息内容。",
        copyFailToast: "无法自动复制到剪贴板。",
        exportedToast: "已导出归档备份文件。",
        exportFailToast: "导出文件失败。",
        importedToast: "已导入 {count} 条新消息到归档。",
        importFailToast: "导入失败 — 请确认选择了有效的归档 JSON 文件。",
        hoverSave: "保存到归档",
        hoverRemove: "从归档移除",
        hoverRemoveTitle: "已归档 — 点击移除",
        toolbarLabel: "消息归档",
        toolbarTitle: "消息归档 (Alt + A)",
        modalTitle: "📦 重要消息归档",
        closeLabel: "关闭",
        searchPlaceholder: "搜索消息、好友名称、服务器或备注...",
        modalSummary: "总计: {total} • 私信: {dm} • 服务器: {srv}",
        tabAll: "全部 ({count})",
        tabDm: "💬 私信与好友 ({count})",
        tabServer: "🏠 服务器 ({count})",
        tabPinned: "⭐ 已置顶 ({count})",
        allFolders: "全部分类",
        emptyTitle: "归档暂无内容",
        emptyNoMatch: "没有符合搜索或筛选条件的消息",
        emptyHint: "将鼠标悬停在任意消息（私信或服务器）上点击 🔖 或右键 → 「保存到归档」。",
        noTextMsg: "（无文本内容 — 附件或嵌入内容）",
        folderTitle: "消息分类",
        notePlaceholder: "为此消息添加备注...",
        save: "保存",
        cancel: "取消",
        jumpBtn: "↗️ 跳转到消息",
        copyBtn: "📋 复制",
        noteBtn: "📝 备注",
        pinBtn: "☆ 置顶",
        pinnedBtn: "⭐ 已置顶",
        deleteBtn: "🗑️ 删除",
        ctxSave: "📦 保存到归档",
        ctxRemove: "🗑️ 从归档移除",
        dmScopeName: "私信与好友",
        dmGroupFallback: "群聊私信",
        dmChatFallback: "私信聊天",
        dmWith: "与 {name}",
        serverFallback: "服务器",
        unknownUser: "用户",
        attachmentFallback: "附件文件",
        folderGeneral: "常规",
        folderImportant: "重要",
        folderFriends: "好友",
        folderWork: "工作",
        folderCode: "代码"
    },
    "zh-TW": {
        pluginDescription: "一鍵快速封存伺服器或好友私訊中的重要訊息，隨時搜尋並跳轉回原訊息 📦",
        settingsTitle: "📦 訊息封存",
        settingsSavedSummary: "已儲存: {total} 則訊息 (私訊: {dm} • 伺服器: {srv})",
        openArchiveNow: "📦 立即開啟封存",
        howToSaveTip: "儲存方式：將滑鼠停在任意訊息上點擊 🔖 圖示，或右鍵訊息 → 「儲存至封存」。",
        languageLabel: "外掛語言：",
        languageAutoOption: "自動 — 跟隨 Discord ({lang})",
        showHoverToggle: "滑鼠懸停訊息時顯示一鍵封存按鈕",
        showToolbarToggle: "在 Discord 頂部工具列顯示封存按鈕",
        shortcutToggle: "使用快速鍵 (Alt + A) 快速開啟封存",
        toastToggle: "儲存或移除訊息時顯示通知",
        defaultFolderLabel: "快速儲存預設分類：",
        exportBtn: "⬇️ 匯出備份 (JSON)",
        exportShort: "⬇️ 匯出",
        exportTitle: "匯出 JSON 備份",
        importBtn: "⬆️ 匯入備份",
        clearAllBtn: "🗑️ 清空全部封存",
        clearConfirmBtn: "⚠️ 確認清空全部",
        clearedToast: "已清空所有封存訊息。",
        removedToast: "已從封存中移除訊息。",
        savedToast: "📥 已將訊息儲存至封存 ({folder})",
        jumpFailToast: "無法跳轉至該訊息 — 頻道可能無法使用。",
        copiedToast: "📋 已複製訊息文字。",
        copyFailToast: "無法自動複製到剪貼簿。",
        exportedToast: "已匯出封存備份檔。",
        exportFailToast: "匯出檔案失敗。",
        importedToast: "已匯入 {count} 則新訊息至封存。",
        importFailToast: "匯入失敗 — 請確認這是有效的封存 JSON 檔案。",
        hoverSave: "儲存至封存",
        hoverRemove: "從封存移除",
        hoverRemoveTitle: "已封存 — 點擊移除",
        toolbarLabel: "訊息封存",
        toolbarTitle: "訊息封存 (Alt + A)",
        modalTitle: "📦 重要訊息封存",
        closeLabel: "關閉",
        searchPlaceholder: "搜尋訊息、好友名稱、伺服器或備註...",
        modalSummary: "總計: {total} • 私訊: {dm} • 伺服器: {srv}",
        tabAll: "全部 ({count})",
        tabDm: "💬 私訊與好友 ({count})",
        tabServer: "🏠 伺服器 ({count})",
        tabPinned: "⭐ 已釘選 ({count})",
        allFolders: "全部分類",
        emptyTitle: "封存目前為空",
        emptyNoMatch: "沒有符合搜尋或篩選條件的訊息",
        emptyHint: "將滑鼠停在任意訊息（私訊或伺服器）上點擊 🔖 或右鍵 → 「儲存至封存」。",
        noTextMsg: "（無文字內容 — 附件或嵌入內容）",
        folderTitle: "訊息分類",
        notePlaceholder: "為這則訊息寫下備註...",
        save: "儲存",
        cancel: "取消",
        jumpBtn: "↗️ 跳轉至訊息",
        copyBtn: "📋 複製",
        noteBtn: "📝 備註",
        pinBtn: "☆ 釘選",
        pinnedBtn: "⭐ 已釘選",
        deleteBtn: "🗑️ 刪除",
        ctxSave: "📦 儲存至封存",
        ctxRemove: "🗑️ 從封存移除",
        dmScopeName: "私訊與好友",
        dmGroupFallback: "群組私訊",
        dmChatFallback: "私人對話",
        dmWith: "與 {name}",
        serverFallback: "伺服器",
        unknownUser: "使用者",
        attachmentFallback: "附加檔案",
        folderGeneral: "一般",
        folderImportant: "重要",
        folderFriends: "好友",
        folderWork: "工作",
        folderCode: "程式碼"
    },
    ja: {
        pluginDescription: "サーバーやフレンドとのDMの重要なメッセージをワンクリックで保存し、いつでもすぐに見返せます 📦",
        settingsTitle: "📦 メッセージアーカイブ",
        settingsSavedSummary: "保存済み: {total} 件 (DM: {dm} • サーバー: {srv})",
        openArchiveNow: "📦 今すぐアーカイブを開く",
        howToSaveTip: "保存方法: メッセージにカーソルを合わせて 🔖 をクリック、または右クリック →「アーカイブに保存」。",
        languageLabel: "プラグイン言語:",
        languageAutoOption: "自動 — Discord の言語 ({lang})",
        showHoverToggle: "メッセージのホバー時にワンクリック保存ボタンを表示",
        showToolbarToggle: "Discord 上部ツールバーにアーカイブボタンを表示",
        shortcutToggle: "ショートカットキー (Alt + A) でアーカイブを開く",
        toastToggle: "保存・削除時に通知トーストを表示",
        defaultFolderLabel: "クイック保存の既定フォルダ:",
        exportBtn: "⬇️ バックアップをエクスポート (JSON)",
        exportShort: "⬇️ エクスポート",
        exportTitle: "JSON バックアップをエクスポート",
        importBtn: "⬆️ バックアップをインポート",
        clearAllBtn: "🗑️ すべて削除",
        clearConfirmBtn: "⚠️ 削除を確定",
        clearedToast: "アーカイブ内のメッセージをすべて削除しました。",
        removedToast: "アーカイブから削除しました。",
        savedToast: "📥 アーカイブに保存しました ({folder})",
        jumpFailToast: "メッセージへ移動できませんでした — チャンネルが利用できない可能性があります。",
        copiedToast: "📋 メッセージをコピーしました。",
        copyFailToast: "クリップボードへのコピーに失敗しました。",
        exportedToast: "アーカイブのバックアップをエクスポートしました。",
        exportFailToast: "ファイルのエクスポートに失敗しました。",
        importedToast: "{count} 件の新しいメッセージをインポートしました。",
        importFailToast: "インポートに失敗しました — 有効なアーカイブ JSON ファイルか確認してください。",
        hoverSave: "アーカイブに保存",
        hoverRemove: "アーカイブから削除",
        hoverRemoveTitle: "保存済み — クリックして削除",
        toolbarLabel: "メッセージアーカイブ",
        toolbarTitle: "メッセージアーカイブ (Alt + A)",
        modalTitle: "📦 メッセージアーカイブ",
        closeLabel: "閉じる",
        searchPlaceholder: "メッセージ、フレンド、サーバー、メモを検索...",
        modalSummary: "合計: {total} • DM: {dm} • サーバー: {srv}",
        tabAll: "すべて ({count})",
        tabDm: "💬 DM・フレンド ({count})",
        tabServer: "🏠 サーバー ({count})",
        tabPinned: "⭐ ピン留め ({count})",
        allFolders: "すべてのフォルダ",
        emptyTitle: "アーカイブは空です",
        emptyNoMatch: "検索またはフィルターに一致するメッセージはありません",
        emptyHint: "メッセージにカーソルを合わせて 🔖 をクリック、または右クリック →「アーカイブに保存」。",
        noTextMsg: "(テキストなし — 添付ファイルまたは埋め込み)",
        folderTitle: "フォルダ",
        notePlaceholder: "このメッセージのメモを入力...",
        save: "保存",
        cancel: "キャンセル",
        jumpBtn: "↗️ メッセージへ移動",
        copyBtn: "📋 コピー",
        noteBtn: "📝 メモ",
        pinBtn: "☆ ピン留め",
        pinnedBtn: "⭐ ピン留め済み",
        deleteBtn: "🗑️ 削除",
        ctxSave: "📦 アーカイブに保存",
        ctxRemove: "🗑️ アーカイブから削除",
        dmScopeName: "ダイレクトメッセージ",
        dmGroupFallback: "グループDM",
        dmChatFallback: "ダイレクトメッセージ",
        dmWith: "{name}",
        serverFallback: "サーバー",
        unknownUser: "ユーザー",
        attachmentFallback: "添付ファイル",
        folderGeneral: "一般",
        folderImportant: "重要",
        folderFriends: "フレンド",
        folderWork: "仕事",
        folderCode: "コード"
    },
    ko: {
        pluginDescription: "서버나 친구 DM의 중요한 메시지를 클릭 한 번으로 저장하고 언제든지 바로 이동하세요 📦",
        settingsTitle: "📦 메시지 보관함",
        settingsSavedSummary: "저장됨: {total}개 (DM: {dm} • 서버: {srv})",
        openArchiveNow: "📦 지금 보관함 열기",
        howToSaveTip: "저장 방법: 메시지에 마우스를 올려 🔖 아이콘을 클릭하거나 우클릭 → \"보관함에 저장\".",
        languageLabel: "플러그인 언어:",
        languageAutoOption: "자동 — Discord 언어 ({lang})",
        showHoverToggle: "메시지 호버 시 원클릭 보관 버튼 표시",
        showToolbarToggle: "Discord 상단 툴바에 보관함 버튼 표시",
        shortcutToggle: "단축키 (Alt + A)로 보관함 빠르게 열기",
        toastToggle: "메시지 저장 또는 제거 시 알림 표시",
        defaultFolderLabel: "빠른 저장 기본 폴더:",
        exportBtn: "⬇️ 백업 내보내기 (JSON)",
        exportShort: "⬇️ 내보내기",
        exportTitle: "JSON 백업 내보내기",
        importBtn: "⬆️ 백업 가져오기",
        clearAllBtn: "🗑️ 보관함 비우기",
        clearConfirmBtn: "⚠️ 전체 삭제 확인",
        clearedToast: "보관함의 모든 메시지가 삭제되었습니다.",
        removedToast: "보관함에서 메시지를 제거했습니다.",
        savedToast: "📥 보관함에 저장했습니다 ({folder})",
        jumpFailToast: "메시지로 이동할 수 없습니다 — 채널을 사용할 수 없을 수 있습니다.",
        copiedToast: "📋 메시지 텍스트가 복사되었습니다.",
        copyFailToast: "클립보드에 자동으로 복사하지 못했습니다.",
        exportedToast: "보관함 백업을 내보냈습니다.",
        exportFailToast: "파일 내보내기에 실패했습니다.",
        importedToast: "새 메시지 {count}개를 보관함으로 가져왔습니다.",
        importFailToast: "가져오기 실패 — 올바른 보관함 JSON 파일인지 확인하세요.",
        hoverSave: "보관함에 저장",
        hoverRemove: "보관함에서 제거",
        hoverRemoveTitle: "보관함에 저장됨 — 클릭하여 제거",
        toolbarLabel: "메시지 보관함",
        toolbarTitle: "메시지 보관함 (Alt + A)",
        modalTitle: "📦 중요 메시지 보관함",
        closeLabel: "닫기",
        searchPlaceholder: "메시지, 친구, 서버 또는 메모 검색...",
        modalSummary: "전체: {total} • DM: {dm} • 서버: {srv}",
        tabAll: "전체 ({count})",
        tabDm: "💬 DM 및 친구 ({count})",
        tabServer: "🏠 서버 ({count})",
        tabPinned: "⭐ 고정됨 ({count})",
        allFolders: "모든 폴더",
        emptyTitle: "보관함이 비어 있습니다",
        emptyNoMatch: "검색 또는 필터와 일치하는 메시지가 없습니다",
        emptyHint: "메시지(DM 또는 서버)에 마우스를 올려 🔖 클릭 또는 우클릭 → \"보관함에 저장\".",
        noTextMsg: "(텍스트 없음 — 첨부 파일 또는 임베드)",
        folderTitle: "메시지 폴더",
        notePlaceholder: "이 메시지에 대한 메모를 입력하세요...",
        save: "저장",
        cancel: "취소",
        jumpBtn: "↗️ 메시지로 이동",
        copyBtn: "📋 복사",
        noteBtn: "📝 메모",
        pinBtn: "☆ 고정",
        pinnedBtn: "⭐ 고정됨",
        deleteBtn: "🗑️ 삭제",
        ctxSave: "📦 보관함에 저장",
        ctxRemove: "🗑️ 보관함에서 제거",
        dmScopeName: "다이렉트 메시지",
        dmGroupFallback: "그룹 DM",
        dmChatFallback: "다이렉트 메시지",
        dmWith: "{name}",
        serverFallback: "서버",
        unknownUser: "사용자",
        attachmentFallback: "첨부 파일",
        folderGeneral: "일반",
        folderImportant: "중요",
        folderFriends: "친구",
        folderWork: "업무",
        folderCode: "코드"
    },
    es: {
        pluginDescription: "Archivo rápido para guardar mensajes importantes de servidores o mensajes directos con un clic y volver a ellos al instante 📦",
        settingsTitle: "📦 Archivo de Mensajes",
        settingsSavedSummary: "Guardados: {total} mensajes (MD: {dm} • Servidores: {srv})",
        openArchiveNow: "📦 Abrir Archivo Ahora",
        howToSaveTip: "Cómo guardar: Pasa el cursor sobre cualquier mensaje y pulsa 🔖, o clic derecho → «Guardar en el archivo».",
        languageLabel: "Idioma del plugin:",
        languageAutoOption: "Automático — Idioma de Discord ({lang})",
        showHoverToggle: "Mostrar botón de archivo rápido al pasar el cursor por un mensaje",
        showToolbarToggle: "Mostrar botón del archivo en la barra superior de Discord",
        shortcutToggle: "Atajo de teclado (Alt + A) para abrir el archivo rápido",
        toastToggle: "Mostrar aviso al guardar o quitar un mensaje",
        defaultFolderLabel: "Carpeta predeterminada para guardado rápido:",
        exportBtn: "⬇️ Exportar copia (JSON)",
        exportShort: "⬇️ Exportar",
        exportTitle: "Exportar copia JSON",
        importBtn: "⬆️ Importar copia",
        clearAllBtn: "🗑️ Vaciar todo el archivo",
        clearConfirmBtn: "⚠️ Confirmar vaciado",
        clearedToast: "Se han eliminado todos los mensajes del archivo.",
        removedToast: "Mensaje eliminado del archivo.",
        savedToast: "📥 Mensaje guardado en el archivo ({folder})",
        jumpFailToast: "No se pudo ir al mensaje — puede que el canal no esté disponible.",
        copiedToast: "📋 Texto del mensaje copiado.",
        copyFailToast: "No se pudo copiar al portapapeles.",
        exportedToast: "Copia de seguridad exportada.",
        exportFailToast: "No se pudo exportar el archivo.",
        importedToast: "Se importaron {count} mensaje(s) nuevos.",
        importFailToast: "Error al importar — verifica que sea un JSON válido del archivo.",
        hoverSave: "Guardar en archivo",
        hoverRemove: "Quitar del archivo",
        hoverRemoveTitle: "Guardado en el archivo — clic para quitar",
        toolbarLabel: "Archivo de Mensajes",
        toolbarTitle: "Archivo de Mensajes (Alt + A)",
        modalTitle: "📦 Archivo de Mensajes",
        closeLabel: "Cerrar",
        searchPlaceholder: "Buscar mensajes, amigos, servidores o notas...",
        modalSummary: "Total: {total} • MD: {dm} • Servidores: {srv}",
        tabAll: "Todos ({count})",
        tabDm: "💬 MD y Amigos ({count})",
        tabServer: "🏠 Servidores ({count})",
        tabPinned: "⭐ Fijados ({count})",
        allFolders: "Todas las carpetas",
        emptyTitle: "El archivo está vacío",
        emptyNoMatch: "Ningún mensaje coincide con tu búsqueda o filtro",
        emptyHint: "Pasa el cursor sobre cualquier mensaje y pulsa 🔖 o clic derecho → «Guardar en el archivo».",
        noTextMsg: "(Sin texto — archivo adjunto o embed)",
        folderTitle: "Carpeta del mensaje",
        notePlaceholder: "Escribe una nota para este mensaje...",
        save: "Guardar",
        cancel: "Cancelar",
        jumpBtn: "↗️ Ir al mensaje",
        copyBtn: "📋 Copiar",
        noteBtn: "📝 Nota",
        pinBtn: "☆ Fijar",
        pinnedBtn: "⭐ Fijado",
        deleteBtn: "🗑️ Eliminar",
        ctxSave: "📦 Guardar en el archivo",
        ctxRemove: "🗑️ Quitar del archivo",
        dmScopeName: "Mensajes Directos",
        dmGroupFallback: "Grupo MD",
        dmChatFallback: "Mensaje Directo",
        dmWith: "Con {name}",
        serverFallback: "Servidor",
        unknownUser: "Usuario",
        attachmentFallback: "Adjunto",
        folderGeneral: "General",
        folderImportant: "Importante",
        folderFriends: "Amigos",
        folderWork: "Trabajo",
        folderCode: "Código"
    },
    fr: {
        pluginDescription: "Archive rapide pour sauvegarder vos messages importants de serveurs ou MP en un clic et y revenir instantanément 📦",
        settingsTitle: "📦 Archive des Messages",
        settingsSavedSummary: "Enregistrés : {total} messages (MP : {dm} • Serveurs : {srv})",
        openArchiveNow: "📦 Ouvrir l'archive",
        howToSaveTip: "Astuce : Survolez un message et cliquez sur 🔖, ou clic droit → « Enregistrer dans l'archive ».",
        languageLabel: "Langue du plugin :",
        languageAutoOption: "Auto — Langue Discord ({lang})",
        showHoverToggle: "Afficher le bouton d'archivage rapide au survol des messages",
        showToolbarToggle: "Afficher le bouton d'archive dans la barre supérieure",
        shortcutToggle: "Raccourci clavier (Alt + A) pour ouvrir l'archive",
        toastToggle: "Afficher une notification lors de l'ajout ou du retrait",
        defaultFolderLabel: "Dossier par défaut :",
        exportBtn: "⬇️ Exporter (JSON)",
        exportShort: "⬇️ Exporter",
        exportTitle: "Exporter une sauvegarde JSON",
        importBtn: "⬆️ Importer",
        clearAllBtn: "🗑️ Tout effacer",
        clearConfirmBtn: "⚠️ Confirmer la suppression",
        clearedToast: "Toutes les archives ont été effacées.",
        removedToast: "Message retiré de l'archive.",
        savedToast: "📥 Enregistré dans l'archive ({folder})",
        jumpFailToast: "Impossible d'accéder au message — salon indisponible.",
        copiedToast: "📋 Texte copié.",
        copyFailToast: "Échec de la copie dans le presse-papiers.",
        exportedToast: "Sauvegarde exportée.",
        exportFailToast: "Échec de l'exportation.",
        importedToast: "{count} nouveau(x) message(s) importé(s).",
        importFailToast: "Échec de l'import — vérifiez le fichier JSON.",
        hoverSave: "Enregistrer dans l'archive",
        hoverRemove: "Retirer de l'archive",
        hoverRemoveTitle: "Archivé — cliquer pour retirer",
        toolbarLabel: "Archive des Messages",
        toolbarTitle: "Archive des Messages (Alt + A)",
        modalTitle: "📦 Archive des Messages",
        closeLabel: "Fermer",
        searchPlaceholder: "Rechercher messages, amis, serveurs ou notes...",
        modalSummary: "Total : {total} • MP : {dm} • Serveurs : {srv}",
        tabAll: "Tous ({count})",
        tabDm: "💬 MP et Amis ({count})",
        tabServer: "🏠 Serveurs ({count})",
        tabPinned: "⭐ Épinglés ({count})",
        allFolders: "Tous les dossiers",
        emptyTitle: "L'archive est vide",
        emptyNoMatch: "Aucun message ne correspond à votre recherche",
        emptyHint: "Survolez un message et cliquez sur 🔖 ou clic droit → « Enregistrer dans l'archive ».",
        noTextMsg: "(Sans texte — pièce jointe ou intégration)",
        folderTitle: "Dossier",
        notePlaceholder: "Ajouter une note...",
        save: "Enregistrer",
        cancel: "Annuler",
        jumpBtn: "↗️ Aller au message",
        copyBtn: "📋 Copier",
        noteBtn: "📝 Note",
        pinBtn: "☆ Épingler",
        pinnedBtn: "⭐ Épinglé",
        deleteBtn: "🗑️ Supprimer",
        ctxSave: "📦 Enregistrer dans l'archive",
        ctxRemove: "🗑️ Retirer de l'archive",
        dmScopeName: "Messages Privés",
        dmGroupFallback: "Groupe MP",
        dmChatFallback: "Message Privé",
        dmWith: "Avec {name}",
        serverFallback: "Serveur",
        unknownUser: "Utilisateur",
        attachmentFallback: "Pièce jointe",
        folderGeneral: "Général",
        folderImportant: "Important",
        folderFriends: "Amis",
        folderWork: "Travail",
        folderCode: "Code"
    },
    de: {
        pluginDescription: "Schnelles Archiv zum Speichern wichtiger Server- und DM-Nachrichten per Klick sowie sofortigem Zurückspringen 📦",
        settingsTitle: "📦 Nachrichtenarchiv",
        settingsSavedSummary: "Gespeichert: {total} Nachrichten (DMs: {dm} • Server: {srv})",
        openArchiveNow: "📦 Archiv jetzt öffnen",
        howToSaveTip: "So geht's: Maus über eine Nachricht bewegen und 🔖 klicken, oder Rechtsklick → „Im Archiv speichern“.",
        languageLabel: "Plugin-Sprache:",
        languageAutoOption: "Automatisch — Discord-Sprache ({lang})",
        showHoverToggle: "1-Klick-Archivbutton beim Überfahren von Nachrichten anzeigen",
        showToolbarToggle: "Archivbutton in der oberen Discord-Leiste anzeigen",
        shortcutToggle: "Tastenkürzel (Alt + A) zum schnellen Öffnen",
        toastToggle: "Hinweis beim Speichern oder Entfernen anzeigen",
        defaultFolderLabel: "Standardordner für Schnellspeicherung:",
        exportBtn: "⬇️ Backup exportieren (JSON)",
        exportShort: "⬇️ Export",
        exportTitle: "JSON-Backup exportieren",
        importBtn: "⬆️ Backup importieren",
        clearAllBtn: "🗑️ Archiv komplett leeren",
        clearConfirmBtn: "⚠️ Leeren bestätigen",
        clearedToast: "Alle archivierten Nachrichten wurden gelöscht.",
        removedToast: "Nachricht aus dem Archiv entfernt.",
        savedToast: "📥 Im Archiv gespeichert ({folder})",
        jumpFailToast: "Nachricht nicht erreichbar — Kanal evtl. nicht verfügbar.",
        copiedToast: "📋 Nachrichtentext kopiert.",
        copyFailToast: "Kopieren in die Zwischenablage fehlgeschlagen.",
        exportedToast: "Archiv-Backup exportiert.",
        exportFailToast: "Export fehlgeschlagen.",
        importedToast: "{count} neue Nachricht(en) importiert.",
        importFailToast: "Import fehlgeschlagen — bitte gültige Archiv-JSON wählen.",
        hoverSave: "Im Archiv speichern",
        hoverRemove: "Aus Archiv entfernen",
        hoverRemoveTitle: "Archiviert — zum Entfernen klicken",
        toolbarLabel: "Nachrichtenarchiv",
        toolbarTitle: "Nachrichtenarchiv (Alt + A)",
        modalTitle: "📦 Nachrichtenarchiv",
        closeLabel: "Schließen",
        searchPlaceholder: "Nachrichten, Freunde, Server oder Notizen suchen...",
        modalSummary: "Gesamt: {total} • DMs: {dm} • Server: {srv}",
        tabAll: "Alle ({count})",
        tabDm: "💬 DMs & Freunde ({count})",
        tabServer: "🏠 Server ({count})",
        tabPinned: "⭐ Angepinnt ({count})",
        allFolders: "Alle Ordner",
        emptyTitle: "Das Archiv ist leer",
        emptyNoMatch: "Keine passenden Nachrichten gefunden",
        emptyHint: "Fahre über eine Nachricht und klicke auf 🔖 oder Rechtsklick → „Im Archiv speichern“.",
        noTextMsg: "(Kein Text — Anhang oder Embed)",
        folderTitle: "Nachrichtenordner",
        notePlaceholder: "Notiz zu dieser Nachricht...",
        save: "Speichern",
        cancel: "Abbrechen",
        jumpBtn: "↗️ Zur Nachricht",
        copyBtn: "📋 Kopieren",
        noteBtn: "📝 Notiz",
        pinBtn: "☆ Anpinnen",
        pinnedBtn: "⭐ Angepinnt",
        deleteBtn: "🗑️ Löschen",
        ctxSave: "📦 Im Archiv speichern",
        ctxRemove: "🗑️ Aus Archiv entfernen",
        dmScopeName: "Direktnachrichten",
        dmGroupFallback: "Gruppen-DM",
        dmChatFallback: "Direktnachricht",
        dmWith: "Mit {name}",
        serverFallback: "Server",
        unknownUser: "Benutzer",
        attachmentFallback: "Anhang",
        folderGeneral: "Allgemein",
        folderImportant: "Wichtig",
        folderFriends: "Freunde",
        folderWork: "Arbeit",
        folderCode: "Code"
    },
    pt: {
        pluginDescription: "Arquivo rápido para salvar mensagens importantes de servidores ou DMs com um clique e voltar a elas na hora 📦",
        settingsTitle: "📦 Arquivo de Mensagens",
        settingsSavedSummary: "Salvas: {total} mensagens (DM: {dm} • Servidores: {srv})",
        openArchiveNow: "📦 Abrir Arquivo Agora",
        howToSaveTip: "Como salvar: Passe o mouse sobre qualquer mensagem e clique em 🔖, ou botão direito → «Salvar no arquivo».",
        languageLabel: "Idioma do plugin:",
        languageAutoOption: "Automático — Idioma do Discord ({lang})",
        showHoverToggle: "Mostrar botão de arquivar com 1 clique ao passar o mouse",
        showToolbarToggle: "Mostrar botão do arquivo na barra superior do Discord",
        shortcutToggle: "Atalho (Alt + A) para abrir o arquivo rapidamente",
        toastToggle: "Mostrar notificação ao salvar ou remover mensagem",
        defaultFolderLabel: "Pasta padrão para salvamento rápido:",
        exportBtn: "⬇️ Exportar Backup (JSON)",
        exportShort: "⬇️ Exportar",
        exportTitle: "Exportar backup JSON",
        importBtn: "⬆️ Importar Backup",
        clearAllBtn: "🗑️ Limpar Todo o Arquivo",
        clearConfirmBtn: "⚠️ Confirmar Limpeza",
        clearedToast: "Todas as mensagens arquivadas foram limpas.",
        removedToast: "Mensagem removida do arquivo.",
        savedToast: "📥 Mensagem salva no arquivo ({folder})",
        jumpFailToast: "Não foi possível ir até a mensagem — canal indisponível.",
        copiedToast: "📋 Texto copiado.",
        copyFailToast: "Falha ao copiar para a área de transferência.",
        exportedToast: "Backup exportado com sucesso.",
        exportFailToast: "Falha ao exportar arquivo.",
        importedToast: "{count} nova(s) mensagem(ns) importada(s).",
        importFailToast: "Falha ao importar — selecione um arquivo JSON válido.",
        hoverSave: "Salvar no arquivo",
        hoverRemove: "Remover do arquivo",
        hoverRemoveTitle: "Salva no arquivo — clique para remover",
        toolbarLabel: "Arquivo de Mensagens",
        toolbarTitle: "Arquivo de Mensagens (Alt + A)",
        modalTitle: "📦 Arquivo de Mensagens",
        closeLabel: "Fechar",
        searchPlaceholder: "Buscar mensagens, amigos, servidores ou notas...",
        modalSummary: "Total: {total} • DM: {dm} • Servidores: {srv}",
        tabAll: "Todas ({count})",
        tabDm: "💬 DM e Amigos ({count})",
        tabServer: "🏠 Servidores ({count})",
        tabPinned: "⭐ Fixadas ({count})",
        allFolders: "Todas as pastas",
        emptyTitle: "O arquivo está vazio",
        emptyNoMatch: "Nenhuma mensagem encontrada para este filtro",
        emptyHint: "Passe o mouse sobre uma mensagem e clique em 🔖 ou botão direito → «Salvar no arquivo».",
        noTextMsg: "(Sem texto — anexo ou embed)",
        folderTitle: "Pasta da mensagem",
        notePlaceholder: "Escreva uma nota para esta mensagem...",
        save: "Salvar",
        cancel: "Cancelar",
        jumpBtn: "↗️ Ir para mensagem",
        copyBtn: "📋 Copiar",
        noteBtn: "📝 Nota",
        pinBtn: "☆ Fixar",
        pinnedBtn: "⭐ Fixada",
        deleteBtn: "🗑️ Excluir",
        ctxSave: "📦 Salvar no arquivo",
        ctxRemove: "🗑️ Remover do arquivo",
        dmScopeName: "Mensagens Diretas",
        dmGroupFallback: "Grupo DM",
        dmChatFallback: "Mensagem Direta",
        dmWith: "Com {name}",
        serverFallback: "Servidor",
        unknownUser: "Usuário",
        attachmentFallback: "Anexo",
        folderGeneral: "Geral",
        folderImportant: "Importante",
        folderFriends: "Amigos",
        folderWork: "Trabalho",
        folderCode: "Código"
    },
    ru: {
        pluginDescription: "Быстрый архив для сохранения важных сообщений с серверов и из ЛС в один клик с мгновенным переходом назад 📦",
        settingsTitle: "📦 Архив сообщений",
        settingsSavedSummary: "Сохранено: {total} сообщ. (ЛС: {dm} • Серверы: {srv})",
        openArchiveNow: "📦 Открыть архив",
        howToSaveTip: "Как сохранить: наведите на сообщение и нажмите 🔖 или ПКМ → «Сохранить в архив».",
        languageLabel: "Язык плагина:",
        languageAutoOption: "Авто — Язык Discord ({lang})",
        showHoverToggle: "Показывать кнопку сохранения при наведении на сообщение",
        showToolbarToggle: "Показывать кнопку архива на верхней панели Discord",
        shortcutToggle: "Горячая клавиша (Alt + A) для быстрого открытия",
        toastToggle: "Показывать уведомление при сохранении или удалении",
        defaultFolderLabel: "Папка по умолчанию:",
        exportBtn: "⬇️ Экспорт (JSON)",
        exportShort: "⬇️ Экспорт",
        exportTitle: "Экспорт резервной копии JSON",
        importBtn: "⬆️ Импорт",
        clearAllBtn: "🗑️ Очистить архив",
        clearConfirmBtn: "⚠️ Подтвердить очистку",
        clearedToast: "Архив полностью очищен.",
        removedToast: "Сообщение удалено из архива.",
        savedToast: "📥 Сохранено в архив ({folder})",
        jumpFailToast: "Не удалось перейти к сообщению — канал недоступен.",
        copiedToast: "📋 Текст сообщения скопирован.",
        copyFailToast: "Не удалось скопировать в буфер обмена.",
        exportedToast: "Резервная копия экспортирована.",
        exportFailToast: "Ошибка экспорта файла.",
        importedToast: "Импортировано {count} новых сообщ.",
        importFailToast: "Ошибка импорта — проверьте файл JSON.",
        hoverSave: "Сохранить в архив",
        hoverRemove: "Убрать из архива",
        hoverRemoveTitle: "В архиве — нажмите, чтобы убрать",
        toolbarLabel: "Архив сообщений",
        toolbarTitle: "Архив сообщений (Alt + A)",
        modalTitle: "📦 Архив важных сообщений",
        closeLabel: "Закрыть",
        searchPlaceholder: "Поиск по сообщениям, друзьям, серверам и заметкам...",
        modalSummary: "Всего: {total} • ЛС: {dm} • Серверы: {srv}",
        tabAll: "Все ({count})",
        tabDm: "💬 ЛС и друзья ({count})",
        tabServer: "🏠 Серверы ({count})",
        tabPinned: "⭐ Закреплённые ({count})",
        allFolders: "Все папки",
        emptyTitle: "Архив пуст",
        emptyNoMatch: "Нет сообщений по вашему запросу",
        emptyHint: "Наведите на сообщение и нажмите 🔖 или ПКМ → «Сохранить в архив».",
        noTextMsg: "(Без текста — вложение или embed)",
        folderTitle: "Папка сообщения",
        notePlaceholder: "Введите заметку...",
        save: "Сохранить",
        cancel: "Отмена",
        jumpBtn: "↗️ К сообщению",
        copyBtn: "📋 Копировать",
        noteBtn: "📝 Заметка",
        pinBtn: "☆ Закрепить",
        pinnedBtn: "⭐ Закреплено",
        deleteBtn: "🗑️ Удалить",
        ctxSave: "📦 Сохранить в архив",
        ctxRemove: "🗑️ Убрать из архива",
        dmScopeName: "Личные сообщения",
        dmGroupFallback: "Групповой чат",
        dmChatFallback: "Личные сообщения",
        dmWith: "С {name}",
        serverFallback: "Сервер",
        unknownUser: "Пользователь",
        attachmentFallback: "Вложение",
        folderGeneral: "Общее",
        folderImportant: "Важное",
        folderFriends: "Друзья",
        folderWork: "Работа",
        folderCode: "Код"
    },
    tr: {
        pluginDescription: "Sunucu ve DM mesajlarını tek tıkla arşivleyip istediğiniz an geri dönmenizi sağlayan hızlı mesaj arşivi 📦",
        settingsTitle: "📦 Mesaj Arşivi",
        settingsSavedSummary: "Kayıtlı: {total} mesaj (DM: {dm} • Sunucular: {srv})",
        openArchiveNow: "📦 Arşivi Şimdi Aç",
        howToSaveTip: "Nasıl kaydedilir: Mesajın üzerine gelip 🔖 simgesine tıklayın veya sağ tık → «Arşive Kaydet».",
        languageLabel: "Eklenti Dili:",
        languageAutoOption: "Otomatik — Discord Dili ({lang})",
        showHoverToggle: "Mesajın üzerine gelince tek tıkla arşiv butonunu göster",
        showToolbarToggle: "Discord üst araç çubuğunda arşiv butonunu göster",
        shortcutToggle: "Arşivi hızlı açmak için klavye kısayolu (Alt + A)",
        toastToggle: "Mesaj kaydedilince veya silinince bildirim göster",
        defaultFolderLabel: "Hızlı kayıt için varsayılan klasör:",
        exportBtn: "⬇️ Yedeği Dışa Aktar (JSON)",
        exportShort: "⬇️ Dışa Aktar",
        exportTitle: "JSON yedeğini dışa aktar",
        importBtn: "⬆️ Yedek İçe Aktar",
        clearAllBtn: "🗑️ Tüm Arşivi Temizle",
        clearConfirmBtn: "⚠️ Temizlemeyi Onayla",
        clearedToast: "Arşivdeki tüm mesajlar silindi.",
        removedToast: "Mesaj arşivden kaldırıldı.",
        savedToast: "📥 Mesaj arşive kaydedildi ({folder})",
        jumpFailToast: "Mesaja gidilemedi — kanal kullanılamıyor olabilir.",
        copiedToast: "📋 Mesaj metni kopyalandı.",
        copyFailToast: "Panoya otomatik kopyalanamadı.",
        exportedToast: "Arşiv yedeği dışa aktarıldı.",
        exportFailToast: "Dosya dışa aktarılamadı.",
        importedToast: "Arşive {count} yeni mesaj aktarıldı.",
        importFailToast: "İçe aktarma başarısız — geçerli bir arşiv JSON dosyası seçin.",
        hoverSave: "Arşive Kaydet",
        hoverRemove: "Arşivden Kaldır",
        hoverRemoveTitle: "Arşivde kayıtlı — kaldırmak için tıklayın",
        toolbarLabel: "Mesaj Arşivi",
        toolbarTitle: "Mesaj Arşivi (Alt + A)",
        modalTitle: "📦 Mesaj Arşivi",
        closeLabel: "Kapat",
        searchPlaceholder: "Mesaj, arkadaş, sunucu veya not ara...",
        modalSummary: "Toplam: {total} • DM: {dm} • Sunucu: {srv}",
        tabAll: "Tümü ({count})",
        tabDm: "💬 DM ve Arkadaşlar ({count})",
        tabServer: "🏠 Sunucular ({count})",
        tabPinned: "⭐ Sabitlenenler ({count})",
        allFolders: "Tüm Klasörler",
        emptyTitle: "Arşiv şu an boş",
        emptyNoMatch: "Arama veya filtreyle eşleşen mesaj yok",
        emptyHint: "Herhangi bir mesajın üzerine gelip 🔖 simgesine tıklayın veya sağ tık → «Arşive Kaydet».",
        noTextMsg: "(Metin yok — ek veya gömülü içerik)",
        folderTitle: "Mesaj klasörü",
        notePlaceholder: "Bu mesaj için not yazın...",
        save: "Kaydet",
        cancel: "İptal",
        jumpBtn: "↗️ Mesaja Git",
        copyBtn: "📋 Kopyala",
        noteBtn: "📝 Not",
        pinBtn: "☆ Sabitle",
        pinnedBtn: "⭐ Sabitli",
        deleteBtn: "🗑️ Sil",
        ctxSave: "📦 Arşive Kaydet",
        ctxRemove: "🗑️ Arşivden Kaldır",
        dmScopeName: "Direkt Mesajlar",
        dmGroupFallback: "Grup DM",
        dmChatFallback: "Direkt Mesaj",
        dmWith: "{name} ile",
        serverFallback: "Sunucu",
        unknownUser: "Kullanıcı",
        attachmentFallback: "Ek dosya",
        folderGeneral: "Genel",
        folderImportant: "Önemli",
        folderFriends: "Arkadaşlar",
        folderWork: "İş",
        folderCode: "Kod"
    },
    it: {
        pluginDescription: "Archivio rapido per salvare messaggi importanti da server o DM con un clic e tornarci subito 📦",
        settingsTitle: "📦 Archivio Messaggi",
        settingsSavedSummary: "Salvati: {total} messaggi (DM: {dm} • Server: {srv})",
        openArchiveNow: "📦 Apri Archivio",
        howToSaveTip: "Come salvare: passa il mouse su un messaggio e clicca 🔖, oppure tasto destro → «Salva nell'archivio».",
        languageLabel: "Lingua del plugin:",
        languageAutoOption: "Automatico — Lingua Discord ({lang})",
        showHoverToggle: "Mostra pulsante rapido al passaggio del mouse",
        showToolbarToggle: "Mostra pulsante archivio nella barra superiore",
        shortcutToggle: "Scorciatoia (Alt + A) per aprire l'archivio",
        toastToggle: "Mostra avviso quando salvi o rimuovi un messaggio",
        defaultFolderLabel: "Cartella predefinita:",
        exportBtn: "⬇️ Esporta Backup (JSON)",
        exportShort: "⬇️ Esporta",
        exportTitle: "Esporta backup JSON",
        importBtn: "⬆️ Importa Backup",
        clearAllBtn: "🗑️ Svuota Archivio",
        clearConfirmBtn: "⚠️ Conferma Cancellazione",
        clearedToast: "Archivio svuotato.",
        removedToast: "Messaggio rimosso dall'archivio.",
        savedToast: "📥 Salvato nell'archivio ({folder})",
        jumpFailToast: "Impossibile raggiungere il messaggio — canale non disponibile.",
        copiedToast: "📋 Testo copiato.",
        copyFailToast: "Copia negli appunti non riuscita.",
        exportedToast: "Backup esportato.",
        exportFailToast: "Esportazione non riuscita.",
        importedToast: "Importati {count} nuovi messaggi.",
        importFailToast: "Importazione fallita — seleziona un JSON valido.",
        hoverSave: "Salva nell'archivio",
        hoverRemove: "Rimuovi dall'archivio",
        hoverRemoveTitle: "Salvato — clicca per rimuovere",
        toolbarLabel: "Archivio Messaggi",
        toolbarTitle: "Archivio Messaggi (Alt + A)",
        modalTitle: "📦 Archivio Messaggi",
        closeLabel: "Chiudi",
        searchPlaceholder: "Cerca messaggi, amici, server o note...",
        modalSummary: "Totale: {total} • DM: {dm} • Server: {srv}",
        tabAll: "Tutti ({count})",
        tabDm: "💬 DM e Amici ({count})",
        tabServer: "🏠 Server ({count})",
        tabPinned: "⭐ Fissati ({count})",
        allFolders: "Tutte le cartelle",
        emptyTitle: "L'archivio è vuoto",
        emptyNoMatch: "Nessun messaggio corrisponde al filtro",
        emptyHint: "Passa il mouse su un messaggio e clicca 🔖 oppure tasto destro → «Salva nell'archivio».",
        noTextMsg: "(Nessun testo — allegato o embed)",
        folderTitle: "Cartella",
        notePlaceholder: "Scrivi una nota...",
        save: "Salva",
        cancel: "Annulla",
        jumpBtn: "↗️ Vai al messaggio",
        copyBtn: "📋 Copia",
        noteBtn: "📝 Nota",
        pinBtn: "☆ Fissa",
        pinnedBtn: "⭐ Fissato",
        deleteBtn: "🗑️ Elimina",
        ctxSave: "📦 Salva nell'archivio",
        ctxRemove: "🗑️ Rimuovi dall'archivio",
        dmScopeName: "Messaggi Diretti",
        dmGroupFallback: "Gruppo DM",
        dmChatFallback: "Messaggio Diretto",
        dmWith: "Con {name}",
        serverFallback: "Server",
        unknownUser: "Utente",
        attachmentFallback: "Allegato",
        folderGeneral: "Generale",
        folderImportant: "Importante",
        folderFriends: "Amici",
        folderWork: "Lavoro",
        folderCode: "Codice"
    },
    pl: {
        pluginDescription: "Szybkie archiwum do zapisywania ważnych wiadomości z serwerów i DM jednym kliknięciem 📦",
        settingsTitle: "📦 Archiwum Wiadomości",
        settingsSavedSummary: "Zapisano: {total} wiad. (DM: {dm} • Serwery: {srv})",
        openArchiveNow: "📦 Otwórz archiwum",
        howToSaveTip: "Jak zapisać: najedź na wiadomość i kliknij 🔖 lub kliknij PPM → «Zapisz w archiwum».",
        languageLabel: "Język wtyczki:",
        languageAutoOption: "Auto — Język Discorda ({lang})",
        showHoverToggle: "Pokaż przycisk zapisu po najechaniu na wiadomość",
        showToolbarToggle: "Pokaż przycisk archiwum na górnym pasku",
        shortcutToggle: "Skrót klawiszowy (Alt + A) do otwierania archiwum",
        toastToggle: "Pokaż powiadomienie po zapisaniu lub usunięciu",
        defaultFolderLabel: "Domyślny folder:",
        exportBtn: "⬇️ Eksportuj kopię (JSON)",
        exportShort: "⬇️ Eksportuj",
        exportTitle: "Eksportuj kopię JSON",
        importBtn: "⬆️ Importuj kopię",
        clearAllBtn: "🗑️ Wyczyść archiwum",
        clearConfirmBtn: "⚠️ Potwierdź wyczyszczenie",
        clearedToast: "Wyczyszczono całe archiwum.",
        removedToast: "Usunięto wiadomość z archiwum.",
        savedToast: "📥 Zapisano w archiwum ({folder})",
        jumpFailToast: "Nie można przejść do wiadomości.",
        copiedToast: "📋 Skopiowano tekst wiadomości.",
        copyFailToast: "Nie udało się skopiować do schowka.",
        exportedToast: "Wyeksportowano kopię archiwum.",
        exportFailToast: "Błąd eksportu pliku.",
        importedToast: "Zaimportowano {count} nowych wiadomości.",
        importFailToast: "Błąd importu — wybierz poprawny plik JSON.",
        hoverSave: "Zapisz w archiwum",
        hoverRemove: "Usuń z archiwum",
        hoverRemoveTitle: "W archiwum — kliknij, aby usunąć",
        toolbarLabel: "Archiwum Wiadomości",
        toolbarTitle: "Archiwum Wiadomości (Alt + A)",
        modalTitle: "📦 Archiwum Wiadomości",
        closeLabel: "Zamknij",
        searchPlaceholder: "Szukaj wiadomości, znajomych, serwerów lub notatek...",
        modalSummary: "Łącznie: {total} • DM: {dm} • Serwery: {srv}",
        tabAll: "Wszystkie ({count})",
        tabDm: "💬 DM i Znajomi ({count})",
        tabServer: "🏠 Serwery ({count})",
        tabPinned: "⭐ Przypięte ({count})",
        allFolders: "Wszystkie foldery",
        emptyTitle: "Archiwum jest puste",
        emptyNoMatch: "Brak pasujących wiadomości",
        emptyHint: "Najedź na wiadomość i kliknij 🔖 lub kliknij PPM → «Zapisz w archiwum».",
        noTextMsg: "(Brak tekstu — załącznik lub embed)",
        folderTitle: "Folder",
        notePlaceholder: "Dodaj notatkę...",
        save: "Zapisz",
        cancel: "Anuluj",
        jumpBtn: "↗️ Przejdź do wiadomości",
        copyBtn: "📋 Kopiuj",
        noteBtn: "📝 Notatka",
        pinBtn: "☆ Przypnij",
        pinnedBtn: "⭐ Przypięta",
        deleteBtn: "🗑️ Usuń",
        ctxSave: "📦 Zapisz w archiwum",
        ctxRemove: "🗑️ Usuń z archiwum",
        dmScopeName: "Wiadomości Prywatne",
        dmGroupFallback: "Grupowy DM",
        dmChatFallback: "Wiadomość Prywatna",
        dmWith: "Z {name}",
        serverFallback: "Serwer",
        unknownUser: "Użytkownik",
        attachmentFallback: "Załącznik",
        folderGeneral: "Ogólne",
        folderImportant: "Ważne",
        folderFriends: "Znajomi",
        folderWork: "Praca",
        folderCode: "Kod"
    },
    nl: {
        pluginDescription: "Snel archief om belangrijke server- en DM-berichten met één klik op te slaan en terug te vinden 📦",
        settingsTitle: "📦 Berichtenarchief",
        settingsSavedSummary: "Opgeslagen: {total} berichten (DM's: {dm} • Servers: {srv})",
        openArchiveNow: "📦 Archief Nu Openen",
        howToSaveTip: "Tip: Zweef over een bericht en klik op 🔖 of rechtsklik → «Opslaan in archief».",
        languageLabel: "Plugin-taal:",
        languageAutoOption: "Automatisch — Discord-taal ({lang})",
        showHoverToggle: "Archiefknop tonen bij zweven over een bericht",
        showToolbarToggle: "Archiefknop tonen in bovenste Discord-balk",
        shortcutToggle: "Sneltoets (Alt + A) om archief te openen",
        toastToggle: "Melding tonen bij opslaan of verwijderen",
        defaultFolderLabel: "Standaardmap:",
        exportBtn: "⬇️ Back-up Exporteren (JSON)",
        exportShort: "⬇️ Exporteren",
        exportTitle: "JSON-back-up exporteren",
        importBtn: "⬆️ Back-up Importeren",
        clearAllBtn: "🗑️ Archief Wissen",
        clearConfirmBtn: "⚠️ Wissen Bevestigen",
        clearedToast: "Alle gearchiveerde berichten gewist.",
        removedToast: "Bericht verwijderd uit archief.",
        savedToast: "📥 Opgeslagen in archief ({folder})",
        jumpFailToast: "Kan niet naar bericht springen.",
        copiedToast: "📋 Berichttekst gekopieerd.",
        copyFailToast: "Kopiëren naar klembord mislukt.",
        exportedToast: "Back-up geëxporteerd.",
        exportFailToast: "Exporteren mislukt.",
        importedToast: "{count} nieuwe bericht(en) geïmporteerd.",
        importFailToast: "Importeren mislukt — ongeldig JSON-bestand.",
        hoverSave: "Opslaan in archief",
        hoverRemove: "Verwijderen uit archief",
        hoverRemoveTitle: "Opgeslagen — klik om te verwijderen",
        toolbarLabel: "Berichtenarchief",
        toolbarTitle: "Berichtenarchief (Alt + A)",
        modalTitle: "📦 Berichtenarchief",
        closeLabel: "Sluiten",
        searchPlaceholder: "Zoek berichten, vrienden, servers of notities...",
        modalSummary: "Totaal: {total} • DM's: {dm} • Servers: {srv}",
        tabAll: "Alles ({count})",
        tabDm: "💬 DM's & Vrienden ({count})",
        tabServer: "🏠 Servers ({count})",
        tabPinned: "⭐ Vastgezet ({count})",
        allFolders: "Alle mappen",
        emptyTitle: "Archief is leeg",
        emptyNoMatch: "Geen overeenkomende berichten gevonden",
        emptyHint: "Zweef over een bericht en klik op 🔖 of rechtsklik → «Opslaan in archief».",
        noTextMsg: "(Geen tekst — bijlage of embed)",
        folderTitle: "Map",
        notePlaceholder: "Schrijf een notitie...",
        save: "Opslaan",
        cancel: "Annuleren",
        jumpBtn: "↗️ Ga naar bericht",
        copyBtn: "📋 Kopiëren",
        noteBtn: "📝 Notitie",
        pinBtn: "☆ Vastzetten",
        pinnedBtn: "⭐ Vastgezet",
        deleteBtn: "🗑️ Verwijderen",
        ctxSave: "📦 Opslaan in archief",
        ctxRemove: "🗑️ Verwijderen uit archief",
        dmScopeName: "Privéberichten",
        dmGroupFallback: "Groeps-DM",
        dmChatFallback: "Privébericht",
        dmWith: "Met {name}",
        serverFallback: "Server",
        unknownUser: "Gebruiker",
        attachmentFallback: "Bijlage",
        folderGeneral: "Algemeen",
        folderImportant: "Belangrijk",
        folderFriends: "Vrienden",
        folderWork: "Werk",
        folderCode: "Code"
    },
    id: {
        pluginDescription: "Arsip cepat untuk menyimpan pesan penting dari server atau DM teman dalam satu klik 📦",
        settingsTitle: "📦 Arsip Pesan",
        settingsSavedSummary: "Tersimpan: {total} pesan (DM: {dm} • Server: {srv})",
        openArchiveNow: "📦 Buka Arsip Sekarang",
        howToSaveTip: "Cara simpan: Arahkan kursor ke pesan lalu klik 🔖, atau klik kanan → «Simpan ke Arsip».",
        languageLabel: "Bahasa Plugin:",
        languageAutoOption: "Otomatis — Bahasa Discord ({lang})",
        showHoverToggle: "Tampilkan tombol arsip 1-klik saat kursor di atas pesan",
        showToolbarToggle: "Tampilkan tombol arsip di bilah atas Discord",
        shortcutToggle: "Pintasan keyboard (Alt + A) untuk membuka arsip",
        toastToggle: "Tampilkan notifikasi saat menyimpan atau menghapus pesan",
        defaultFolderLabel: "Folder default:",
        exportBtn: "⬇️ Ekspor Cadangan (JSON)",
        exportShort: "⬇️ Ekspor",
        exportTitle: "Ekspor cadangan JSON",
        importBtn: "⬆️ Impor Cadangan",
        clearAllBtn: "🗑️ Hapus Semua Arsip",
        clearConfirmBtn: "⚠️ Konfirmasi Hapus Semua",
        clearedToast: "Semua pesan di arsip telah dihapus.",
        removedToast: "Pesan dihapus dari arsip.",
        savedToast: "📥 Disimpan ke arsip ({folder})",
        jumpFailToast: "Gagal melompat ke pesan — saluran mungkin tidak tersedia.",
        copiedToast: "📋 Teks pesan disalin.",
        copyFailToast: "Gagal menyalin ke papan klip.",
        exportedToast: "Cadangan arsip berhasil diekspor.",
        exportFailToast: "Gagal mengekspor file.",
        importedToast: "Mengimpor {count} pesan baru.",
        importFailToast: "Gagal mengimpor — pastikan file JSON valid.",
        hoverSave: "Simpan ke Arsip",
        hoverRemove: "Hapus dari Arsip",
        hoverRemoveTitle: "Tersimpan di Arsip — klik untuk hapus",
        toolbarLabel: "Arsip Pesan",
        toolbarTitle: "Arsip Pesan (Alt + A)",
        modalTitle: "📦 Arsip Pesan",
        closeLabel: "Tutup",
        searchPlaceholder: "Cari pesan, teman, server, atau catatan...",
        modalSummary: "Total: {total} • DM: {dm} • Server: {srv}",
        tabAll: "Semua ({count})",
        tabDm: "💬 DM & Teman ({count})",
        tabServer: "🏠 Server ({count})",
        tabPinned: "⭐ Disematkan ({count})",
        allFolders: "Semua Folder",
        emptyTitle: "Arsip masih kosong",
        emptyNoMatch: "Tidak ada pesan yang cocok",
        emptyHint: "Arahkan kursor ke pesan dan klik 🔖 atau klik kanan → «Simpan ke Arsip».",
        noTextMsg: "(Tanpa teks — lampiran atau sematan)",
        folderTitle: "Folder pesan",
        notePlaceholder: "Tulis catatan...",
        save: "Simpan",
        cancel: "Batal",
        jumpBtn: "↗️ Lompat ke Pesan",
        copyBtn: "📋 Salin",
        noteBtn: "📝 Catatan",
        pinBtn: "☆ Sematkan",
        pinnedBtn: "⭐ Disematkan",
        deleteBtn: "🗑️ Hapus",
        ctxSave: "📦 Simpan ke Arsip",
        ctxRemove: "🗑️ Hapus dari Arsip",
        dmScopeName: "Pesan Langsung",
        dmGroupFallback: "Grup DM",
        dmChatFallback: "Pesan Langsung",
        dmWith: "Dengan {name}",
        serverFallback: "Server",
        unknownUser: "Pengguna",
        attachmentFallback: "Lampiran",
        folderGeneral: "Umum",
        folderImportant: "Penting",
        folderFriends: "Teman",
        folderWork: "Kerja",
        folderCode: "Kode"
    },
    vi: {
        pluginDescription: "Lưu trữ nhanh các tin nhắn quan trọng trong máy chủ hoặc tin nhắn riêng chỉ bằng một cú nhấp chuột 📦",
        settingsTitle: "📦 Lưu Trữ Tin Nhắn",
        settingsSavedSummary: "Đã lưu: {total} tin nhắn (DM: {dm} • Máy chủ: {srv})",
        openArchiveNow: "📦 Mở Lưu Trữ Ngay",
        howToSaveTip: "Cách lưu: Di chuột vào tin nhắn và nhấn 🔖, hoặc nhấp chuột phải → «Lưu vào kho».",
        languageLabel: "Ngôn ngữ plugin:",
        languageAutoOption: "Tự động — Theo Discord ({lang})",
        showHoverToggle: "Hiện nút lưu nhanh khi di chuột qua tin nhắn",
        showToolbarToggle: "Hiện nút kho lưu trữ trên thanh công cụ Discord",
        shortcutToggle: "Phím tắt (Alt + A) mở nhanh kho lưu trữ",
        toastToggle: "Hiện thông báo khi lưu hoặc xóa tin nhắn",
        defaultFolderLabel: "Thư mục mặc định:",
        exportBtn: "⬇️ Xuất Bản Sao Lưu (JSON)",
        exportShort: "⬇️ Xuất",
        exportTitle: "Xuất bản sao lưu JSON",
        importBtn: "⬆️ Nhập Bản Sao Lưu",
        clearAllBtn: "🗑️ Xóa Tất Cả",
        clearConfirmBtn: "⚠️ Xác Nhận Xóa Hết",
        clearedToast: "Đã xóa toàn bộ kho lưu trữ.",
        removedToast: "Đã xóa tin nhắn khỏi kho.",
        savedToast: "📥 Đã lưu vào kho ({folder})",
        jumpFailToast: "Không thể đi tới tin nhắn.",
        copiedToast: "📋 Đã sao chép nội dung tin nhắn.",
        copyFailToast: "Không thể sao chép vào khay nhớ tạm.",
        exportedToast: "Đã xuất bản sao lưu.",
        exportFailToast: "Xuất tệp thất bại.",
        importedToast: "Đã nhập {count} tin nhắn mới.",
        importFailToast: "Nhập thất bại — vui lòng chọn tệp JSON hợp lệ.",
        hoverSave: "Lưu vào kho",
        hoverRemove: "Xóa khỏi kho",
        hoverRemoveTitle: "Đã lưu — nhấn để xóa",
        toolbarLabel: "Lưu Trữ Tin Nhắn",
        toolbarTitle: "Lưu Trữ Tin Nhắn (Alt + A)",
        modalTitle: "📦 Kho Tin Nhắn Quan Trọng",
        closeLabel: "Đóng",
        searchPlaceholder: "Tìm tin nhắn, bạn bè, máy chủ hoặc ghi chú...",
        modalSummary: "Tổng: {total} • DM: {dm} • Máy chủ: {srv}",
        tabAll: "Tất cả ({count})",
        tabDm: "💬 Tin nhắn riêng ({count})",
        tabServer: "🏠 Máy chủ ({count})",
        tabPinned: "⭐ Đã ghim ({count})",
        allFolders: "Tất cả thư mục",
        emptyTitle: "Kho lưu trữ đang trống",
        emptyNoMatch: "Không có tin nhắn phù hợp",
        emptyHint: "Di chuột qua tin nhắn bất kỳ và nhấn 🔖 hoặc chuột phải → «Lưu vào kho».",
        noTextMsg: "(Không có văn bản — tệp đính kèm hoặc nhúng)",
        folderTitle: "Thư mục",
        notePlaceholder: "Viết ghi chú...",
        save: "Lưu",
        cancel: "Hủy",
        jumpBtn: "↗️ Đi tới tin nhắn",
        copyBtn: "📋 Sao chép",
        noteBtn: "📝 Ghi chú",
        pinBtn: "☆ Ghim",
        pinnedBtn: "⭐ Đã ghim",
        deleteBtn: "🗑️ Xóa",
        ctxSave: "📦 Lưu vào kho",
        ctxRemove: "🗑️ Xóa khỏi kho",
        dmScopeName: "Tin nhắn riêng",
        dmGroupFallback: "Nhóm DM",
        dmChatFallback: "Tin nhắn riêng",
        dmWith: "Với {name}",
        serverFallback: "Máy chủ",
        unknownUser: "Người dùng",
        attachmentFallback: "Tệp đính kèm",
        folderGeneral: "Chung",
        folderImportant: "Quan trọng",
        folderFriends: "Bạn bè",
        folderWork: "Công việc",
        folderCode: "Mã nguồn"
    },
    th: {
        pluginDescription: "คลังเก็บข้อความด่วนสำหรับบันทึกข้อความสำคัญจากเซิร์ฟเวอร์หรือแชทส่วนตัวได้ในคลิกเดียว 📦",
        settingsTitle: "📦 คลังเก็บข้อความ",
        settingsSavedSummary: "บันทึกแล้ว: {total} ข้อความ (แชทส่วนตัว: {dm} • เซิร์ฟเวอร์: {srv})",
        openArchiveNow: "📦 เปิดคลังข้อความเลย",
        howToSaveTip: "วิธีบันทึก: วางเมาส์บนข้อความแล้วคลิก 🔖 หรือคลิกขวา → «บันทึกไปยังคลัง»",
        languageLabel: "ภาษาของปลั๊กอิน:",
        languageAutoOption: "อัตโนมัติ — ตามภาษา Discord ({lang})",
        showHoverToggle: "แสดงปุ่มบันทึกคลิกเดียวเมื่อวางเมาส์บนข้อความ",
        showToolbarToggle: "แสดงปุ่มคลังข้อความบนแถบเครื่องมือด้านบน",
        shortcutToggle: "คีย์ลัด (Alt + A) เพื่อเปิดคลังข้อความ",
        toastToggle: "แสดงแจ้งเตือนเมื่อบันทึกหรือลบข้อความ",
        defaultFolderLabel: "โฟลเดอร์เริ่มต้น:",
        exportBtn: "⬇️ ส่งออกไฟล์สำรอง (JSON)",
        exportShort: "⬇️ ส่งออก",
        exportTitle: "ส่งออกข้อมูลสำรอง JSON",
        importBtn: "⬆️ นำเข้าไฟล์สำรอง",
        clearAllBtn: "🗑️ ล้างคลังทั้งหมด",
        clearConfirmBtn: "⚠️ ยืนยันการล้างทั้งหมด",
        clearedToast: "ล้างข้อความในคลังทั้งหมดแล้ว",
        removedToast: "ลบข้อความออกจากคลังแล้ว",
        savedToast: "📥 บันทึกข้อความลงคลังแล้ว ({folder})",
        jumpFailToast: "ไม่สามารถข้ามไปยังข้อความได้",
        copiedToast: "📋 คัดลอกข้อความแล้ว",
        copyFailToast: "ไม่สามารถคัดลอกอัตโนมัติได้",
        exportedToast: "ส่งออกไฟล์สำรองเรียบร้อย",
        exportFailToast: "ส่งออกไฟล์ไม่สำเร็จ",
        importedToast: "นำเข้า {count} ข้อความใหม่แล้ว",
        importFailToast: "นำเข้าไม่สำเร็จ — กรุณาตรวจสอบไฟล์ JSON",
        hoverSave: "บันทึกไปยังคลัง",
        hoverRemove: "ลบออกจากคลัง",
        hoverRemoveTitle: "บันทึกไว้แล้ว — คลิกเพื่อลบ",
        toolbarLabel: "คลังเก็บข้อความ",
        toolbarTitle: "คลังเก็บข้อความ (Alt + A)",
        modalTitle: "📦 คลังเก็บข้อความสำคัญ",
        closeLabel: "ปิด",
        searchPlaceholder: "ค้นหาข้อความ เพื่อน เซิร์ฟเวอร์ หรือโน้ต...",
        modalSummary: "ทั้งหมด: {total} • ส่วนตัว: {dm} • เซิร์ฟเวอร์: {srv}",
        tabAll: "ทั้งหมด ({count})",
        tabDm: "💬 แชทส่วนตัว ({count})",
        tabServer: "🏠 เซิร์ฟเวอร์ ({count})",
        tabPinned: "⭐ ปักหมุด ({count})",
        allFolders: "ทุกโฟลเดอร์",
        emptyTitle: "คลังข้อความยังว่างอยู่",
        emptyNoMatch: "ไม่พบข้อความที่ตรงกับการค้นหา",
        emptyHint: "วางเมาส์บนข้อความแล้วคลิก 🔖 หรือคลิกขวา → «บันทึกไปยังคลัง»",
        noTextMsg: "(ไม่มีข้อความ — ไฟล์แนบหรือลิงก์ฝัง)",
        folderTitle: "โฟลเดอร์",
        notePlaceholder: "เขียนบันทึกช่วยจำ...",
        save: "บันทึก",
        cancel: "ยกเลิก",
        jumpBtn: "↗️ ไปยังข้อความ",
        copyBtn: "📋 คัดลอก",
        noteBtn: "📝 โน้ต",
        pinBtn: "☆ ปักหมุด",
        pinnedBtn: "⭐ ปักหมุดแล้ว",
        deleteBtn: "🗑️ ลบ",
        ctxSave: "📦 บันทึกไปยังคลัง",
        ctxRemove: "🗑️ ลบออกจากคลัง",
        dmScopeName: "ข้อความส่วนตัว",
        dmGroupFallback: "แชทกลุ่ม",
        dmChatFallback: "แชทส่วนตัว",
        dmWith: "กับ {name}",
        serverFallback: "เซิร์ฟเวอร์",
        unknownUser: "ผู้ใช้",
        attachmentFallback: "ไฟล์แนบ",
        folderGeneral: "ทั่วไป",
        folderImportant: "สำคัญ",
        folderFriends: "เพื่อน",
        folderWork: "งาน",
        folderCode: "โค้ด"
    },
    hi: {
        pluginDescription: "सर्वर या दोस्तों के DM से ज़रूरी संदेशों को एक क्लिक में सेव करने और तुरंत वापस जाने के लिए त्वरित संग्रह 📦",
        settingsTitle: "📦 संदेश संग्रह",
        settingsSavedSummary: "सहेजे गए: {total} संदेश (DM: {dm} • सर्वर: {srv})",
        openArchiveNow: "📦 संग्रह अभी खोलें",
        howToSaveTip: "कैसे सहेजें: किसी भी संदेश पर माउस ले जाकर 🔖 पर क्लिक करें, या राइट-क्लिक → «संग्रह में सहेजें»।",
        languageLabel: "प्लगइन भाषा:",
        languageAutoOption: "ऑटो — Discord भाषा ({lang})",
        showHoverToggle: "संदेश पर होवर करने पर 1-क्लिक सेव बटन दिखाएँ",
        showToolbarToggle: "Discord के ऊपरी टूलबार में संग्रह बटन दिखाएँ",
        shortcutToggle: "कीबोर्ड शॉर्टकट (Alt + A) से संग्रह खोलें",
        toastToggle: "संदेश सहेजने या हटाने पर सूचना दिखाएँ",
        defaultFolderLabel: "डिफ़ॉल्ट फ़ोल्डर:",
        exportBtn: "⬇️ बैकअप निर्यात करें (JSON)",
        exportShort: "⬇️ निर्यात",
        exportTitle: "JSON बैकअप निर्यात करें",
        importBtn: "⬆️ बैकअप आयात करें",
        clearAllBtn: "🗑️ पूरा संग्रह साफ़ करें",
        clearConfirmBtn: "⚠️ साफ़ करने की पुष्टि करें",
        clearedToast: "सभी सहेजे गए संदेश साफ़ कर दिए गए।",
        removedToast: "संदेश संग्रह से हटा दिया गया।",
        savedToast: "📥 संग्रह में सहेजा गया ({folder})",
        jumpFailToast: "संदेश पर नहीं जा सके — चैनल उपलब्ध नहीं हो सकता।",
        copiedToast: "📋 संदेश कॉपी किया गया।",
        copyFailToast: "क्लिपबोर्ड में कॉपी नहीं हो सका।",
        exportedToast: "संग्रह बैकअप निर्यात हो गया।",
        exportFailToast: "फ़ाइल निर्यात करने में विफल।",
        importedToast: "{count} नए संदेश आयात किए गए।",
        importFailToast: "आयात विफल — कृपया मान्य संग्रह JSON फ़ाइल चुनें।",
        hoverSave: "संग्रह में सहेजें",
        hoverRemove: "संग्रह से हटाएँ",
        hoverRemoveTitle: "संग्रहीत — हटाने के लिए क्लिक करें",
        toolbarLabel: "संदेश संग्रह",
        toolbarTitle: "संदेश संग्रह (Alt + A)",
        modalTitle: "📦 महत्वपूर्ण संदेश संग्रह",
        closeLabel: "बंद करें",
        searchPlaceholder: "संदेश, दोस्त, सर्वर या नोट्स खोजें...",
        modalSummary: "कुल: {total} • DM: {dm} • सर्वर: {srv}",
        tabAll: "सभी ({count})",
        tabDm: "💬 DM और दोस्त ({count})",
        tabServer: "🏠 सर्वर ({count})",
        tabPinned: "⭐ पिन किए गए ({count})",
        allFolders: "सभी फ़ोल्डर",
        emptyTitle: "संग्रह खाली है",
        emptyNoMatch: "कोई मेल खाने वाला संदेश नहीं मिला",
        emptyHint: "किसी भी संदेश पर होवर करके 🔖 क्लिक करें या राइट-क्लिक → «संग्रह में सहेजें»।",
        noTextMsg: "(कोई टेक्स्ट नहीं — अटैचमेंट या एम्बेड)",
        folderTitle: "फ़ोल्डर",
        notePlaceholder: "नोट लिखें...",
        save: "सहेजें",
        cancel: "रद्द करें",
        jumpBtn: "↗️ संदेश पर जाएँ",
        copyBtn: "📋 कॉपी",
        noteBtn: "📝 नोट",
        pinBtn: "☆ पिन करें",
        pinnedBtn: "⭐ पिन किया गया",
        deleteBtn: "🗑️ हटाएँ",
        ctxSave: "📦 संग्रह में सहेजें",
        ctxRemove: "🗑️ संग्रह से हटाएँ",
        dmScopeName: "सीधे संदेश",
        dmGroupFallback: "ग्रुप DM",
        dmChatFallback: "सीधा संदेश",
        dmWith: "{name} के साथ",
        serverFallback: "सर्वर",
        unknownUser: "उपयोगकर्ता",
        attachmentFallback: "फ़ाइल",
        folderGeneral: "सामान्य",
        folderImportant: "महत्वपूर्ण",
        folderFriends: "दोस्त",
        folderWork: "काम",
        folderCode: "कोड"
    },
    uk: {
        pluginDescription: "Швидкий архів для збереження важливих повідомлень із серверів та особистих чатів в один клік 📦",
        settingsTitle: "📦 Архів повідомлень",
        settingsSavedSummary: "Збережено: {total} повід. (ПП: {dm} • Сервери: {srv})",
        openArchiveNow: "📦 Відкрити архів",
        howToSaveTip: "Як зберегти: наведіть курсор на повідомлення і натисніть 🔖 або ПКМ → «Зберегти в архів».",
        languageLabel: "Мова плагіна:",
        languageAutoOption: "Авто — Мова Discord ({lang})",
        showHoverToggle: "Показувати кнопку збереження при наведенні",
        showToolbarToggle: "Показувати кнопку архіву на верхній панелі Discord",
        shortcutToggle: "Гаряча клавіша (Alt + A) для відкриття архіву",
        toastToggle: "Показувати сповіщення при збереженні чи видаленні",
        defaultFolderLabel: "Тека за замовчуванням:",
        exportBtn: "⬇️ Експорт (JSON)",
        exportShort: "⬇️ Експорт",
        exportTitle: "Експортувати резервну копію JSON",
        importBtn: "⬆️ Імпорт",
        clearAllBtn: "🗑️ Очистити архів",
        clearConfirmBtn: "⚠️ Підтвердити очищення",
        clearedToast: "Усі повідомлення в архіві видалено.",
        removedToast: "Повідомлення вилучено з архіву.",
        savedToast: "📥 Збережено в архів ({folder})",
        jumpFailToast: "Не вдалося перейти до повідомлення.",
        copiedToast: "📋 Текст скопійовано.",
        copyFailToast: "Не вдалося скопіювати в буфер обміну.",
        exportedToast: "Резервну копію експортовано.",
        exportFailToast: "Помилка експорту файлу.",
        importedToast: "Імпортовано {count} нових повідомлень.",
        importFailToast: "Помилка імпорту — перевірте файл JSON.",
        hoverSave: "Зберегти в архів",
        hoverRemove: "Прибрати з архіву",
        hoverRemoveTitle: "В архіві — натисніть, щоб прибрати",
        toolbarLabel: "Архів повідомлень",
        toolbarTitle: "Архів повідомлень (Alt + A)",
        modalTitle: "📦 Архів повідомлень",
        closeLabel: "Закрити",
        searchPlaceholder: "Пошук повідомлень, друзів, серверів чи нотаток...",
        modalSummary: "Усього: {total} • ПП: {dm} • Сервери: {srv}",
        tabAll: "Усі ({count})",
        tabDm: "💬 ПП і друзі ({count})",
        tabServer: "🏠 Сервери ({count})",
        tabPinned: "⭐ Закріплені ({count})",
        allFolders: "Усі теки",
        emptyTitle: "Архів порожній",
        emptyNoMatch: "Немає збігів за запитом",
        emptyHint: "Наведіть на повідомлення та натисніть 🔖 або ПКМ → «Зберегти в архів».",
        noTextMsg: "(Без тексту — вкладення або embed)",
        folderTitle: "Тека",
        notePlaceholder: "Додайте нотатку...",
        save: "Зберегти",
        cancel: "Скасувати",
        jumpBtn: "↗️ До повідомлення",
        copyBtn: "📋 Копіювати",
        noteBtn: "📝 Нотатка",
        pinBtn: "☆ Закріпити",
        pinnedBtn: "⭐ Закріплено",
        deleteBtn: "🗑️ Видалити",
        ctxSave: "📦 Зберегти в архів",
        ctxRemove: "🗑️ Прибрати з архіву",
        dmScopeName: "Особисті повідомлення",
        dmGroupFallback: "Груповий чат",
        dmChatFallback: "Особистий чат",
        dmWith: "Із {name}",
        serverFallback: "Сервер",
        unknownUser: "Користувач",
        attachmentFallback: "Вкладення",
        folderGeneral: "Загальне",
        folderImportant: "Важливе",
        folderFriends: "Друзі",
        folderWork: "Робота",
        folderCode: "Код"
    },
    sv: {
        pluginDescription: "Snabbarkiv för att spara viktiga meddelanden från servrar och DM med ett klick 📦",
        settingsTitle: "📦 Meddelandearkiv",
        settingsSavedSummary: "Sparade: {total} meddelanden (DM: {dm} • Servrar: {srv})",
        openArchiveNow: "📦 Öppna arkiv nu",
        howToSaveTip: "Tips: Hovra över valfritt meddelande och klicka på 🔖, eller högerklicka → «Spara i arkiv».",
        languageLabel: "Tilläggsspråk:",
        languageAutoOption: "Auto — Discord-språk ({lang})",
        showHoverToggle: "Visa snabbarkivknapp vid hovring över meddelande",
        showToolbarToggle: "Visa arkivknapp i Discords övre verktygsfält",
        shortcutToggle: "Kortkommando (Alt + A) för att öppna arkivet",
        toastToggle: "Visa notis när meddelande sparas eller tas bort",
        defaultFolderLabel: "Standardmapp:",
        exportBtn: "⬇️ Exportera säkerhetskopia (JSON)",
        exportShort: "⬇️ Exportera",
        exportTitle: "Exportera JSON-säkerhetskopia",
        importBtn: "⬆️ Importera säkerhetskopia",
        clearAllBtn: "🗑️ Rensa hela arkivet",
        clearConfirmBtn: "⚠️ Bekräfta rensning",
        clearedToast: "Alla arkiverade meddelanden har rensats.",
        removedToast: "Meddelande borttaget från arkivet.",
        savedToast: "📥 Sparat i arkivet ({folder})",
        jumpFailToast: "Kunde inte hoppa till meddelandet.",
        copiedToast: "📋 Meddelandetext kopierad.",
        copyFailToast: "Kunde inte kopiera till urklipp.",
        exportedToast: "Arkivkopia exporterad.",
        exportFailToast: "Export misslyckades.",
        importedToast: "{count} nya meddelanden importerade.",
        importFailToast: "Import misslyckades — välj en giltig JSON-fil.",
        hoverSave: "Spara i arkiv",
        hoverRemove: "Ta bort från arkiv",
        hoverRemoveTitle: "Sparat — klicka för att ta bort",
        toolbarLabel: "Meddelandearkiv",
        toolbarTitle: "Meddelandearkiv (Alt + A)",
        modalTitle: "📦 Meddelandearkiv",
        closeLabel: "Stäng",
        searchPlaceholder: "Sök meddelanden, vänner, servrar eller anteckningar...",
        modalSummary: "Totalt: {total} • DM: {dm} • Servrar: {srv}",
        tabAll: "Alla ({count})",
        tabDm: "💬 DM & Vänner ({count})",
        tabServer: "🏠 Servrar ({count})",
        tabPinned: "⭐ Fästa ({count})",
        allFolders: "Alla mappar",
        emptyTitle: "Arkivet är tomt",
        emptyNoMatch: "Inga matchande meddelanden",
        emptyHint: "Hovra över ett meddelande och klicka på 🔖 eller högerklicka → «Spara i arkiv».",
        noTextMsg: "(Ingen text — bilaga eller inbäddning)",
        folderTitle: "Mapp",
        notePlaceholder: "Skriv en anteckning...",
        save: "Spara",
        cancel: "Avbryt",
        jumpBtn: "↗️ Hoppa till meddelande",
        copyBtn: "📋 Kopiera",
        noteBtn: "📝 Anteckning",
        pinBtn: "☆ Fäst",
        pinnedBtn: "⭐ Fäst",
        deleteBtn: "🗑️ Ta bort",
        ctxSave: "📦 Spara i arkiv",
        ctxRemove: "🗑️ Ta bort från arkiv",
        dmScopeName: "Direktmeddelanden",
        dmGroupFallback: "Grupp-DM",
        dmChatFallback: "Direktmeddelande",
        dmWith: "Med {name}",
        serverFallback: "Server",
        unknownUser: "Användare",
        attachmentFallback: "Bilaga",
        folderGeneral: "Allmänt",
        folderImportant: "Viktigt",
        folderFriends: "Vänner",
        folderWork: "Arbete",
        folderCode: "Kod"
    },
    no: {
        pluginDescription: "Hurtigarkiv for å lagre viktige meldinger fra servere og DM-er med ett klikk 📦",
        settingsTitle: "📦 Meldingsarkiv",
        settingsSavedSummary: "Lagret: {total} meldinger (DM: {dm} • Servere: {srv})",
        openArchiveNow: "📦 Åpne arkiv nå",
        howToSaveTip: "Slik lagrer du: Hold musepekeren over en melding og klikk 🔖, eller høyreklikk → «Lagre i arkiv».",
        languageLabel: "Programtillegg-språk:",
        languageAutoOption: "Auto — Discord-språk ({lang})",
        showHoverToggle: "Vis hurtiglagringsknapp når musen holdes over meldinger",
        showToolbarToggle: "Vis arkivknapp i toppfeltet til Discord",
        shortcutToggle: "Hurtigtast (Alt + A) for å åpne arkivet",
        toastToggle: "Vis varsel når meldinger lagres eller fjernes",
        defaultFolderLabel: "Standardmappe:",
        exportBtn: "⬇️ Eksporter sikkerhetskopi (JSON)",
        exportShort: "⬇️ Eksporter",
        exportTitle: "Eksporter JSON-kopi",
        importBtn: "⬆️ Importer sikkerhetskopi",
        clearAllBtn: "🗑️ Tøm hele arkivet",
        clearConfirmBtn: "⚠️ Bekreft tømming",
        clearedToast: "Alle arkiverte meldinger ble slettet.",
        removedToast: "Melding fjernet fra arkivet.",
        savedToast: "📥 Lagret i arkivet ({folder})",
        jumpFailToast: "Kunne ikke hoppe til meldingen.",
        copiedToast: "📋 Meldingstekst kopiert.",
        copyFailToast: "Kunne ikke kopiere til utklippstavlen.",
        exportedToast: "Sikkerhetskopi eksportert.",
        exportFailToast: "Eksport mislyktes.",
        importedToast: "Importerte {count} nye meldinger.",
        importFailToast: "Import mislyktes — velg en gyldig JSON-fil.",
        hoverSave: "Lagre i arkiv",
        hoverRemove: "Fjern fra arkiv",
        hoverRemoveTitle: "Lagret — klikk for å fjerne",
        toolbarLabel: "Meldingsarkiv",
        toolbarTitle: "Meldingsarkiv (Alt + A)",
        modalTitle: "📦 Meldingsarkiv",
        closeLabel: "Lukk",
        searchPlaceholder: "Søk i meldinger, venner, servere eller notater...",
        modalSummary: "Totalt: {total} • DM: {dm} • Servere: {srv}",
        tabAll: "Alle ({count})",
        tabDm: "💬 DM og venner ({count})",
        tabServer: "🏠 Servere ({count})",
        tabPinned: "⭐ Festet ({count})",
        allFolders: "Alle mapper",
        emptyTitle: "Arkivet er tomt",
        emptyNoMatch: "Ingen meldinger samsvarer med søket",
        emptyHint: "Hold over en melding og klikk 🔖 eller høyreklikk → «Lagre i arkiv».",
        noTextMsg: "(Ingen tekst — vedlegg eller innebygging)",
        folderTitle: "Mappe",
        notePlaceholder: "Skriv et notat...",
        save: "Lagre",
        cancel: "Avbryt",
        jumpBtn: "↗️ Gå til melding",
        copyBtn: "📋 Kopier",
        noteBtn: "📝 Notat",
        pinBtn: "☆ Fest",
        pinnedBtn: "⭐ Festet",
        deleteBtn: "🗑️ Slett",
        ctxSave: "📦 Lagre i arkiv",
        ctxRemove: "🗑️ Fjern fra arkiv",
        dmScopeName: "Direktemeldinger",
        dmGroupFallback: "Gruppe-DM",
        dmChatFallback: "Direktemelding",
        dmWith: "Med {name}",
        serverFallback: "Server",
        unknownUser: "Bruker",
        attachmentFallback: "Vedlegg",
        folderGeneral: "Generelt",
        folderImportant: "Viktig",
        folderFriends: "Venner",
        folderWork: "Arbeid",
        folderCode: "Kode"
    },
    da: {
        pluginDescription: "Hurtigarkiv til at gemme vigtige beskeder fra servere eller DM'er med ét klik 📦",
        settingsTitle: "📦 Beskedarkiv",
        settingsSavedSummary: "Gemt: {total} beskeder (DM: {dm} • Servere: {srv})",
        openArchiveNow: "📦 Åbn arkiv nu",
        howToSaveTip: "Sådan gemmer du: Hold musen over en besked og klik på 🔖, eller højreklik → «Gem i arkiv».",
        languageLabel: "Plugin-sprog:",
        languageAutoOption: "Auto — Discord-sprog ({lang})",
        showHoverToggle: "Vis hurtigknap ved hover over besked",
        showToolbarToggle: "Vis arkivknap i Discords øverste værktøjslinje",
        shortcutToggle: "Genvej (Alt + A) til at åbne arkivet",
        toastToggle: "Vis notifikation ved lagring eller fjernelse",
        defaultFolderLabel: "Standardmappe:",
        exportBtn: "⬇️ Eksporter backup (JSON)",
        exportShort: "⬇️ Eksporter",
        exportTitle: "Eksporter JSON-backup",
        importBtn: "⬆️ Importer backup",
        clearAllBtn: "🗑️ Ryd hele arkivet",
        clearConfirmBtn: "⚠️ Bekræft rydning",
        clearedToast: "Alle arkiverede beskeder blev ryddet.",
        removedToast: "Besked fjernet fra arkivet.",
        savedToast: "📥 Gemt i arkivet ({folder})",
        jumpFailToast: "Kunne ikke hoppe til beskeden.",
        copiedToast: "📋 Beskedtekst kopieret.",
        copyFailToast: "Kunne ikke kopiere til udklipsholder.",
        exportedToast: "Backup eksporteret.",
        exportFailToast: "Eksport mislykkedes.",
        importedToast: "{count} nye beskeder importeret.",
        importFailToast: "Import mislykkedes — vælg en gyldig JSON-fil.",
        hoverSave: "Gem i arkiv",
        hoverRemove: "Fjern fra arkiv",
        hoverRemoveTitle: "Gemt — klik for at fjerne",
        toolbarLabel: "Beskedarkiv",
        toolbarTitle: "Beskedarkiv (Alt + A)",
        modalTitle: "📦 Beskedarkiv",
        closeLabel: "Luk",
        searchPlaceholder: "Søg i beskeder, venner, servere eller noter...",
        modalSummary: "I alt: {total} • DM: {dm} • Servere: {srv}",
        tabAll: "Alle ({count})",
        tabDm: "💬 DM & Venner ({count})",
        tabServer: "🏠 Servere ({count})",
        tabPinned: "⭐ Fastgjort ({count})",
        allFolders: "Alle mapper",
        emptyTitle: "Arkivet er tomt",
        emptyNoMatch: "Ingen beskeder matcher søgningen",
        emptyHint: "Hold musen over en besked og klik 🔖 eller højreklik → «Gem i arkiv».",
        noTextMsg: "(Ingen tekst — vedhæftning eller embed)",
        folderTitle: "Mappe",
        notePlaceholder: "Skriv en note...",
        save: "Gem",
        cancel: "Annuller",
        jumpBtn: "↗️ Gå til besked",
        copyBtn: "📋 Kopier",
        noteBtn: "📝 Note",
        pinBtn: "☆ Fastgør",
        pinnedBtn: "⭐ Fastgjort",
        deleteBtn: "🗑️ Slet",
        ctxSave: "📦 Gem i arkiv",
        ctxRemove: "🗑️ Fjern fra arkiv",
        dmScopeName: "Direkte beskeder",
        dmGroupFallback: "Gruppe-DM",
        dmChatFallback: "Direkte besked",
        dmWith: "Med {name}",
        serverFallback: "Server",
        unknownUser: "Bruger",
        attachmentFallback: "Vedhæftning",
        folderGeneral: "Generelt",
        folderImportant: "Vigtigt",
        folderFriends: "Venner",
        folderWork: "Arbejde",
        folderCode: "Kode"
    },
    fi: {
        pluginDescription: "Pika-arkisto tärkeiden palvelin- ja yksityisviestien tallentamiseen yhdellä napsautuksella 📦",
        settingsTitle: "📦 Viestiarkisto",
        settingsSavedSummary: "Tallennettu: {total} viestiä (YV: {dm} • Palvelimet: {srv})",
        openArchiveNow: "📦 Avaa arkisto nyt",
        howToSaveTip: "Tallennus: Vie hiiri viestin päälle ja napsauta 🔖 tai napsauta hiiren kakkospainikkeella → «Tallenna arkistoon».",
        languageLabel: "Lisäosan kieli:",
        languageAutoOption: "Automaattinen — Discordin kieli ({lang})",
        showHoverToggle: "Näytä pikapainike viestin päällä",
        showToolbarToggle: "Näytä arkistopainike Discordin yläpalkissa",
        shortcutToggle: "Pikanäppäin (Alt + A) arkiston avaamiseen",
        toastToggle: "Näytä ilmoitus tallennettaessa tai poistettaessa",
        defaultFolderLabel: "Oletuskansio:",
        exportBtn: "⬇️ Vie varmuuskopio (JSON)",
        exportShort: "⬇️ Vie",
        exportTitle: "Vie JSON-varmuuskopio",
        importBtn: "⬆️ Tuo varmuuskopio",
        clearAllBtn: "🗑️ Tyhjennä koko arkisto",
        clearConfirmBtn: "⚠️ Vahvista tyhjennys",
        clearedToast: "Kaikki arkistoidut viestit tyhjennetty.",
        removedToast: "Viesti poistettu arkistosta.",
        savedToast: "📥 Tallennettu arkistoon ({folder})",
        jumpFailToast: "Viestiin siirtyminen epäonnistui.",
        copiedToast: "📋 Viestin teksti kopioitu.",
        copyFailToast: "Kopiointi leikepöydälle epäonnistui.",
        exportedToast: "Varmuuskopio viety.",
        exportFailToast: "Tiedoston vienti epäonnistui.",
        importedToast: "{count} uutta viestiä tuotu.",
        importFailToast: "Tuonti epäonnistui — valitse kelvollinen JSON-tiedosto.",
        hoverSave: "Tallenna arkistoon",
        hoverRemove: "Poista arkistosta",
        hoverRemoveTitle: "Tallennettu — poista napsauttamalla",
        toolbarLabel: "Viestiarkisto",
        toolbarTitle: "Viestiarkisto (Alt + A)",
        modalTitle: "📦 Viestiarkisto",
        closeLabel: "Sulje",
        searchPlaceholder: "Hae viestejä, ystäviä, palvelimia tai muistiinpanoja...",
        modalSummary: "Yhteensä: {total} • YV: {dm} • Palvelimet: {srv}",
        tabAll: "Kaikki ({count})",
        tabDm: "💬 YV ja ystävät ({count})",
        tabServer: "🏠 Palvelimet ({count})",
        tabPinned: "⭐ Kiinnitetyt ({count})",
        allFolders: "Kaikki kansiot",
        emptyTitle: "Arkisto on tyhjä",
        emptyNoMatch: "Ei hakua vastaavia viestejä",
        emptyHint: "Vie hiiri viestin päälle ja napsauta 🔖 tai hiiren kakkospainikkeella → «Tallenna arkistoon».",
        noTextMsg: "(Ei tekstiä — liite tai upotus)",
        folderTitle: "Kansio",
        notePlaceholder: "Kirjoita muistiinpano...",
        save: "Tallenna",
        cancel: "Peruuta",
        jumpBtn: "↗️ Siirry viestiin",
        copyBtn: "📋 Kopioi",
        noteBtn: "📝 Muistiinpano",
        pinBtn: "☆ Kiinnitä",
        pinnedBtn: "⭐ Kiinnitetty",
        deleteBtn: "🗑️ Poista",
        ctxSave: "📦 Tallenna arkistoon",
        ctxRemove: "🗑️ Poista arkistosta",
        dmScopeName: "Yksityisviestit",
        dmGroupFallback: "Ryhmä-YV",
        dmChatFallback: "Yksityisviesti",
        dmWith: "{name}",
        serverFallback: "Palvelin",
        unknownUser: "Käyttäjä",
        attachmentFallback: "Liite",
        folderGeneral: "Yleinen",
        folderImportant: "Tärkeä",
        folderFriends: "Ystävät",
        folderWork: "Työ",
        folderCode: "Koodi"
    },
    cs: {
        pluginDescription: "Rychlý archiv pro ukládání důležitých zpráv ze serverů a soukromých chatů jedním kliknutím 📦",
        settingsTitle: "📦 Archiv zpráv",
        settingsSavedSummary: "Uloženo: {total} zpráv (SZ: {dm} • Servery: {srv})",
        openArchiveNow: "📦 Otevřít archiv",
        howToSaveTip: "Jak uložit: Najeďte na zprávu a klikněte na 🔖, nebo klikněte pravým → «Uložit do archivu».",
        languageLabel: "Jazyk pluginu:",
        languageAutoOption: "Automaticky — Jazyk Discordu ({lang})",
        showHoverToggle: "Zobrazit tlačítko rychlého uložení při najetí na zprávu",
        showToolbarToggle: "Zobrazit tlačítko archivu v horní liště Discordu",
        shortcutToggle: "Klávesová zkratka (Alt + A) pro otevření archivu",
        toastToggle: "Zobrazit oznámení při uložení nebo odebrání",
        defaultFolderLabel: "Výchozí složka:",
        exportBtn: "⬇️ Exportovat zálohu (JSON)",
        exportShort: "⬇️ Exportovat",
        exportTitle: "Exportovat JSON zálohu",
        importBtn: "⬆️ Importovat zálohu",
        clearAllBtn: "🗑️ Vymazat celý archiv",
        clearConfirmBtn: "⚠️ Potvrdit smazání",
        clearedToast: "Celý archiv byl vymazán.",
        removedToast: "Zpráva odstraněna z archivu.",
        savedToast: "📥 Uloženo do archivu ({folder})",
        jumpFailToast: "Nepodařilo se přejít ke zprávě.",
        copiedToast: "📋 Text zprávy zkopírován.",
        copyFailToast: "Kopírování do schránky selhalo.",
        exportedToast: "Záloha archivu exportována.",
        exportFailToast: "Chyba při exportu souboru.",
        importedToast: "Importováno {count} nových zpráv.",
        importFailToast: "Import selhal — vyberte platný JSON soubor.",
        hoverSave: "Uložit do archivu",
        hoverRemove: "Odebrat z archivu",
        hoverRemoveTitle: "Uloženo — kliknutím odeberete",
        toolbarLabel: "Archiv zpráv",
        toolbarTitle: "Archiv zpráv (Alt + A)",
        modalTitle: "📦 Archiv zpráv",
        closeLabel: "Zavřít",
        searchPlaceholder: "Hledat zprávy, přátele, servery nebo poznámky...",
        modalSummary: "Celkem: {total} • SZ: {dm} • Servery: {srv}",
        tabAll: "Vše ({count})",
        tabDm: "💬 SZ a přátelé ({count})",
        tabServer: "🏠 Servery ({count})",
        tabPinned: "⭐ Připnuté ({count})",
        allFolders: "Všechny složky",
        emptyTitle: "Archiv je prázdný",
        emptyNoMatch: "Žádné zprávy neodpovídají filtru",
        emptyHint: "Najeďte na zprávu a klikněte na 🔖 nebo pravým → «Uložit do archivu».",
        noTextMsg: "(Bez textu — příloha nebo vložení)",
        folderTitle: "Složka",
        notePlaceholder: "Napište poznámku...",
        save: "Uložit",
        cancel: "Zrušit",
        jumpBtn: "↗️ Přejít na zprávu",
        copyBtn: "📋 Kopírovat",
        noteBtn: "📝 Poznámka",
        pinBtn: "☆ Připnout",
        pinnedBtn: "⭐ Připnuto",
        deleteBtn: "🗑️ Smazat",
        ctxSave: "📦 Uložit do archivu",
        ctxRemove: "🗑️ Odebrat z archivu",
        dmScopeName: "Soukromé zprávy",
        dmGroupFallback: "Skupinová SZ",
        dmChatFallback: "Soukromá zpráva",
        dmWith: "S {name}",
        serverFallback: "Server",
        unknownUser: "Uživatel",
        attachmentFallback: "Příloha",
        folderGeneral: "Obecné",
        folderImportant: "Důležité",
        folderFriends: "Přátelé",
        folderWork: "Práce",
        folderCode: "Kód"
    },
    el: {
        pluginDescription: "Γρήγορο αρχείο για αποθήκευση σημαντικών μηνυμάτων από διακομιστές ή προσωπικά μηνύματα με ένα κλικ 📦",
        settingsTitle: "📦 Αρχείο Μηνυμάτων",
        settingsSavedSummary: "Αποθηκευμένα: {total} μηνύματα (DM: {dm} • Διακομιστές: {srv})",
        openArchiveNow: "📦 Άνοιγμα Αρχείου",
        howToSaveTip: "Τρόπος αποθήκευσης: Περάστε τον δείκτη πάνω από ένα μήνυμα και πατήστε 🔖 ή δεξί κλικ → «Αποθήκευση στο αρχείο».",
        languageLabel: "Γλώσσα πρόσθετου:",
        languageAutoOption: "Αυτόματα — Γλώσσα Discord ({lang})",
        showHoverToggle: "Εμφάνιση κουμπιού αποθήκευσης με ένα κλικ κατά την αιώρηση",
        showToolbarToggle: "Εμφάνιση κουμπιού αρχείου στην επάνω γραμμή",
        shortcutToggle: "Συντόμευση (Alt + A) για γρήγορο άνοιγμα",
        toastToggle: "Εμφάνιση ειδοποίησης κατά την αποθήκευση ή αφαίρεση",
        defaultFolderLabel: "Προεπιλεγμένος φάκελος:",
        exportBtn: "⬇️ Εξαγωγή αντιγράφου (JSON)",
        exportShort: "⬇️ Εξαγωγή",
        exportTitle: "Εξαγωγή αντιγράφου JSON",
        importBtn: "⬆️ Εισαγωγή αντιγράφου",
        clearAllBtn: "🗑️ Εκκαθάριση αρχείου",
        clearConfirmBtn: "⚠️ Επιβεβαίωση εκκαθάρισης",
        clearedToast: "Όλα τα αρχειοθετημένα μηνύματα διαγράφηκαν.",
        removedToast: "Το μήνυμα αφαιρέθηκε από το αρχείο.",
        savedToast: "📥 Αποθηκεύτηκε στο αρχείο ({folder})",
        jumpFailToast: "Αδυναμία μετάβασης στο μήνυμα.",
        copiedToast: "📋 Το κείμενο αντιγράφηκε.",
        copyFailToast: "Αποτυχία αντιγραφής στο πρόχειρο.",
        exportedToast: "Το αντίγραφο εξήχθη.",
        exportFailToast: "Αποτυχία εξαγωγής.",
        importedToast: "Εισήχθησαν {count} νέα μηνύματα.",
        importFailToast: "Αποτυχία εισαγωγής — ελέγξτε το αρχείο JSON.",
        hoverSave: "Αποθήκευση στο αρχείο",
        hoverRemove: "Αφαίρεση από το αρχείο",
        hoverRemoveTitle: "Αποθηκευμένο — κλικ για αφαίρεση",
        toolbarLabel: "Αρχείο Μηνυμάτων",
        toolbarTitle: "Αρχείο Μηνυμάτων (Alt + A)",
        modalTitle: "📦 Αρχείο Μηνυμάτων",
        closeLabel: "Κλείσιμο",
        searchPlaceholder: "Αναζήτηση μηνυμάτων, φίλων, διακομιστών ή σημειώσεων...",
        modalSummary: "Σύνολο: {total} • DM: {dm} • Διακομιστές: {srv}",
        tabAll: "Όλα ({count})",
        tabDm: "💬 DM & Φίλοι ({count})",
        tabServer: "🏠 Διακομιστές ({count})",
        tabPinned: "⭐ Καρφιτσωμένα ({count})",
        allFolders: "Όλοι οι φάκελοι",
        emptyTitle: "Το αρχείο είναι άδειο",
        emptyNoMatch: "Δεν βρέθηκαν μηνύματα",
        emptyHint: "Περάστε τον δείκτη πάνω από ένα μήνυμα και πατήστε 🔖 ή δεξί κλικ → «Αποθήκευση στο αρχείο».",
        noTextMsg: "(Χωρίς κείμενο — συνημμένο ή ενσωμάτωση)",
        folderTitle: "Φάκελος",
        notePlaceholder: "Γράψτε μια σημείωση...",
        save: "Αποθήκευση",
        cancel: "Ακύρωση",
        jumpBtn: "↗️ Μετάβαση στο μήνυμα",
        copyBtn: "📋 Αντιγραφή",
        noteBtn: "📝 Σημείωση",
        pinBtn: "☆ Καρφίτσωμα",
        pinnedBtn: "⭐ Καρφιτσωμένο",
        deleteBtn: "🗑️ Διαγραφή",
        ctxSave: "📦 Αποθήκευση στο αρχείο",
        ctxRemove: "🗑️ Αφαίρεση από το αρχείο",
        dmScopeName: "Άμεσα Μηνύματα",
        dmGroupFallback: "Ομαδικό DM",
        dmChatFallback: "Άμεσο Μήνυμα",
        dmWith: "Με {name}",
        serverFallback: "Διακομιστής",
        unknownUser: "Χρήστης",
        attachmentFallback: "Συνημμένο",
        folderGeneral: "Γενικά",
        folderImportant: "Σημαντικά",
        folderFriends: "Φίλοι",
        folderWork: "Εργασία",
        folderCode: "Κώδικας"
    },
    hu: {
        pluginDescription: "Gyors archívum fontos szerver- és privát üzenetek egykattintásos mentéséhez 📦",
        settingsTitle: "📦 Üzenetarchívum",
        settingsSavedSummary: "Mentve: {total} üzenet (PÜ: {dm} • Szerverek: {srv})",
        openArchiveNow: "📦 Archívum megnyitása",
        howToSaveTip: "Mentés: Vidd az egeret egy üzenetre és kattints a 🔖 ikonra, vagy jobb klikk → «Mentés az archívumba».",
        languageLabel: "Bővítmény nyelve:",
        languageAutoOption: "Automatikus — Discord nyelve ({lang})",
        showHoverToggle: "Egykattintásos mentés gomb mutatása rámutatáskor",
        showToolbarToggle: "Archívum gomb mutatása a felső sávban",
        shortcutToggle: "Gyorsbillentyű (Alt + A) az archívumhoz",
        toastToggle: "Értesítés mutatása mentéskor vagy törléskor",
        defaultFolderLabel: "Alapértelmezett mappa:",
        exportBtn: "⬇️ Biztonsági mentés exportálása (JSON)",
        exportShort: "⬇️ Export",
        exportTitle: "JSON mentés exportálása",
        importBtn: "⬆️ Mentés importálása",
        clearAllBtn: "🗑️ Archívum törlése",
        clearConfirmBtn: "⚠️ Törlés megerősítése",
        clearedToast: "Az összes archivált üzenet törölve.",
        removedToast: "Üzenet eltávolítva az archívumból.",
        savedToast: "📥 Mentve az archívumba ({folder})",
        jumpFailToast: "Nem sikerült az üzenethez ugrani.",
        copiedToast: "📋 Üzenet szövege másolva.",
        copyFailToast: "Vágólapra másolás sikertelen.",
        exportedToast: "Mentés exportálva.",
        exportFailToast: "Exportálás sikertelen.",
        importedToast: "{count} új üzenet importálva.",
        importFailToast: "Importálás sikertelen — érvényes JSON fájlt válassz.",
        hoverSave: "Mentés az archívumba",
        hoverRemove: "Eltávolítás az archívumból",
        hoverRemoveTitle: "Mentve — kattints az eltávolításhoz",
        toolbarLabel: "Üzenetarchívum",
        toolbarTitle: "Üzenetarchívum (Alt + A)",
        modalTitle: "📦 Üzenetarchívum",
        closeLabel: "Bezárás",
        searchPlaceholder: "Keresés üzenetek, barátok, szerverek vagy jegyzetek közt...",
        modalSummary: "Összes: {total} • PÜ: {dm} • Szerverek: {srv}",
        tabAll: "Mind ({count})",
        tabDm: "💬 PÜ és barátok ({count})",
        tabServer: "🏠 Szerverek ({count})",
        tabPinned: "⭐ Kitűzött ({count})",
        allFolders: "Minden mappa",
        emptyTitle: "Az archívum üres",
        emptyNoMatch: "Nincs a keresésnek megfelelő üzenet",
        emptyHint: "Mutass egy üzenetre és kattints a 🔖 ikonra vagy jobb klikk → «Mentés az archívumba».",
        noTextMsg: "(Nincs szöveg — melléklet vagy beágyazás)",
        folderTitle: "Mappa",
        notePlaceholder: "Írj megjegyzést...",
        save: "Mentés",
        cancel: "Mégse",
        jumpBtn: "↗️ Ugrás az üzenethez",
        copyBtn: "📋 Másolás",
        noteBtn: "📝 Jegyzet",
        pinBtn: "☆ Kitűzés",
        pinnedBtn: "⭐ Kitűzve",
        deleteBtn: "🗑️ Törlés",
        ctxSave: "📦 Mentés az archívumba",
        ctxRemove: "🗑️ Eltávolítás az archívumból",
        dmScopeName: "Közvetlen üzenetek",
        dmGroupFallback: "Csoportos PÜ",
        dmChatFallback: "Privát üzenet",
        dmWith: "{name}",
        serverFallback: "Szerver",
        unknownUser: "Felhasználó",
        attachmentFallback: "Melléklet",
        folderGeneral: "Általános",
        folderImportant: "Fontos",
        folderFriends: "Barátok",
        folderWork: "Munka",
        folderCode: "Kód"
    },
    ro: {
        pluginDescription: "Arhivă rapidă pentru salvarea mesajelor importante de pe servere sau DM cu un singur clic 📦",
        settingsTitle: "📦 Arhivă Mesaje",
        settingsSavedSummary: "Salvate: {total} mesaje (DM: {dm} • Servere: {srv})",
        openArchiveNow: "📦 Deschide Arhiva Acum",
        howToSaveTip: "Cum salvezi: Treci cu mouse-ul peste orice mesaj și apasă 🔖, sau clic dreapta → «Salvează în arhivă».",
        languageLabel: "Limba pluginului:",
        languageAutoOption: "Automat — Limba Discord ({lang})",
        showHoverToggle: "Afișează butonul de salvare rapidă la trecerea cu mouse-ul",
        showToolbarToggle: "Afișează butonul arhivei în bara de sus Discord",
        shortcutToggle: "Scurtătură tastatură (Alt + A) pentru deschiderea arhivei",
        toastToggle: "Afișează notificare la salvare sau ștergere",
        defaultFolderLabel: "Dosar implicit:",
        exportBtn: "⬇️ Exportă Backup (JSON)",
        exportShort: "⬇️ Exportă",
        exportTitle: "Exportă backup JSON",
        importBtn: "⬆️ Importă Backup",
        clearAllBtn: "🗑️ Golește Arhiva",
        clearConfirmBtn: "⚠️ Confirmă Golirea",
        clearedToast: "Toate mesajele arhivate au fost șterse.",
        removedToast: "Mesaj eliminat din arhivă.",
        savedToast: "📥 Salvat în arhivă ({folder})",
        jumpFailToast: "Nu s-a putut sări la mesaj.",
        copiedToast: "📋 Textul mesajului a fost copiat.",
        copyFailToast: "Copierea în clipboard a eșuat.",
        exportedToast: "Backup exportat.",
        exportFailToast: "Exportul a eșuat.",
        importedToast: "{count} mesaje noi importate.",
        importFailToast: "Import eșuat — selectați un fișier JSON valid.",
        hoverSave: "Salvează în arhivă",
        hoverRemove: "Elimină din arhivă",
        hoverRemoveTitle: "Salvat — clic pentru eliminare",
        toolbarLabel: "Arhivă Mesaje",
        toolbarTitle: "Arhivă Mesaje (Alt + A)",
        modalTitle: "📦 Arhivă Mesaje",
        closeLabel: "Închide",
        searchPlaceholder: "Caută mesaje, prieteni, servere sau notițe...",
        modalSummary: "Total: {total} • DM: {dm} • Servere: {srv}",
        tabAll: "Toate ({count})",
        tabDm: "💬 DM & Prieteni ({count})",
        tabServer: "🏠 Servere ({count})",
        tabPinned: "⭐ Fixate ({count})",
        allFolders: "Toate dosarele",
        emptyTitle: "Arhiva este goală",
        emptyNoMatch: "Niciun mesaj nu corespunde filtrului",
        emptyHint: "Treci cu mouse-ul peste un mesaj și apasă 🔖 sau clic dreapta → «Salvează în arhivă».",
        noTextMsg: "(Fără text — atașament sau embed)",
        folderTitle: "Dosar",
        notePlaceholder: "Scrie o notiță...",
        save: "Salvează",
        cancel: "Anulează",
        jumpBtn: "↗️ Mergi la mesaj",
        copyBtn: "📋 Copiază",
        noteBtn: "📝 Notiță",
        pinBtn: "☆ Fixează",
        pinnedBtn: "⭐ Fixat",
        deleteBtn: "🗑️ Șterge",
        ctxSave: "📦 Salvează în arhivă",
        ctxRemove: "🗑️ Elimină din arhivă",
        dmScopeName: "Mesaje Directe",
        dmGroupFallback: "Grup DM",
        dmChatFallback: "Mesaj Direct",
        dmWith: "Cu {name}",
        serverFallback: "Server",
        unknownUser: "Utilizator",
        attachmentFallback: "Atașament",
        folderGeneral: "General",
        folderImportant: "Important",
        folderFriends: "Prieteni",
        folderWork: "Muncă",
        folderCode: "Cod"
    },
    bg: {
        pluginDescription: "Бърз архив за запазване на важни съобщения от сървъри и лични чатове с един клик 📦",
        settingsTitle: "📦 Архив на съобщения",
        settingsSavedSummary: "Запазени: {total} съобщения (ЛС: {dm} • Сървъри: {srv})",
        openArchiveNow: "📦 Отвори архива",
        howToSaveTip: "Как да запазите: Задръжте мишката върху съобщение и натиснете 🔖 или десен клик → «Запази в архива».",
        languageLabel: "Език на добавката:",
        languageAutoOption: "Автоматично — Език на Discord ({lang})",
        showHoverToggle: "Показвай бутон за запазване при посочване",
        showToolbarToggle: "Показвай бутон за архива в горната лента",
        shortcutToggle: "Клавишна комбинация (Alt + A) за бързо отваряне",
        toastToggle: "Показвай известие при запазване или премахване",
        defaultFolderLabel: "Папка по подразбиране:",
        exportBtn: "⬇️ Експорт на резервно копие (JSON)",
        exportShort: "⬇️ Експорт",
        exportTitle: "Експорт на JSON копие",
        importBtn: "⬆️ Импорт на копие",
        clearAllBtn: "🗑️ Изчисти целия архив",
        clearConfirmBtn: "⚠️ Потвърди изчистването",
        clearedToast: "Всички архивирани съобщения са изтрити.",
        removedToast: "Съобщението е премахнато от архива.",
        savedToast: "📥 Запазено в архива ({folder})",
        jumpFailToast: "Неуспешен преход към съобщението.",
        copiedToast: "📋 Текстът е копиран.",
        copyFailToast: "Неуспешно копиране в клипборда.",
        exportedToast: "Резервното копие е експортирано.",
        exportFailToast: "Грешка при експортиране.",
        importedToast: "Импортирани са {count} нови съобщения.",
        importFailToast: "Грешка при импорт — проверете JSON файла.",
        hoverSave: "Запази в архива",
        hoverRemove: "Премахни от архива",
        hoverRemoveTitle: "Запазено — кликнете за премахване",
        toolbarLabel: "Архив на съобщения",
        toolbarTitle: "Архив на съобщения (Alt + A)",
        modalTitle: "📦 Архив на съобщения",
        closeLabel: "Затвори",
        searchPlaceholder: "Търсене на съобщения, приятели, сървъри или бележки...",
        modalSummary: "Общо: {total} • ЛС: {dm} • Сървъри: {srv}",
        tabAll: "Всички ({count})",
        tabDm: "💬 ЛС и приятели ({count})",
        tabServer: "🏠 Сървъри ({count})",
        tabPinned: "⭐ Закачени ({count})",
        allFolders: "Всички папки",
        emptyTitle: "Архивът е празен",
        emptyNoMatch: "Няма съвпадащи съобщения",
        emptyHint: "Посочете съобщение и натиснете 🔖 или десен клик → «Запази в архива».",
        noTextMsg: "(Без текст — прикачен файл или embed)",
        folderTitle: "Папка",
        notePlaceholder: "Напишете бележка...",
        save: "Запази",
        cancel: "Отказ",
        jumpBtn: "↗️ Към съобщението",
        copyBtn: "📋 Копирай",
        noteBtn: "📝 Бележка",
        pinBtn: "☆ Закачи",
        pinnedBtn: "⭐ Закачено",
        deleteBtn: "🗑️ Изтрий",
        ctxSave: "📦 Запази в архива",
        ctxRemove: "🗑️ Премахни от архива",
        dmScopeName: "Лични съобщения",
        dmGroupFallback: "Групов чат",
        dmChatFallback: "Личен чат",
        dmWith: "С {name}",
        serverFallback: "Сървър",
        unknownUser: "Потребител",
        attachmentFallback: "Прикачен файл",
        folderGeneral: "Общи",
        folderImportant: "Важни",
        folderFriends: "Приятели",
        folderWork: "Работа",
        folderCode: "Код"
    },
    hr: {
        pluginDescription: "Brza arhiva za spremanje važnih poruka sa poslužitelja i DM-ova jednim klikom 📦",
        settingsTitle: "📦 Arhiva Poruka",
        settingsSavedSummary: "Spremljeno: {total} poruka (DM: {dm} • Poslužitelji: {srv})",
        openArchiveNow: "📦 Otvori arhivu",
        howToSaveTip: "Kako spremiti: Prijeđite mišem preko poruke i kliknite 🔖 ili desni klik → «Spremi u arhivu».",
        languageLabel: "Jezik dodatka:",
        languageAutoOption: "Automatski — Jezik Discorda ({lang})",
        showHoverToggle: "Prikaži gumb za spremanje pri prijelazu mišem",
        showToolbarToggle: "Prikaži gumb arhive na gornjoj alatnoj traci",
        shortcutToggle: "Tipkovni prečac (Alt + A) za brzo otvaranje",
        toastToggle: "Prikaži obavijest pri spremanju ili uklanjanju",
        defaultFolderLabel: "Zadana mapa:",
        exportBtn: "⬇️ Izvezi sigurnosnu kopiju (JSON)",
        exportShort: "⬇️ Izvezi",
        exportTitle: "Izvezi JSON kopiju",
        importBtn: "⬆️ Uvezi kopiju",
        clearAllBtn: "🗑️ Očisti cijelu arhivu",
        clearConfirmBtn: "⚠️ Potvrdi brisanje",
        clearedToast: "Sve arhivirane poruke su obrisane.",
        removedToast: "Poruka uklonjena iz arhive.",
        savedToast: "📥 Spremljeno u arhivu ({folder})",
        jumpFailToast: "Nije moguće skočiti na poruku.",
        copiedToast: "📋 Tekst poruke kopiran.",
        copyFailToast: "Kopiranje u međuspremnik nije uspjelo.",
        exportedToast: "Sigurnosna kopija izvezena.",
        exportFailToast: "Izvoz datoteke nije uspio.",
        importedToast: "Uvezeno {count} novih poruka.",
        importFailToast: "Uvoz nije uspio — provjerite JSON datoteku.",
        hoverSave: "Spremi u arhivu",
        hoverRemove: "Ukloni iz arhive",
        hoverRemoveTitle: "Spremljeno — kliknite za uklanjanje",
        toolbarLabel: "Arhiva Poruka",
        toolbarTitle: "Arhiva Poruka (Alt + A)",
        modalTitle: "📦 Arhiva Poruka",
        closeLabel: "Zatvori",
        searchPlaceholder: "Pretraži poruke, prijatelje, poslužitelje ili bilješke...",
        modalSummary: "Ukupno: {total} • DM: {dm} • Poslužitelji: {srv}",
        tabAll: "Sve ({count})",
        tabDm: "💬 DM i prijatelji ({count})",
        tabServer: "🏠 Poslužitelji ({count})",
        tabPinned: "⭐ Prikvačene ({count})",
        allFolders: "Sve mape",
        emptyTitle: "Arhiva je prazna",
        emptyNoMatch: "Nema poruka koje odgovaraju filtru",
        emptyHint: "Prijeđite preko poruke i kliknite 🔖 ili desni klik → «Spremi u arhivu».",
        noTextMsg: "(Nema teksta — privitak ili ugradnja)",
        folderTitle: "Mapa",
        notePlaceholder: "Napišite bilješku...",
        save: "Spremi",
        cancel: "Odustani",
        jumpBtn: "↗️ Idi na poruku",
        copyBtn: "📋 Kopiraj",
        noteBtn: "📝 Bilješka",
        pinBtn: "☆ Prikvači",
        pinnedBtn: "⭐ Prikvačeno",
        deleteBtn: "🗑️ Obriši",
        ctxSave: "📦 Spremi u arhivu",
        ctxRemove: "🗑️ Ukloni iz arhive",
        dmScopeName: "Izravne poruke",
        dmGroupFallback: "Grupni DM",
        dmChatFallback: "Izravna poruka",
        dmWith: "S {name}",
        serverFallback: "Poslužitelj",
        unknownUser: "Korisnik",
        attachmentFallback: "Privitak",
        folderGeneral: "Općenito",
        folderImportant: "Važno",
        folderFriends: "Prijatelji",
        folderWork: "Posao",
        folderCode: "Kod"
    },
    lt: {
        pluginDescription: "Greitas archyvas svarbioms serverių ir DM žinutėms išsaugoti vienu paspaudimu 📦",
        settingsTitle: "📦 Žinučių Archyvas",
        settingsSavedSummary: "Išsaugota: {total} žin. (DM: {dm} • Serveriai: {srv})",
        openArchiveNow: "📦 Atidaryti archyvą",
        howToSaveTip: "Kaip išsaugoti: užveskite pelę ant žinutės ir spauskite 🔖 arba dešinį pelės mygtuką → «Išsaugoti archyve».",
        languageLabel: "Įskiepio kalba:",
        languageAutoOption: "Automatinė — Discord kalba ({lang})",
        showHoverToggle: "Rodyti greito išsaugojimo mygtuką užvedus pelę",
        showToolbarToggle: "Rodyti archyvo mygtuką viršutinėje juostoje",
        shortcutToggle: "Klavišų kombinacija (Alt + A) archyvui atidaryti",
        toastToggle: "Rodyti pranešimą išsaugojus ar pašalinus",
        defaultFolderLabel: "Numatytasis aplankas:",
        exportBtn: "⬇️ Eksportuoti kopiją (JSON)",
        exportShort: "⬇️ Eksportuoti",
        exportTitle: "Eksportuoti JSON atsarginę kopiją",
        importBtn: "⬆️ Importuoti kopiją",
        clearAllBtn: "🗑️ Išvalyti visą archyvą",
        clearConfirmBtn: "⚠️ Patvirtinti išvalymą",
        clearedToast: "Visos archyvuotos žinutės išvalytos.",
        removedToast: "Žinutė pašalinta iš archyvo.",
        savedToast: "📥 Išsaugota archyve ({folder})",
        jumpFailToast: "Nepavyko pereiti prie žinutės.",
        copiedToast: "📋 Žinutės tekstas nukopijuotas.",
        copyFailToast: "Nepavyko nukopijuoti į iškarpinę.",
        exportedToast: "Atsarginė kopija eksportuota.",
        exportFailToast: "Eksportavimas nepavyko.",
        importedToast: "Importuota {count} naujų žinučių.",
        importFailToast: "Importavimas nepavyko — patikrinkite JSON failą.",
        hoverSave: "Išsaugoti archyve",
        hoverRemove: "Pašalinti iš archyvo",
        hoverRemoveTitle: "Išsaugota — spauskite norėdami pašalinti",
        toolbarLabel: "Žinučių Archyvas",
        toolbarTitle: "Žinučių Archyvas (Alt + A)",
        modalTitle: "📦 Žinučių Archyvas",
        closeLabel: "Uždaryti",
        searchPlaceholder: "Ieškoti žinučių, draugų, serverių ar pastabų...",
        modalSummary: "Iš viso: {total} • DM: {dm} • Serveriai: {srv}",
        tabAll: "Visos ({count})",
        tabDm: "💬 DM ir draugai ({count})",
        tabServer: "🏠 Serveriai ({count})",
        tabPinned: "⭐ Prisegtos ({count})",
        allFolders: "Visi aplankai",
        emptyTitle: "Archyvas tuščias",
        emptyNoMatch: "Nėra atitinkančių žinučių",
        emptyHint: "Užveskite pelę ant žinutės ir spauskite 🔖 arba dešinį mygtuką → «Išsaugoti archyve».",
        noTextMsg: "(Nėra teksto — priedas arba įterpimas)",
        folderTitle: "Aplankas",
        notePlaceholder: "Įrašykite pastabą...",
        save: "Išsaugoti",
        cancel: "Atšaukti",
        jumpBtn: "↗️ Eiti prie žinutės",
        copyBtn: "📋 Kopijuoti",
        noteBtn: "📝 Pastaba",
        pinBtn: "☆ Prisegti",
        pinnedBtn: "⭐ Prisegta",
        deleteBtn: "🗑️ Ištrinti",
        ctxSave: "📦 Išsaugoti archyve",
        ctxRemove: "🗑️ Pašalinti iš archyvo",
        dmScopeName: "Asmeninės žinutės",
        dmGroupFallback: "Grupės DM",
        dmChatFallback: "Asmeninė žinutė",
        dmWith: "Su {name}",
        serverFallback: "Serveris",
        unknownUser: "Vartotojas",
        attachmentFallback: "Priedas",
        folderGeneral: "Bendra",
        folderImportant: "Svarbu",
        folderFriends: "Draugai",
        folderWork: "Darbas",
        folderCode: "Kodas"
    },
    he: {
        pluginDescription: "ארכיון מהיר לשמירת הודעות חשובות משרתים או הודעות פרטיות בלחיצה אחת וחזרה אליהן מיד 📦",
        settingsTitle: "📦 ארכיון הודעות",
        settingsSavedSummary: "שמור: {total} הודעות (פרטי: {dm} • שרתים: {srv})",
        openArchiveNow: "📦 פתח ארכיון עכשיו",
        howToSaveTip: "איך לשמור: רחף מעל כל הודעה ולחץ 🔖, או קליק ימני ← «שמור בארכיון».",
        languageLabel: "שפת התוסף:",
        languageAutoOption: "אוטומטי — שפת דיסקורד ({lang})",
        showHoverToggle: "הצג כפתור שמירה בלחיצה אחת בעת ריחוף מעל הודעה",
        showToolbarToggle: "הצג כפתור ארכיון בסרגל העליון של דיסקורד",
        shortcutToggle: "קיצור מקלדת (Alt + A) לפתיחה מהירה",
        toastToggle: "הצג התראה בעת שמירה או הסרה",
        defaultFolderLabel: "תיקיית ברירת מחדל:",
        exportBtn: "⬇️ ייצוא גיבוי (JSON)",
        exportShort: "⬇️ ייצוא",
        exportTitle: "ייצוא גיבוי JSON",
        importBtn: "⬆️ ייבוא גיבוי",
        clearAllBtn: "🗑️ נקה את כל הארכיון",
        clearConfirmBtn: "⚠️ אשר מחיקת הכול",
        clearedToast: "כל ההודעות בארכיון נמחקו.",
        removedToast: "ההודעה הוסרה מהארכיון.",
        savedToast: "📥 נשמר בארכיון ({folder})",
        jumpFailToast: "לא ניתן לקפוץ להודעה.",
        copiedToast: "📋 טקסט ההודעה הועתק.",
        copyFailToast: "ההעתקה ללוח נכשלה.",
        exportedToast: "הגיבוי יוצא בהצלחה.",
        exportFailToast: "ייצוא הקובץ נכשל.",
        importedToast: "יובאו {count} הודעות חדשות.",
        importFailToast: "הייבוא נכשל — בדוק שזהו קובץ JSON תקין.",
        hoverSave: "שמור בארכיון",
        hoverRemove: "הסר מהארכיון",
        hoverRemoveTitle: "שמור בארכיון — לחץ להסרה",
        toolbarLabel: "ארכיון הודעות",
        toolbarTitle: "ארכיון הודעות (Alt + A)",
        modalTitle: "📦 ארכיון הודעות חשובות",
        closeLabel: "סגור",
        searchPlaceholder: "חפש הודעות, חברים, שרתים או הערות...",
        modalSummary: "סה\"כ: {total} • פרטי: {dm} • שרתים: {srv}",
        tabAll: "הכול ({count})",
        tabDm: "💬 פרטי וחברים ({count})",
        tabServer: "🏠 שרתים ({count})",
        tabPinned: "⭐ נעוצות ({count})",
        allFolders: "כל התיקיות",
        emptyTitle: "הארכיון ריק",
        emptyNoMatch: "אין הודעות התואמות לחיפוש",
        emptyHint: "רחף מעל הודעה ולחץ 🔖 או קליק ימני ← «שמור בארכיון».",
        noTextMsg: "(ללא טקסט — קובץ מצורף או הטמעה)",
        folderTitle: "תיקייה",
        notePlaceholder: "כתוב הערה...",
        save: "שמור",
        cancel: "ביטול",
        jumpBtn: "↗️ קפוץ להודעה",
        copyBtn: "📋 העתק",
        noteBtn: "📝 הערה",
        pinBtn: "☆ נעץ",
        pinnedBtn: "⭐ נעוצה",
        deleteBtn: "🗑️ מחק",
        ctxSave: "📦 שמור בארכיון",
        ctxRemove: "🗑️ הסר מהארכיון",
        dmScopeName: "הודעות פרטיות",
        dmGroupFallback: "קבוצה פרטית",
        dmChatFallback: "שיחה פרטית",
        dmWith: "עם {name}",
        serverFallback: "שרת",
        unknownUser: "משתמש",
        attachmentFallback: "קובץ מצורף",
        folderGeneral: "כללי",
        folderImportant: "חשוב",
        folderFriends: "חברים",
        folderWork: "עבודה",
        folderCode: "קוד"
    }
};

const BOOKMARK_OUTLINE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
const BOOKMARK_FILLED_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
const ARCHIVE_BOX_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5" rx="1"/><line x1="10" y1="12" x2="14" y2="12"/></svg>';

let pluginRunning = false;
let archiveLoaded = false;
let archiveItems = [];
let archiveById = new Map();
let toolbarPollTimer = null;
let hoverRafId = 0;
let hoverTimerId = null;
let lastHoveredMsgId = "";
let lastActiveLocaleKey = "";
let fluxUnsubs = [];
const uiSubscribers = new Set();

function normalizeLanguageCode(raw) {
    if (typeof raw !== "string") return null;
    const s = raw.trim().replace(/_/g, "-").toLowerCase();
    if (!s || s === "auto") return null;
    if (s === "zh-tw" || s === "zh-hk" || s === "zh-mo" || s.includes("hant")) return "zh-TW";
    if (s === "zh" || s.startsWith("zh-")) return "zh-CN";
    if (s === "iw" || s.startsWith("he")) return "he";
    if (s === "nb" || s === "nn" || s.startsWith("no")) return "no";
    if (TRANSLATIONS[raw.trim()]) return raw.trim();
    const base = s.split("-")[0];
    if (TRANSLATIONS[base]) return base;
    return "en";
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

function getEffectiveLanguage() {
    let chosen = "auto";
    try {
        if (typeof settings !== "undefined" && settings?.store?.language) {
            chosen = String(settings.store.language);
        } else {
            const vc = getVencordRef();
            const saved = vc?.Settings?.plugins?.[PLUGIN_NAME]?.language;
            if (saved) chosen = String(saved);
        }
    } catch {}

    if (chosen && chosen !== "auto") {
        return normalizeLanguageCode(chosen) || "en";
    }
    return normalizeLanguageCode(detectDiscordLocale()) || "en";
}

function getTextDirection(langOverride) {
    const lang = langOverride || getEffectiveLanguage();
    return RTL_LANGUAGES.has(lang) ? "rtl" : "ltr";
}

function getLanguageNativeName(code) {
    return LANGUAGE_INFO_BY_CODE[code]?.nativeName || code || "English";
}

function getDateLocale() {
    let chosen = "auto";
    try {
        chosen = String(settings?.store?.language || "auto");
    } catch {}
    if (chosen === "auto") {
        return detectDiscordLocale() || LANGUAGE_INFO_BY_CODE[getEffectiveLanguage()]?.dateLocale || "en-US";
    }
    const lang = getEffectiveLanguage();
    return LANGUAGE_INFO_BY_CODE[lang]?.dateLocale || "en-US";
}

function t(key, vars) {
    const lang = getEffectiveLanguage();
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    let template = (dict && dict[key]) || TRANSLATIONS.en[key] || key;
    if (vars && typeof vars === "object") {
        for (const [k, v] of Object.entries(vars)) {
            template = template.replaceAll(`{${k}}`, String(v ?? ""));
        }
    }
    return template;
}

function getFolderDisplayName(folderKey) {
    const k = String(folderKey || DEFAULT_FOLDERS[0]);
    const tKey = FOLDER_KEY_MAP[k];
    return tKey ? t(tKey) : k;
}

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
    const vc = getVencordRef();
    if (vc.Webpack && vc.Webpack.Common && vc.Webpack.Common.React && typeof vc.Webpack.Common.React.createElement === "function") {
        return vc.Webpack.Common.React;
    }
    if (typeof React !== "undefined" && React && typeof React.createElement === "function") return React;
    return null;
}

function getApiRef() {
    const vc = getVencordRef();
    return vc.Api || {};
}

function getStoreSafe(name, ...props) {
    const c = getCommonRef();
    if (c && c[name]) return c[name];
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

function isSafeHttpUrl(url) {
    return typeof url === "string" && /^https?:\/\//i.test(url.trim());
}

function formatDateTime(ts) {
    if (!ts) return "";
    try {
        const d = new Date(ts);
        if (Number.isNaN(d.getTime())) return "";
        return d.toLocaleString(getDateLocale(), {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    } catch {
        try {
            return new Date(ts).toLocaleString();
        } catch {
            return "";
        }
    }
}

function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ---------- Persistent Storage (DataStore with IndexedDB fallback) ----------

function openFallbackDb() {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") {
            reject(new Error("IndexedDB unavailable"));
            return;
        }
        const req = indexedDB.open(IDB_FALLBACK_NAME, 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_FALLBACK_STORE)) {
                db.createObjectStore(IDB_FALLBACK_STORE);
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB"));
    });
}

async function readArchiveFromDisk() {
    const api = getApiRef();
    try {
        if (api.DataStore && typeof api.DataStore.get === "function") {
            const data = await api.DataStore.get(DATASTORE_KEY);
            return Array.isArray(data) ? data : [];
        }
    } catch {}

    try {
        const db = await openFallbackDb();
        return await new Promise(resolve => {
            const tx = db.transaction(IDB_FALLBACK_STORE, "readonly");
            const store = tx.objectStore(IDB_FALLBACK_STORE);
            const req = store.get(DATASTORE_KEY);
            req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
            req.onerror = () => resolve([]);
            tx.oncomplete = () => db.close();
        });
    } catch {
        return [];
    }
}

async function writeArchiveToDisk(items) {
    const clean = Array.isArray(items) ? items : [];
    const api = getApiRef();
    try {
        if (api.DataStore && typeof api.DataStore.set === "function") {
            await api.DataStore.set(DATASTORE_KEY, clean);
            return true;
        }
    } catch {}

    try {
        const db = await openFallbackDb();
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_FALLBACK_STORE, "readwrite");
            const store = tx.objectStore(IDB_FALLBACK_STORE);
            const req = store.put(clean, DATASTORE_KEY);
            req.onsuccess = () => resolve(true);
            req.onerror = () => reject(req.error);
            tx.oncomplete = () => db.close();
        });
    } catch {
        return false;
    }
}

function rebuildArchiveIndex() {
    archiveById = new Map();
    for (const item of archiveItems) {
        if (item && item.id) {
            archiveById.set(String(item.id), item);
        }
    }
}

async function ensureArchiveLoaded() {
    if (archiveLoaded) return archiveItems;
    const loaded = await readArchiveFromDisk();
    archiveItems = loaded.filter(x => x && x.id && x.channelId);
    rebuildArchiveIndex();
    archiveLoaded = true;
    updateToolbarBadge();
    return archiveItems;
}

async function persistArchive() {
    rebuildArchiveIndex();
    await writeArchiveToDisk(archiveItems);
    updateToolbarBadge();
    refreshAllVisibleHoverButtons();
    if (isArchiveModalOpen()) {
        renderArchiveModalContent();
    }
    notifyUi();
}

// ---------- Message Snapshot Extraction (Servers + Friend DMs) ----------

function resolveAuthorAvatarUrl(author, guildId) {
    try {
        if (author && typeof author.getAvatarURL === "function") {
            return author.getAvatarURL(guildId || undefined, 64, false);
        }
        const cdn = (typeof window !== "undefined" && window.GLOBAL_ENV && window.GLOBAL_ENV.CDN_HOST) || "cdn.discordapp.com";
        if (author && author.id && author.avatar) {
            const ext = String(author.avatar).startsWith("a_") ? "gif" : "png";
            return `https://${cdn}/avatars/${author.id}/${author.avatar}.${ext}?size=64`;
        }
        if (author && author.id) {
            const idx = Number((BigInt(author.id) >> 22n) % 6n);
            return `https://${cdn}/embed/avatars/${idx}.png`;
        }
    } catch {}
    return "";
}

function resolveChannelAndGuildInfo(channelId, fallbackGuildId) {
    const ChannelStore = getStoreSafe("ChannelStore");
    const GuildStore = getStoreSafe("GuildStore");
    const UserStore = getStoreSafe("UserStore");
    const RelationshipStore = getStoreSafe("RelationshipStore");

    const channel = ChannelStore?.getChannel?.(String(channelId)) || null;
    const guildId = channel?.guild_id ? String(channel.guild_id) : (fallbackGuildId ? String(fallbackGuildId) : null);
    const isDm = !guildId;

    let channelLabel = `#${channelId}`;
    let guildName = isDm ? "" : "";
    let dmUserId = "";
    let dmPeerName = "";
    let dmIsGroup = false;

    if (isDm && channel) {
        const recipients = Array.isArray(channel.recipients) ? channel.recipients : [];
        const rawRecipients = Array.isArray(channel.rawRecipients) ? channel.rawRecipients : [];
        if (channel.type === 3 || recipients.length > 1 || rawRecipients.length > 1) {
            dmIsGroup = true;
            channelLabel = channel.name || rawRecipients.map(r => r.global_name || r.username).filter(Boolean).join(", ") || "";
        } else {
            const uid = String(recipients[0] || rawRecipients[0]?.id || "");
            dmUserId = uid;
            const userObj = (uid && UserStore?.getUser?.(uid)) || rawRecipients[0] || null;
            const nick = uid && RelationshipStore?.getNickname?.(uid);
            const display = nick || userObj?.globalName || userObj?.global_name || userObj?.username || channel.name || "";
            dmPeerName = display;
            channelLabel = display;
        }
    } else if (channel) {
        channelLabel = `#${channel.name || channelId}`;
        const guild = guildId ? GuildStore?.getGuild?.(guildId) : null;
        if (guild && guild.name) {
            guildName = guild.name;
        }
    }

    return { guildId, isDm, channelLabel, guildName, dmUserId, dmPeerName, dmIsGroup };
}

function getItemScopeText(item) {
    if (!item) return "";
    if (item.isDm) {
        if (item.dmPeerName) return t("dmWith", { name: item.dmPeerName });
        if (item.dmIsGroup) return item.channelLabel || t("dmGroupFallback");
        const raw = String(item.channelLabel || "");
        if (item.guildName === "الخاص والأصدقاء (DM)" && raw.startsWith("مع ")) {
            return t("dmWith", { name: raw.slice(3) });
        }
        if (raw === "مجموعة خاصة") return t("dmGroupFallback");
        if (raw === "محادثة خاصة" || !raw) return t("dmChatFallback");
        return item.dmUserId ? t("dmWith", { name: raw }) : raw;
    }
    const srv = (!item.guildName || item.guildName === "سيرفر") ? t("serverFallback") : item.guildName;
    return `${srv} • ${item.channelLabel || ""}`;
}

function buildArchiveEntry(message, folderOverride) {
    const channelId = String(message.channel_id || message.channelId || "");
    const messageId = String(message.id || "");
    const info = resolveChannelAndGuildInfo(channelId, message.guild_id);

    const UserStore = getStoreSafe("UserStore");
    const RelationshipStore = getStoreSafe("RelationshipStore");
    const rawAuthor = message.author || (message.author_id && UserStore?.getUser?.(message.author_id)) || {};
    const authorId = String(rawAuthor.id || "");
    const friendNick = authorId && RelationshipStore?.getNickname?.(authorId);
    const authorName = String(
        friendNick || rawAuthor.globalName || rawAuthor.global_name || rawAuthor.username || t("unknownUser")
    );

    const attachments = Array.isArray(message.attachments)
        ? message.attachments.map(att => ({
            id: String(att.id || ""),
            filename: String(att.filename || t("attachmentFallback")),
            url: String(att.url || att.proxy_url || ""),
            contentType: String(att.content_type || att.contentType || ""),
            size: Number(att.size || 0)
        })).filter(a => a.url)
        : [];

    const embedsSummary = Array.isArray(message.embeds)
        ? message.embeds.map(em => ({
            title: String(em?.title || em?.rawTitle || ""),
            description: String(em?.description || em?.rawDescription || ""),
            url: String(em?.url || "")
        })).filter(e => e.title || e.description || e.url)
        : [];

    let rawTimestamp = "";
    try {
        if (message.timestamp) {
            rawTimestamp = typeof message.timestamp.toISOString === "function"
                ? message.timestamp.toISOString()
                : String(message.timestamp);
        }
    } catch {}

    return {
        id: messageId,
        channelId,
        guildId: info.guildId,
        isDm: info.isDm,
        channelLabel: info.channelLabel,
        guildName: info.guildName,
        dmUserId: info.dmUserId,
        dmPeerName: info.dmPeerName,
        dmIsGroup: info.dmIsGroup,
        authorId,
        authorName,
        authorUsername: String(rawAuthor.username || ""),
        authorAvatar: resolveAuthorAvatarUrl(rawAuthor, info.guildId),
        content: String(message.content || ""),
        attachments,
        embedsSummary,
        timestamp: rawTimestamp || new Date().toISOString(),
        archivedAt: Date.now(),
        folder: String(folderOverride || settings.store.defaultFolder || DEFAULT_FOLDERS[0]),
        note: "",
        pinned: false
    };
}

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

function extractMessageFromDomFallback(msgEl, channelId, messageId) {
    if (!msgEl) return null;
    const contentEl = document.getElementById(`message-content-${messageId}`)
        || msgEl.querySelector?.('[id^="message-content-"], [class*="messageContent_"]');
    const usernameEl = msgEl.querySelector?.('[class*="username_"]');
    const content = contentEl ? String(contentEl.textContent || "").trim() : "";
    const authorName = usernameEl ? String(usernameEl.textContent || "").trim() : t("unknownUser");
    return {
        id: String(messageId),
        channel_id: String(channelId),
        author: { id: "", username: authorName, globalName: authorName },
        content,
        attachments: [],
        embeds: [],
        timestamp: new Date().toISOString()
    };
}

function isMessageArchived(messageId) {
    return archiveById.has(String(messageId));
}

async function toggleArchiveMessage(message, msgElFallback, folderOverride) {
    await ensureArchiveLoaded();
    if (!message || !message.id) return false;

    const msgId = String(message.id);
    if (archiveById.has(msgId)) {
        archiveItems = archiveItems.filter(x => String(x.id) !== msgId);
        await persistArchive();
        if (settings.store.showToastOnSave) {
            showSafeToast(t("removedToast"), "MESSAGE");
        }
        return false;
    }

    let resolved = message;
    if (!resolved.author || (!resolved.content && !resolved.attachments?.length && !resolved.embeds?.length)) {
        const fromStore = getMessageFromStore(resolved.channel_id || resolved.channelId, msgId);
        if (fromStore) {
            resolved = fromStore;
        } else if (msgElFallback) {
            resolved = extractMessageFromDomFallback(msgElFallback, resolved.channel_id || resolved.channelId, msgId) || resolved;
        }
    }

    const entry = buildArchiveEntry(resolved, folderOverride);
    archiveItems.unshift(entry);
    await persistArchive();
    if (settings.store.showToastOnSave) {
        showSafeToast(t("savedToast", { folder: getFolderDisplayName(entry.folder) }), "SUCCESS");
    }
    return true;
}

async function removeArchiveItem(messageId) {
    await ensureArchiveLoaded();
    archiveItems = archiveItems.filter(x => String(x.id) !== String(messageId));
    await persistArchive();
}

async function updateArchiveItem(messageId, patch) {
    await ensureArchiveLoaded();
    const target = archiveById.get(String(messageId));
    if (!target) return;
    Object.assign(target, patch);
    await persistArchive();
}

// ---------- Jump Directly to Any Archived Message (DMs or Servers) ----------

async function jumpToArchivedMessage(entry) {
    if (!entry || !entry.channelId || !entry.id) return;

    closeArchiveModal();

    const channelId = String(entry.channelId);
    const messageId = String(entry.id);
    const guildSegment = entry.guildId ? String(entry.guildId) : "@me";

    const SelectedChannelStore = getStoreSafe("SelectedChannelStore");
    const NavigationRouter = getStoreSafe("NavigationRouter");
    const MessageActions = getStoreSafe("MessageActions", "jumpToMessage");
    const ChannelActionCreators = getStoreSafe("ChannelActionCreators", "openPrivateChannel");

    const currentChId = SelectedChannelStore?.getChannelId?.();
    const sameChannel = String(currentChId || "") === channelId;

    try {
        if (!sameChannel) {
            if (entry.isDm && entry.dmUserId && ChannelActionCreators && typeof ChannelActionCreators.openPrivateChannel === "function") {
                try {
                    await ChannelActionCreators.openPrivateChannel(String(entry.dmUserId));
                } catch {}
            }
            if (NavigationRouter && typeof NavigationRouter.transitionTo === "function") {
                NavigationRouter.transitionTo(`/channels/${guildSegment}/${channelId}/${messageId}`);
            } else if (NavigationRouter && typeof NavigationRouter.transitionToGuild === "function") {
                NavigationRouter.transitionToGuild(guildSegment, channelId, messageId);
            }
        }

        const doJump = () => {
            try {
                if (MessageActions && typeof MessageActions.jumpToMessage === "function") {
                    MessageActions.jumpToMessage({
                        channelId,
                        messageId,
                        flash: true,
                        jumpType: "INSTANT"
                    });
                }
            } catch {}
        };

        if (sameChannel) {
            doJump();
        } else {
            setTimeout(doJump, 260);
        }
    } catch {
        showSafeToast(t("jumpFailToast"), "FAILURE");
    }
}

// ---------- 1-Click Hover Button on Every Message (Works without MessagePopoverAPI) ----------

function parseChatMessageElement(el) {
    if (!el) return null;
    const msgEl = el.closest?.('[id^="chat-messages-"]');
    if (!msgEl || !msgEl.id) return null;
    const m = msgEl.id.match(/^chat-messages-(\d+)-(\d+)$/);
    if (!m) return null;
    return { msgEl, channelId: m[1], messageId: m[2] };
}

function updateHoverButtonVisual(btn, archived) {
    if (!btn) return;
    btn.classList.toggle("is-archived", archived);
    btn.setAttribute("aria-label", archived ? t("hoverRemove") : t("hoverSave"));
    btn.title = archived ? t("hoverRemoveTitle") : t("hoverSave");
    btn.innerHTML = archived ? BOOKMARK_FILLED_SVG : BOOKMARK_OUTLINE_SVG;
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
        updateHoverButtonVisual(existing, isMessageArchived(messageId));
        return;
    }

    const btn = document.createElement("div");
    btn.className = HOVER_BTN_CLASS;
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    btn.dataset.channelId = channelId;
    btn.dataset.messageId = messageId;
    updateHoverButtonVisual(btn, isMessageArchived(messageId));

    const handleActivate = async ev => {
        ev.preventDefault();
        ev.stopPropagation();
        const cid = btn.dataset.channelId;
        const mid = btn.dataset.messageId;
        const msg = getMessageFromStore(cid, mid) || extractMessageFromDomFallback(msgEl, cid, mid);
        await toggleArchiveMessage(msg, msgEl);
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
        if (mid) updateHoverButtonVisual(btn, isMessageArchived(mid));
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

// ---------- 1-Click Toolbar Launcher Button (Works without HeaderBarAPI) ----------

function updateToolbarBadge() {
    if (typeof document === "undefined") return;
    const btn = document.getElementById(TOOLBAR_BTN_ID);
    if (!btn) return;
    const badge = btn.querySelector(".ma-toolbar-badge");
    if (!badge) return;
    const count = archiveItems.length;
    if (count > 0) {
        badge.textContent = count > 99 ? "99+" : String(count);
        badge.style.display = "inline-flex";
    } else {
        badge.style.display = "none";
    }
}

function findHeaderToolbarElement() {
    if (typeof document === "undefined") return null;
    const candidates = document.querySelectorAll('section[aria-label] [class*="toolbar_"], header [class*="toolbar_"], [class*="upperContainer_"] [class*="toolbar_"]');
    for (const el of candidates) {
        if (!el || el.closest(`#${MODAL_ID}, .qw-root`)) continue;
        const rect = el.getBoundingClientRect?.();
        if (rect && rect.width > 40 && rect.height > 20 && rect.top < 120) {
            return el;
        }
    }
    return null;
}

function updateToolbarButtonLocalization(btn) {
    if (!btn) return;
    btn.setAttribute("aria-label", t("toolbarLabel"));
    btn.title = t("toolbarTitle");
}

function refreshLocalizedUi() {
    if (typeof document !== "undefined") {
        updateToolbarButtonLocalization(document.getElementById(TOOLBAR_BTN_ID));
    }
    refreshAllVisibleHoverButtons();
    if (isArchiveModalOpen()) {
        renderArchiveModalContent();
    }
    notifyUi();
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
        updateToolbarButtonLocalization(existing);
        updateToolbarBadge();
        return;
    }

    existing?.remove();

    const btn = document.createElement("div");
    btn.id = TOOLBAR_BTN_ID;
    btn.className = "ma-toolbar-btn";
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    updateToolbarButtonLocalization(btn);
    btn.innerHTML = `${ARCHIVE_BOX_SVG}<span class="ma-toolbar-badge" style="display:none">0</span>`;

    const onOpen = ev => {
        ev.preventDefault();
        ev.stopPropagation();
        toggleArchiveModal();
    };
    btn.addEventListener("click", onOpen);
    btn.addEventListener("keydown", ev => {
        if (ev.key === "Enter" || ev.key === " ") onOpen(ev);
    });

    toolbar.insertBefore(btn, toolbar.firstChild);
    updateToolbarBadge();
}

function removeToolbarButton() {
    if (typeof document === "undefined") return;
    document.getElementById(TOOLBAR_BTN_ID)?.remove();
}

// ---------- Archive Viewer Modal (Pure DOM Overlay, zero fragile Discord Modal deps) ----------

let modalFilterScope = "all"; // all | dm | server | pinned
let modalFilterFolder = "all";
let modalSearchQuery = "";
let modalEditingNoteId = null;

function isArchiveModalOpen() {
    return typeof document !== "undefined" && Boolean(document.getElementById(MODAL_ID));
}

function closeArchiveModal() {
    if (typeof document === "undefined") return;
    modalEditingNoteId = null;
    document.getElementById(MODAL_ID)?.remove();
}

function toggleArchiveModal() {
    if (isArchiveModalOpen()) closeArchiveModal();
    else openArchiveModal();
}

function collectAvailableFolders() {
    const set = new Set(DEFAULT_FOLDERS);
    for (const item of archiveItems) {
        if (item.folder) set.add(item.folder);
    }
    return Array.from(set);
}

function filterArchiveItems() {
    const q = modalSearchQuery.trim().toLowerCase();
    const list = archiveItems.filter(item => {
        if (modalFilterScope === "dm" && !item.isDm) return false;
        if (modalFilterScope === "server" && item.isDm) return false;
        if (modalFilterScope === "pinned" && !item.pinned) return false;
        if (modalFilterFolder !== "all" && (item.folder || DEFAULT_FOLDERS[0]) !== modalFilterFolder) return false;

        if (q) {
            const hay = [
                item.content,
                item.authorName,
                item.authorUsername,
                item.channelLabel,
                item.guildName,
                item.note,
                item.folder,
                getFolderDisplayName(item.folder),
                ...(item.attachments || []).map(a => a.filename),
                ...(item.embedsSummary || []).map(e => `${e.title} ${e.description}`)
            ].join(" ").toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    return list.sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        return (b.archivedAt || 0) - (a.archivedAt || 0);
    });
}

async function copyTextSafe(text) {
    try {
        if (navigator?.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            showSafeToast(t("copiedToast"), "SUCCESS");
            return;
        }
    } catch {}
    showSafeToast(t("copyFailToast"), "FAILURE");
}

function exportArchiveJson() {
    try {
        const blob = new Blob([JSON.stringify(archiveItems, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `iMACord-MessageArchive-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showSafeToast(t("exportedToast"), "SUCCESS");
    } catch {
        showSafeToast(t("exportFailToast"), "FAILURE");
    }
}

async function importArchiveJsonFile(file) {
    if (!file) return;
    try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) throw new Error("Invalid archive format");
        await ensureArchiveLoaded();
        let added = 0;
        for (const item of parsed) {
            if (!item || !item.id || !item.channelId) continue;
            const id = String(item.id);
            if (!archiveById.has(id)) {
                archiveItems.push({ ...item, id, channelId: String(item.channelId) });
                added++;
            }
        }
        await persistArchive();
        showSafeToast(t("importedToast", { count: added }), "SUCCESS");
    } catch {
        showSafeToast(t("importFailToast"), "FAILURE");
    }
}

function renderArchiveModalContent() {
    const modal = document.getElementById(MODAL_ID);
    if (!modal) return;

    const dir = getTextDirection();
    const dialogEl = modal.querySelector(".ma-modal");
    if (dialogEl) {
        dialogEl.setAttribute("dir", dir);
        dialogEl.setAttribute("aria-label", t("toolbarLabel"));
    }

    const titleEl = modal.querySelector(".ma-modal-title");
    if (titleEl) titleEl.textContent = t("modalTitle");

    const exportBtn = modal.querySelector(".ma-export-btn");
    if (exportBtn) {
        exportBtn.textContent = t("exportShort");
        exportBtn.title = t("exportTitle");
    }

    const closeBtn = modal.querySelector(".ma-close-btn");
    if (closeBtn) closeBtn.setAttribute("aria-label", t("closeLabel"));

    const searchInp = modal.querySelector(".ma-search-input");
    if (searchInp) searchInp.setAttribute("placeholder", t("searchPlaceholder"));

    const bodyEl = modal.querySelector(".ma-modal-body");
    const countEl = modal.querySelector(".ma-modal-count");
    const tabsEl = modal.querySelector(".ma-modal-tabs");
    const folderSelect = modal.querySelector(".ma-folder-filter");
    if (!bodyEl) return;

    const dmCount = archiveItems.filter(x => x.isDm).length;
    const serverCount = archiveItems.length - dmCount;
    const pinnedCount = archiveItems.filter(x => x.pinned).length;

    if (countEl) {
        countEl.textContent = t("modalSummary", { total: archiveItems.length, dm: dmCount, srv: serverCount });
    }

    if (tabsEl) {
        const scopes = [
            { id: "all", label: t("tabAll", { count: archiveItems.length }) },
            { id: "dm", label: t("tabDm", { count: dmCount }) },
            { id: "server", label: t("tabServer", { count: serverCount }) },
            { id: "pinned", label: t("tabPinned", { count: pinnedCount }) }
        ];
        tabsEl.innerHTML = scopes.map(sc =>
            `<button type="button" class="ma-tab-btn ${modalFilterScope === sc.id ? "active" : ""}" data-scope="${sc.id}">${escapeHtml(sc.label)}</button>`
        ).join("");
        tabsEl.querySelectorAll(".ma-tab-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                modalFilterScope = btn.dataset.scope || "all";
                renderArchiveModalContent();
            });
        });
    }

    if (folderSelect) {
        const folders = collectAvailableFolders();
        const prev = modalFilterFolder;
        folderSelect.innerHTML = `<option value="all">${escapeHtml(t("allFolders"))}</option>` +
            folders.map(f => `<option value="${escapeHtml(f)}">${escapeHtml(getFolderDisplayName(f))}</option>`).join("");
        folderSelect.value = folders.includes(prev) ? prev : "all";
    }

    const filtered = filterArchiveItems();
    if (!filtered.length) {
        bodyEl.innerHTML = `
            <div class="ma-empty">
                <div style="font-size:32px;margin-bottom:8px;">📦</div>
                <div style="font-weight:700;font-size:15px;margin-bottom:6px;">${escapeHtml(archiveItems.length ? t("emptyNoMatch") : t("emptyTitle"))}</div>
                <div class="ma-muted">${escapeHtml(t("emptyHint"))}</div>
            </div>
        `;
        return;
    }

    const folders = collectAvailableFolders();
    bodyEl.innerHTML = filtered.map(item => {
        const avatarHtml = isSafeHttpUrl(item.authorAvatar)
            ? `<img class="ma-avatar" src="${escapeHtml(item.authorAvatar)}" alt="" />`
            : `<div class="ma-avatar ma-avatar-fallback">${escapeHtml((item.authorName || "?").slice(0, 1))}</div>`;

        const scopeText = getItemScopeText(item);
        const scopeBadge = item.isDm
            ? `<span class="ma-pill ma-pill-dm">💬 ${escapeHtml(scopeText)}</span>`
            : `<span class="ma-pill ma-pill-srv">🏠 ${escapeHtml(scopeText)}</span>`;

        const safeAtts = (item.attachments || []).filter(att => isSafeHttpUrl(att.url));
        const attHtml = safeAtts.length
            ? `<div class="ma-att-row">${safeAtts.map(att =>
                `<a class="ma-att-chip" href="${escapeHtml(att.url)}" target="_blank" rel="noreferrer">📎 ${escapeHtml(att.filename)}${att.size ? ` (${formatBytes(att.size)})` : ""}</a>`
            ).join("")}</div>`
            : "";

        const embedHtml = (!item.content && (item.embedsSummary || []).length)
            ? `<div class="ma-embed-preview">${item.embedsSummary.map(e =>
                `<div>${e.title ? `<strong>${escapeHtml(e.title)}</strong> ` : ""}${escapeHtml(e.description || e.url)}</div>`
            ).join("")}</div>`
            : "";

        const isEditingNote = modalEditingNoteId === item.id;
        const noteHtml = isEditingNote
            ? `<div class="ma-note-edit" data-id="${escapeHtml(item.id)}">
                    <input type="text" class="ma-input ma-note-input" placeholder="${escapeHtml(t("notePlaceholder"))}" value="${escapeHtml(item.note || "")}" />
                    <button type="button" class="ma-btn ma-btn-primary ma-note-save">${escapeHtml(t("save"))}</button>
                    <button type="button" class="ma-btn ma-note-cancel">${escapeHtml(t("cancel"))}</button>
               </div>`
            : (item.note
                ? `<div class="ma-note-box">📝 ${escapeHtml(item.note)}</div>`
                : "");

        const folderOptionsHtml = folders.map(f =>
            `<option value="${escapeHtml(f)}" ${(item.folder || DEFAULT_FOLDERS[0]) === f ? "selected" : ""}>${escapeHtml(getFolderDisplayName(f))}</option>`
        ).join("");

        return `
            <div class="ma-item-card ${item.pinned ? "is-pinned" : ""}" data-id="${escapeHtml(item.id)}">
                <div class="ma-item-head">
                    <div class="ma-author-wrap">
                        ${avatarHtml}
                        <div>
                            <div class="ma-author-name">${escapeHtml(item.authorName)}${item.authorUsername ? ` <span class="ma-muted">@${escapeHtml(item.authorUsername)}</span>` : ""}</div>
                            <div class="ma-meta-row">${scopeBadge}<span class="ma-muted">${escapeHtml(formatDateTime(item.timestamp))}</span></div>
                        </div>
                    </div>
                    <select class="ma-select ma-item-folder" title="${escapeHtml(t("folderTitle"))}">${folderOptionsHtml}</select>
                </div>
                ${item.content ? `<div class="ma-msg-text">${escapeHtml(item.content)}</div>` : `<div class="ma-muted" style="font-style:italic;">${escapeHtml(t("noTextMsg"))}</div>`}
                ${attHtml}
                ${embedHtml}
                ${noteHtml}
                <div class="ma-item-actions">
                    <button type="button" class="ma-btn ma-btn-primary ma-act-jump">${escapeHtml(t("jumpBtn"))}</button>
                    <button type="button" class="ma-btn ma-act-copy">${escapeHtml(t("copyBtn"))}</button>
                    <button type="button" class="ma-btn ma-act-note">${escapeHtml(t("noteBtn"))}</button>
                    <button type="button" class="ma-btn ${item.pinned ? "ma-btn-gold" : ""} ma-act-pin">${escapeHtml(item.pinned ? t("pinnedBtn") : t("pinBtn"))}</button>
                    <button type="button" class="ma-btn ma-btn-danger ma-act-del">${escapeHtml(t("deleteBtn"))}</button>
                </div>
            </div>
        `;
    }).join("");

    bodyEl.querySelectorAll(".ma-item-card").forEach(card => {
        const id = card.dataset.id;
        const item = archiveById.get(id);
        if (!item) return;

        card.querySelector(".ma-act-jump")?.addEventListener("click", () => jumpToArchivedMessage(item));
        card.querySelector(".ma-act-copy")?.addEventListener("click", () => {
            const text = item.content || (item.attachments || []).map(a => a.url).join("\n") || "";
            copyTextSafe(text);
        });
        card.querySelector(".ma-act-pin")?.addEventListener("click", () => updateArchiveItem(id, { pinned: !item.pinned }));
        card.querySelector(".ma-act-del")?.addEventListener("click", () => removeArchiveItem(id));
        card.querySelector(".ma-act-note")?.addEventListener("click", () => {
            modalEditingNoteId = modalEditingNoteId === id ? null : id;
            renderArchiveModalContent();
            const edits = bodyEl.querySelectorAll(".ma-note-edit");
            for (const ed of edits) {
                if (ed.dataset?.id === id) {
                    ed.querySelector(".ma-note-input")?.focus();
                    break;
                }
            }
        });
        card.querySelector(".ma-item-folder")?.addEventListener("change", ev => {
            updateArchiveItem(id, { folder: ev.target.value || DEFAULT_FOLDERS[0] });
        });
        card.querySelector(".ma-note-save")?.addEventListener("click", () => {
            const inp = card.querySelector(".ma-note-input");
            modalEditingNoteId = null;
            updateArchiveItem(id, { note: String(inp?.value || "").trim() });
        });
        card.querySelector(".ma-note-cancel")?.addEventListener("click", () => {
            modalEditingNoteId = null;
            renderArchiveModalContent();
        });
        card.querySelector(".ma-note-input")?.addEventListener("keydown", ev => {
            if (ev.key === "Enter") {
                modalEditingNoteId = null;
                updateArchiveItem(id, { note: String(ev.target.value || "").trim() });
            } else if (ev.key === "Escape") {
                ev.stopPropagation();
                modalEditingNoteId = null;
                renderArchiveModalContent();
            }
        });
    });
}

async function openArchiveModal() {
    if (typeof document === "undefined") return;
    await ensureArchiveLoaded();

    closeArchiveModal();
    injectPluginStyles();

    const backdrop = document.createElement("div");
    backdrop.id = MODAL_ID;
    backdrop.className = "ma-backdrop";
    backdrop.innerHTML = `
        <div class="ma-modal" dir="${getTextDirection()}" role="dialog" aria-modal="true" aria-label="${escapeHtml(t("toolbarLabel"))}">
            <div class="ma-modal-header">
                <div>
                    <div class="ma-modal-title">${escapeHtml(t("modalTitle"))}</div>
                    <div class="ma-muted ma-modal-count"></div>
                </div>
                <div class="ma-header-actions">
                    <button type="button" class="ma-btn ma-export-btn" title="${escapeHtml(t("exportTitle"))}">${escapeHtml(t("exportShort"))}</button>
                    <button type="button" class="ma-btn ma-close-btn" aria-label="${escapeHtml(t("closeLabel"))}">✕</button>
                </div>
            </div>
            <div class="ma-modal-controls">
                <input type="text" class="ma-input ma-search-input" placeholder="${escapeHtml(t("searchPlaceholder"))}" value="${escapeHtml(modalSearchQuery)}" />
                <select class="ma-select ma-folder-filter"></select>
            </div>
            <div class="ma-modal-tabs"></div>
            <div class="ma-modal-body"></div>
        </div>
    `;

    backdrop.addEventListener("click", ev => {
        if (ev.target === backdrop) closeArchiveModal();
    });
    backdrop.querySelector(".ma-close-btn")?.addEventListener("click", closeArchiveModal);
    backdrop.querySelector(".ma-export-btn")?.addEventListener("click", exportArchiveJson);

    const searchInp = backdrop.querySelector(".ma-search-input");
    searchInp?.addEventListener("input", ev => {
        modalSearchQuery = ev.target.value || "";
        renderArchiveModalContent();
    });

    const folderSel = backdrop.querySelector(".ma-folder-filter");
    folderSel?.addEventListener("change", ev => {
        modalFilterFolder = ev.target.value || "all";
        renderArchiveModalContent();
    });

    document.body.appendChild(backdrop);
    renderArchiveModalContent();
    searchInp?.focus();
}

// ---------- Keyboard Shortcut (Alt + A) ----------

function onGlobalKeyDown(ev) {
    if (!pluginRunning) return;
    if (ev.key === "Escape" && isArchiveModalOpen()) {
        ev.preventDefault();
        ev.stopPropagation();
        closeArchiveModal();
        return;
    }
    if (!settings.store.enableShortcut) return;
    if (ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && String(ev.key || "").toLowerCase() === "a") {
        const tag = ev.target?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || ev.target?.isContentEditable) return;
        ev.preventDefault();
        ev.stopPropagation();
        toggleArchiveModal();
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
        .${HOVER_BTN_CLASS}.is-archived {
            color: #38bdf8;
        }
        .ma-toolbar-btn {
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
        .ma-toolbar-btn:hover {
            color: var(--interactive-hover, #ffffff);
            background: var(--background-modifier-hover, rgba(255,255,255,0.08));
        }
        .ma-toolbar-badge {
            position: absolute;
            top: 1px;
            right: 0;
            min-width: 15px;
            height: 15px;
            padding: 0 4px;
            border-radius: 999px;
            background: #0284c7;
            color: #ffffff;
            font-size: 10px;
            font-weight: 700;
            align-items: center;
            justify-content: center;
            line-height: 1;
            pointer-events: none;
        }
        .ma-backdrop {
            position: fixed;
            inset: 0;
            z-index: 99990;
            background: rgba(0, 0, 0, 0.72);
            backdrop-filter: blur(4px);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .ma-modal {
            width: min(760px, 95vw);
            max-height: 85vh;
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
        .ma-modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 16px 18px;
            background: var(--background-secondary, #2b2d31);
            border-bottom: 1px solid rgba(255,255,255,0.08);
        }
        .ma-modal-title {
            font-size: 16px;
            font-weight: 800;
            color: #ffffff;
        }
        .ma-header-actions {
            display: flex;
            gap: 8px;
            align-items: center;
        }
        .ma-modal-controls {
            display: flex;
            gap: 10px;
            padding: 12px 18px 8px;
            flex-wrap: wrap;
        }
        .ma-search-input {
            flex: 1;
            min-width: 220px;
        }
        .ma-modal-tabs {
            display: flex;
            gap: 8px;
            padding: 4px 18px 12px;
            flex-wrap: wrap;
            border-bottom: 1px solid rgba(255,255,255,0.07);
        }
        .ma-tab-btn {
            border: 1px solid rgba(255,255,255,0.1);
            background: var(--background-secondary, #2b2d31);
            color: var(--text-normal, #dbdee1);
            padding: 6px 12px;
            border-radius: 999px;
            cursor: pointer;
            font-size: 12px;
            font-weight: 600;
        }
        .ma-tab-btn.active {
            background: rgba(56, 189, 248, 0.22);
            border-color: #38bdf8;
            color: #e0f2fe;
        }
        .ma-modal-body {
            flex: 1;
            overflow-y: auto;
            padding: 14px 18px 18px;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        .ma-item-card {
            background: var(--background-secondary, #2b2d31);
            border: 1px solid rgba(255,255,255,0.08);
            border-radius: 10px;
            padding: 12px 14px;
            display: flex;
            flex-direction: column;
            gap: 9px;
        }
        .ma-item-card.is-pinned {
            border-color: rgba(250, 204, 21, 0.45);
            background: linear-gradient(135deg, rgba(250, 204, 21, 0.08), var(--background-secondary, #2b2d31));
        }
        .ma-item-head {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 10px;
        }
        .ma-author-wrap {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .ma-avatar {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            object-fit: cover;
            flex-shrink: 0;
        }
        .ma-avatar-fallback {
            background: #0284c7;
            color: #ffffff;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
        }
        .ma-author-name {
            font-weight: 700;
            color: #ffffff;
            font-size: 13px;
        }
        .ma-meta-row {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            margin-top: 2px;
        }
        .ma-pill {
            display: inline-flex;
            align-items: center;
            padding: 2px 8px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 600;
        }
        .ma-pill-dm {
            background: rgba(56, 189, 248, 0.16);
            color: #7dd3fc;
        }
        .ma-pill-srv {
            background: rgba(168, 85, 247, 0.18);
            color: #d8b4fe;
        }
        .ma-msg-text {
            white-space: pre-wrap;
            word-break: break-word;
            unicode-bidi: plaintext;
            line-height: 1.55;
            font-size: 13.5px;
            color: var(--text-normal, #f2f3f5);
            background: var(--background-tertiary, #1e1f22);
            padding: 9px 11px;
            border-radius: 8px;
        }
        .ma-att-row {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
        }
        .ma-att-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 4px 9px;
            border-radius: 6px;
            background: var(--background-tertiary, #1e1f22);
            color: #7dd3fc;
            text-decoration: none;
            font-size: 12px;
            border: 1px solid rgba(56, 189, 248, 0.25);
        }
        .ma-embed-preview {
            font-size: 12px;
            color: var(--text-muted, #b5bac1);
            border-inline-start: 3px solid #38bdf8;
            padding-inline-start: 8px;
        }
        .ma-note-box {
            font-size: 12px;
            color: #fde68a;
            background: rgba(245, 158, 11, 0.12);
            border: 1px solid rgba(245, 158, 11, 0.3);
            padding: 6px 9px;
            border-radius: 6px;
        }
        .ma-note-edit {
            display: flex;
            gap: 6px;
            align-items: center;
        }
        .ma-note-input { flex: 1; }
        .ma-item-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 7px;
        }
        .ma-empty {
            text-align: center;
            padding: 36px 20px;
            color: var(--text-normal, #dcddde);
        }
        .ma-muted {
            font-size: 12px;
            color: var(--text-muted, #949ba4);
        }
        .ma-input, .ma-select {
            background: var(--background-tertiary, #1e1f22);
            border: 1px solid rgba(255,255,255,0.12);
            color: var(--text-normal, #ffffff);
            border-radius: 7px;
            padding: 7px 10px;
            font-size: 13px;
            outline: none;
        }
        .ma-input:focus, .ma-select:focus { border-color: #38bdf8; }
        .ma-btn {
            border: 1px solid rgba(255,255,255,0.1);
            background: var(--button-secondary-background, #383a40);
            color: var(--text-normal, #ffffff);
            padding: 6px 11px;
            border-radius: 7px;
            cursor: pointer;
            font-size: 12px;
            font-weight: 600;
        }
        .ma-btn:hover { opacity: 0.92; }
        .ma-btn-primary {
            background: #0284c7;
            border-color: #38bdf8;
            color: #ffffff;
        }
        .ma-btn-gold {
            background: rgba(250, 204, 21, 0.2);
            border-color: rgba(250, 204, 21, 0.45);
            color: #fef08a;
        }
        .ma-btn-danger {
            background: rgba(239, 68, 68, 0.18);
            border-color: rgba(239, 68, 68, 0.35);
            color: #fca5a5;
        }
        .ma-settings-root {
            text-align: start;
            display: flex;
            flex-direction: column;
            gap: 12px;
            color: var(--text-normal, #dcddde);
            font-size: 13px;
        }
        .ma-settings-card {
            background: var(--background-secondary, #2b2d31);
            border: 1px solid rgba(255,255,255,0.08);
            border-radius: 10px;
            padding: 14px;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        .ma-toggle {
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

function MessageArchiveSettingsPanel() {
    const R = getReactRef();
    const c = getCommonRef();
    const useStateFn = R?.useState || c.useState;
    const useEffectFn = R?.useEffect || c.useEffect;
    const useRefFn = R?.useRef || c.useRef;

    const s = settings.use([
        "language",
        "showHoverButton",
        "showToolbarButton",
        "enableShortcut",
        "showToastOnSave",
        "defaultFolder"
    ]) || settings.store;

    if (!R || typeof R.createElement !== "function" || !useStateFn || !useEffectFn || !useRefFn) {
        return null;
    }

    const [, setTick] = useStateFn(0);
    const [confirmClear, setConfirmClear] = useStateFn(false);
    const importRef = useRefFn(null);

    useEffectFn(() => {
        injectPluginStyles();
        ensureArchiveLoaded();
        const unsub = subscribeUi(() => setTick(v => v + 1));
        return () => {
            unsub();
            if (!pluginRunning) removePluginStyles();
        };
    }, []);

    const h = R.createElement;
    const dmCount = archiveItems.filter(x => x.isDm).length;
    const srvCount = archiveItems.length - dmCount;
    const detectedLangCode = normalizeLanguageCode(detectDiscordLocale()) || "en";
    const detectedLangName = getLanguageNativeName(detectedLangCode);
    const dir = getTextDirection();

    return h("div", { className: "ma-settings-root", dir },
        h("div", { className: "ma-settings-card" },
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("div", null,
                    h("div", { style: { fontWeight: 700, fontSize: "14px", color: "#fff" } }, t("settingsTitle")),
                    h("div", { className: "ma-muted" }, t("settingsSavedSummary", { total: archiveItems.length, dm: dmCount, srv: srvCount }))
                ),
                h("button", {
                    type: "button",
                    className: "ma-btn ma-btn-primary",
                    onClick: () => openArchiveModal()
                }, t("openArchiveNow"))
            ),
            h("div", { className: "ma-muted" }, t("howToSaveTip"))
        ),
        h("div", { className: "ma-settings-card" },
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("span", null, t("languageLabel")),
                h("select", {
                    className: "ma-select",
                    value: s.language || "auto",
                    onChange: e => {
                        settings.store.language = e.target.value || "auto";
                        refreshLocalizedUi();
                    }
                },
                    h("option", { key: "auto", value: "auto" }, t("languageAutoOption", { lang: detectedLangName })),
                    SUPPORTED_LANGUAGES.map(l => h("option", { key: l.code, value: l.code }, l.nativeName))
                )
            ),
            h("label", { className: "ma-toggle" },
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
            h("label", { className: "ma-toggle" },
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
            h("label", { className: "ma-toggle" },
                h("span", null, t("shortcutToggle")),
                h("input", {
                    type: "checkbox",
                    checked: Boolean(s.enableShortcut),
                    onChange: e => { settings.store.enableShortcut = e.target.checked; }
                })
            ),
            h("label", { className: "ma-toggle" },
                h("span", null, t("toastToggle")),
                h("input", {
                    type: "checkbox",
                    checked: Boolean(s.showToastOnSave),
                    onChange: e => { settings.store.showToastOnSave = e.target.checked; }
                })
            ),
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("span", null, t("defaultFolderLabel")),
                h("select", {
                    className: "ma-select",
                    value: s.defaultFolder || DEFAULT_FOLDERS[0],
                    onChange: e => { settings.store.defaultFolder = e.target.value; }
                }, DEFAULT_FOLDERS.map(f => h("option", { key: f, value: f }, getFolderDisplayName(f))))
            )
        ),
        h("div", { className: "ma-settings-card" },
            h("input", {
                ref: importRef,
                type: "file",
                accept: ".json,application/json",
                style: { display: "none" },
                onChange: async e => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    await importArchiveJsonFile(file);
                }
            }),
            h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
                h("button", {
                    type: "button",
                    className: "ma-btn",
                    onClick: exportArchiveJson
                }, t("exportBtn")),
                h("button", {
                    type: "button",
                    className: "ma-btn",
                    onClick: () => importRef.current?.click()
                }, t("importBtn")),
                confirmClear
                    ? h("button", {
                        type: "button",
                        className: "ma-btn ma-btn-danger",
                        onClick: async () => {
                            archiveItems = [];
                            await persistArchive();
                            setConfirmClear(false);
                            showSafeToast(t("clearedToast"), "MESSAGE");
                        }
                    }, t("clearConfirmBtn"))
                    : h("button", {
                        type: "button",
                        className: "ma-btn ma-btn-danger",
                        disabled: archiveItems.length === 0,
                        onClick: () => setConfirmClear(true)
                    }, t("clearAllBtn"))
            )
        )
    );
}

function renderMessageArchiveSettingsPanel() {
    const R = getReactRef();
    if (!R || typeof R.createElement !== "function") return null;
    return R.createElement(MessageArchiveSettingsPanel, null);
}

const settings = definePluginSettings({
    panel: {
        type: OptionType.COMPONENT,
        description: "MessageArchive settings",
        component: renderMessageArchiveSettingsPanel
    },
    language: {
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
    enableShortcut: {
        type: OptionType.CUSTOM,
        default: true
    },
    showToastOnSave: {
        type: OptionType.CUSTOM,
        default: true
    },
    defaultFolder: {
        type: OptionType.CUSTOM,
        default: "عام"
    }
});

// ---------- Message Context Menu Patch (Always available via ContextMenuAPI) ----------

function messageContextPatch(children, ctx) {
    try {
        const message = ctx && ctx.message;
        if (!message || !message.id || !Array.isArray(children)) return;
        const c = getCommonRef();
        const R = getReactRef();
        const Menu = c.Menu;
        if (!R || !Menu || !Menu.MenuGroup || !Menu.MenuItem) return;

        const already = isMessageArchived(message.id);
        children.push(
            R.createElement(
                Menu.MenuGroup,
                null,
                R.createElement(Menu.MenuItem, {
                    id: "ma-archive-toggle-msg",
                    label: already ? t("ctxRemove") : t("ctxSave"),
                    action: () => {
                        const msgEl = typeof document !== "undefined"
                            ? document.getElementById(`chat-messages-${message.channel_id}-${message.id}`)
                            : null;
                        toggleArchiveMessage(message, msgEl);
                    }
                })
            )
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
        lastActiveLocaleKey = `${settings.store.language || "auto"}:${detectDiscordLocale()}`;
        injectPluginStyles();

        if (typeof document !== "undefined") {
            document.addEventListener("mouseover", onDocumentMouseOver, true);
        }
        if (typeof window !== "undefined") {
            window.addEventListener("keydown", onGlobalKeyDown, true);
        }

        const syncLocaleIfNeeded = () => {
            if (!pluginRunning) return;
            const nextKey = `${settings.store.language || "auto"}:${detectDiscordLocale()}`;
            if (nextKey !== lastActiveLocaleKey) {
                lastActiveLocaleKey = nextKey;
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
            const onNav = () => setTimeout(ensureToolbarButton, 120);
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
            syncLocaleIfNeeded();
        }, 1800);

        ensureArchiveLoaded().then(() => {
            if (!pluginRunning) return;
            updateToolbarBadge();
            refreshAllVisibleHoverButtons();
            notifyUi();
        }).catch(() => {});
    },

    stop() {
        pluginRunning = false;
        archiveLoaded = false;
        lastHoveredMsgId = "";
        lastActiveLocaleKey = "";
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
        while (fluxUnsubs.length) {
            try { fluxUnsubs.pop()(); } catch {}
        }
        if (typeof document !== "undefined") {
            document.removeEventListener("mouseover", onDocumentMouseOver, true);
        }
        if (typeof window !== "undefined") {
            window.removeEventListener("keydown", onGlobalKeyDown, true);
        }
        closeArchiveModal();
        removeToolbarButton();
        removeAllHoverButtons();
        removePluginStyles();
        uiSubscribers.clear();
    }
});
