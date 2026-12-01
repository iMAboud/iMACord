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
let fluxUnsubs = [];
const uiSubscribers = new Set();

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
        return d.toLocaleString("ar-SA", {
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
    let guildName = isDm ? "الخاص والأصدقاء (DM)" : "سيرفر";
    let dmUserId = "";

    if (isDm && channel) {
        const recipients = Array.isArray(channel.recipients) ? channel.recipients : [];
        const rawRecipients = Array.isArray(channel.rawRecipients) ? channel.rawRecipients : [];
        if (channel.type === 3 || recipients.length > 1 || rawRecipients.length > 1) {
            channelLabel = channel.name || rawRecipients.map(r => r.global_name || r.username).filter(Boolean).join("، ") || "مجموعة خاصة";
        } else {
            const uid = String(recipients[0] || rawRecipients[0]?.id || "");
            dmUserId = uid;
            const userObj = (uid && UserStore?.getUser?.(uid)) || rawRecipients[0] || null;
            const nick = uid && RelationshipStore?.getNickname?.(uid);
            const display = nick || userObj?.globalName || userObj?.global_name || userObj?.username || channel.name || "محادثة خاصة";
            channelLabel = `مع ${display}`;
        }
    } else if (channel) {
        channelLabel = `#${channel.name || channelId}`;
        const guild = guildId ? GuildStore?.getGuild?.(guildId) : null;
        if (guild && guild.name) {
            guildName = guild.name;
        }
    }

    return { guildId, isDm, channelLabel, guildName, dmUserId };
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
        friendNick || rawAuthor.globalName || rawAuthor.global_name || rawAuthor.username || "مستخدم"
    );

    const attachments = Array.isArray(message.attachments)
        ? message.attachments.map(att => ({
            id: String(att.id || ""),
            filename: String(att.filename || "ملف مرفق"),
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
        authorId,
        authorName,
        authorUsername: String(rawAuthor.username || ""),
        authorAvatar: resolveAuthorAvatarUrl(rawAuthor, info.guildId),
        content: String(message.content || ""),
        attachments,
        embedsSummary,
        timestamp: rawTimestamp || new Date().toISOString(),
        archivedAt: Date.now(),
        folder: String(folderOverride || settings.store.defaultFolder || "عام"),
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
    const authorName = usernameEl ? String(usernameEl.textContent || "").trim() : "مستخدم";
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
            showSafeToast("تمت إزالة الرسالة من الأرشيف.", "MESSAGE");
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
        showSafeToast(`📥 تم حفظ الرسالة في الأرشيف (${entry.folder})`, "SUCCESS");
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
        showSafeToast("تعذر الانتقال إلى الرسالة — قد تكون القناة غير متاحة.", "FAILURE");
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
    btn.setAttribute("aria-label", archived ? "إزالة من الأرشيف" : "حفظ في الأرشيف");
    btn.title = archived ? "محفوظة في الأرشيف — اضغط للإزالة" : "حفظ في الأرشيف";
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
        updateToolbarBadge();
        return;
    }

    existing?.remove();

    const btn = document.createElement("div");
    btn.id = TOOLBAR_BTN_ID;
    btn.className = "ma-toolbar-btn";
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    btn.setAttribute("aria-label", "أرشيف الرسائل");
    btn.title = "أرشيف الرسائل (Alt + A)";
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
        if (modalFilterFolder !== "all" && (item.folder || "عام") !== modalFilterFolder) return false;

        if (q) {
            const hay = [
                item.content,
                item.authorName,
                item.authorUsername,
                item.channelLabel,
                item.guildName,
                item.note,
                item.folder,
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
            showSafeToast("📋 تم نسخ نص الرسالة.", "SUCCESS");
            return;
        }
    } catch {}
    showSafeToast("تعذر النسخ التلقائي للحافظة.", "FAILURE");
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
        showSafeToast("تم تصدير نسخة احتياطية من الأرشيف.", "SUCCESS");
    } catch {
        showSafeToast("تعذر تصدير الملف.", "FAILURE");
    }
}

async function importArchiveJsonFile(file) {
    if (!file) return;
    try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) throw new Error("صيغة ملف غير صالحة");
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
        showSafeToast(`تم استيراد ${added} رسالة جديدة للأرشيف.`, "SUCCESS");
    } catch {
        showSafeToast("فشل استيراد الملف — تأكد أنه ملف JSON صحيح للأرشيف.", "FAILURE");
    }
}

function renderArchiveModalContent() {
    const modal = document.getElementById(MODAL_ID);
    if (!modal) return;

    const bodyEl = modal.querySelector(".ma-modal-body");
    const countEl = modal.querySelector(".ma-modal-count");
    const tabsEl = modal.querySelector(".ma-modal-tabs");
    const folderSelect = modal.querySelector(".ma-folder-filter");
    if (!bodyEl) return;

    const dmCount = archiveItems.filter(x => x.isDm).length;
    const serverCount = archiveItems.length - dmCount;
    const pinnedCount = archiveItems.filter(x => x.pinned).length;

    if (countEl) {
        countEl.textContent = `إجمالي: ${archiveItems.length} • خاص: ${dmCount} • سيرفرات: ${serverCount}`;
    }

    if (tabsEl) {
        const scopes = [
            { id: "all", label: `الكل (${archiveItems.length})` },
            { id: "dm", label: `💬 الخاص والأصدقاء (${dmCount})` },
            { id: "server", label: `🏠 السيرفرات (${serverCount})` },
            { id: "pinned", label: `⭐ المثبّتة (${pinnedCount})` }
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
        folderSelect.innerHTML = `<option value="all">كل التصنيفات</option>` +
            folders.map(f => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join("");
        folderSelect.value = folders.includes(prev) ? prev : "all";
    }

    const filtered = filterArchiveItems();
    if (!filtered.length) {
        bodyEl.innerHTML = `
            <div class="ma-empty">
                <div style="font-size:32px;margin-bottom:8px;">📦</div>
                <div style="font-weight:700;font-size:15px;margin-bottom:6px;">${archiveItems.length ? "لا توجد رسائل تطابق البحث أو الفلتر" : "الأرشيف فارغ حالياً"}</div>
                <div class="ma-muted">مرّر الماوس على أي رسالة (في الخاص أو السيرفر) واضغط أيقونة الحفظ 🔖 أو كلك يمين ← «حفظ في الأرشيف».</div>
            </div>
        `;
        return;
    }

    const folders = collectAvailableFolders();
    bodyEl.innerHTML = filtered.map(item => {
        const avatarHtml = isSafeHttpUrl(item.authorAvatar)
            ? `<img class="ma-avatar" src="${escapeHtml(item.authorAvatar)}" alt="" />`
            : `<div class="ma-avatar ma-avatar-fallback">${escapeHtml((item.authorName || "?").slice(0, 1))}</div>`;

        const scopeBadge = item.isDm
            ? `<span class="ma-pill ma-pill-dm">💬 ${escapeHtml(item.channelLabel)}</span>`
            : `<span class="ma-pill ma-pill-srv">🏠 ${escapeHtml(item.guildName)} • ${escapeHtml(item.channelLabel)}</span>`;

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
                    <input type="text" class="ma-input ma-note-input" placeholder="اكتب ملاحظتك على هذه الرسالة..." value="${escapeHtml(item.note || "")}" />
                    <button type="button" class="ma-btn ma-btn-primary ma-note-save">حفظ</button>
                    <button type="button" class="ma-btn ma-note-cancel">إلغاء</button>
               </div>`
            : (item.note
                ? `<div class="ma-note-box">📝 ${escapeHtml(item.note)}</div>`
                : "");

        const folderOptionsHtml = folders.map(f =>
            `<option value="${escapeHtml(f)}" ${(item.folder || "عام") === f ? "selected" : ""}>${escapeHtml(f)}</option>`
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
                    <select class="ma-select ma-item-folder" title="تصنيف الرسالة">${folderOptionsHtml}</select>
                </div>
                ${item.content ? `<div class="ma-msg-text">${escapeHtml(item.content)}</div>` : `<div class="ma-muted" style="font-style:italic;">(رسالة بدون نص — مرفق أو تضمين)</div>`}
                ${attHtml}
                ${embedHtml}
                ${noteHtml}
                <div class="ma-item-actions">
                    <button type="button" class="ma-btn ma-btn-primary ma-act-jump">↗️ الانتقال للرسالة</button>
                    <button type="button" class="ma-btn ma-act-copy">📋 نسخ</button>
                    <button type="button" class="ma-btn ma-act-note">📝 ملاحظة</button>
                    <button type="button" class="ma-btn ${item.pinned ? "ma-btn-gold" : ""} ma-act-pin">${item.pinned ? "⭐ مثبّتة" : "☆ تثبيت"}</button>
                    <button type="button" class="ma-btn ma-btn-danger ma-act-del">🗑️ حذف</button>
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
            updateArchiveItem(id, { folder: ev.target.value || "عام" });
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
        <div class="ma-modal" role="dialog" aria-modal="true" aria-label="أرشيف الرسائل">
            <div class="ma-modal-header">
                <div>
                    <div class="ma-modal-title">📦 أرشيف الرسائل المهمة</div>
                    <div class="ma-muted ma-modal-count"></div>
                </div>
                <div class="ma-header-actions">
                    <button type="button" class="ma-btn ma-export-btn" title="تصدير نسخة احتياطية JSON">⬇️ تصدير</button>
                    <button type="button" class="ma-btn ma-close-btn" aria-label="إغلاق">✕</button>
                </div>
            </div>
            <div class="ma-modal-controls">
                <input type="text" class="ma-input ma-search-input" placeholder="ابحث في الرسائل، أسماء الأصدقاء، السيرفرات، أو الملاحظات..." value="${escapeHtml(modalSearchQuery)}" />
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
            direction: rtl;
            text-align: right;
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
            border-right: 3px solid #38bdf8;
            padding-right: 8px;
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
            direction: rtl;
            text-align: right;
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

    return h("div", { className: "ma-settings-root" },
        h("div", { className: "ma-settings-card" },
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("div", null,
                    h("div", { style: { fontWeight: 700, fontSize: "14px", color: "#fff" } }, "📦 أرشيف الرسائل"),
                    h("div", { className: "ma-muted" }, `المحفوظة: ${archiveItems.length} رسالة (خاص: ${dmCount} • سيرفرات: ${srvCount})`)
                ),
                h("button", {
                    type: "button",
                    className: "ma-btn ma-btn-primary",
                    onClick: () => openArchiveModal()
                }, "📦 فتح الأرشيف الآن")
            ),
            h("div", { className: "ma-muted" }, "طريقة الحفظ: مرّر الماوس على أي رسالة واضغط أيقونة الحفظ 🔖، أو كلك يمين على الرسالة ← «حفظ في الأرشيف».")
        ),
        h("div", { className: "ma-settings-card" },
            h("label", { className: "ma-toggle" },
                h("span", null, "إظهار زر الأرشفة بضغطة واحدة عند تمرير الماوس على الرسالة"),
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
                h("span", null, "إظهار زر الأرشيف في الشريط العلوي للديسكورد"),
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
                h("span", null, "اختصار الكيبورد (Alt + A) لفتح الأرشيف بسرعة"),
                h("input", {
                    type: "checkbox",
                    checked: Boolean(s.enableShortcut),
                    onChange: e => { settings.store.enableShortcut = e.target.checked; }
                })
            ),
            h("label", { className: "ma-toggle" },
                h("span", null, "إظهار تنبيه عند حفظ أو إزالة رسالة"),
                h("input", {
                    type: "checkbox",
                    checked: Boolean(s.showToastOnSave),
                    onChange: e => { settings.store.showToastOnSave = e.target.checked; }
                })
            ),
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" } },
                h("span", null, "التصنيف الافتراضي للحفظ السريع:"),
                h("select", {
                    className: "ma-select",
                    value: s.defaultFolder || "عام",
                    onChange: e => { settings.store.defaultFolder = e.target.value; }
                }, DEFAULT_FOLDERS.map(f => h("option", { key: f, value: f }, f)))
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
                }, "⬇️ تصدير نسخة احتياطية (JSON)"),
                h("button", {
                    type: "button",
                    className: "ma-btn",
                    onClick: () => importRef.current?.click()
                }, "⬆️ استيراد نسخة احتياطية"),
                confirmClear
                    ? h("button", {
                        type: "button",
                        className: "ma-btn ma-btn-danger",
                        onClick: async () => {
                            archiveItems = [];
                            await persistArchive();
                            setConfirmClear(false);
                            showSafeToast("تم مسح جميع الرسائل من الأرشيف.", "MESSAGE");
                        }
                    }, "⚠️ تأكيد مسح الأرشيف بالكامل")
                    : h("button", {
                        type: "button",
                        className: "ma-btn ma-btn-danger",
                        disabled: archiveItems.length === 0,
                        onClick: () => setConfirmClear(true)
                    }, "🗑️ مسح كل الأرشيف")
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
        description: "إعدادات وإدارة أرشيف الرسائل",
        component: renderMessageArchiveSettingsPanel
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
                    label: already ? "🗑️ إزالة من الأرشيف" : "📦 حفظ في الأرشيف",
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
    description: "أرشيف سريع لحفظ الرسائل المهمة في السيرفرات أو الخاص مع الأصدقاء بضغطة زر والرجوع لها فوراً 📦",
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
        injectPluginStyles();

        if (typeof document !== "undefined") {
            document.addEventListener("mouseover", onDocumentMouseOver, true);
        }
        if (typeof window !== "undefined") {
            window.addEventListener("keydown", onGlobalKeyDown, true);
        }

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
        }

        ensureToolbarButton();
        toolbarPollTimer = setInterval(ensureToolbarButton, 1800);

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
