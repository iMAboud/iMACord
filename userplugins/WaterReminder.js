import definePlugin, { OptionType, StartAt } from "@utils/types";
import { definePluginSettings } from "@api/Settings";

const PLUGIN_NAME = "WaterReminder";
const DATASTORE_KEY = "WaterReminder_customSounds_v1";
const IDB_FALLBACK_NAME = "VencordWaterReminderDB";
const IDB_FALLBACK_STORE = "custom_sounds";
const STYLE_ELEMENT_ID = "vc-water-reminder-style";
const MAX_AUDIO_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_AUDIO_EXTS = new Set(["mp3", "wav", "ogg", "m4a", "aac", "flac", "webm"]);

const BUILTIN_SOUNDS = [
    {
        id: "water_drop",
        name: "💧 قطرة ماء ناعمة",
        subtitle: "نغمة قطرة ماء خفيفة ومريحة",
        durationMs: 280
    },
    {
        id: "aqua_ripple",
        name: "🌊 موج مائي هادئ",
        subtitle: "3 قطرات متتالية بإيقاع هادئ",
        durationMs: 620
    },
    {
        id: "aqua_chime",
        name: "🔔 رنين مائي لطيف",
        subtitle: "نغمة رنين دافئة وواضحة",
        durationMs: 920
    },
    {
        id: "double_drop",
        name: "✨ تنبيه مزدوج",
        subtitle: "نغمتان أوضح إذا كنت تسمع صوتيات",
        durationMs: 520
    }
];

const QUICK_INTERVALS = [15, 30, 45, 60, 90];
const DEFAULT_REMINDER_TITLE = "💧 تذكير شرب الماء";
const DEFAULT_REMINDER_MESSAGE = "حان وقت شرب كوب ماء الآن! صحتك أولاً 💧";

const MESSAGE_PRESETS = [
    "حان وقت شرب كوب ماء الآن! صحتك أولاً 💧",
    "لا تنسى تشرب موية الحين 🥤",
    "وقف شوي وخذ لك رشفة موية 💧✨",
    "تذكير سريع: اشرب كوب ماء 🌊"
];

const DISCORD_NATIVE_SOUNDS = [
    { id: "user_join", name: "🎧 دخول روم صوتي", subtitle: "نفس صوت دخول الروم الصوتي في ديسكورد" },
    { id: "stream_started", name: "🖥️ بدء البث / سكرين شير", subtitle: "نفس صوت تشغيل السكرين شير" },
    { id: "message1", name: "💬 صوت رسالة ديسكورد", subtitle: "نغمة وصول رسالة جديدة" },
    { id: "mention1", name: "🔔 صوت منشن", subtitle: "نغمة التنبيه والمنشن" },
    { id: "success", name: "✨ صوت نجاح", subtitle: "نغمة إتمام هادئة" },
    { id: "discodo", name: "🎵 ديسكودو (Discodo)", subtitle: "نغمة ديسكورد المميزة" },
    { id: "clip_save", name: "📎 حفظ كليب", subtitle: "صوت حفظ اللقطة" },
    { id: "unmute", name: "🎤 فتح المايك", subtitle: "صوت إلغاء الكتم" },
    { id: "user_leave", name: "🚪 خروج من الروم", subtitle: "صوت الخروج من القناة الصوتية" },
    { id: "stream_ended", name: "🛑 إيقاف البث", subtitle: "صوت إنهاء السكرين شير" },
    { id: "reconnect", name: "🔄 إعادة الاتصال", subtitle: "نغمة الرجوع للاتصال" },
    { id: "call_ringing", name: "📞 رنين اتصال", subtitle: "نغمة رنين مكالمة ديسكورد" }
];

const builtinWavCache = new Map();
const uiSubscribers = new Set();

let tickTimer = null;
let nextReminderAt = 0;
let isPaused = false;
let remainingWhenPausedMs = 0;
let activeAudioCleanup = null;
let sharedAudioCtx = null;
let cachedDiscordSoundModule = undefined;
let pluginStarted = false;
let lastTriggerLabel = "";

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

function getStoreSafe(name) {
    const c = getCommonRef();
    if (c && c[name]) return c[name];
    try {
        if (typeof findStore === "function") return findStore(name);
    } catch {}
    try {
        const vc = getVencordRef();
        if (vc.Webpack && typeof vc.Webpack.findStore === "function") {
            return vc.Webpack.findStore(name);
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

function notifyUi() {
    for (const cb of uiSubscribers) {
        try {
            cb();
        } catch {}
    }
}

function subscribeUi(cb) {
    uiSubscribers.add(cb);
    return () => uiSubscribers.delete(cb);
}

function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function ensureTodayCounter() {
    const today = getTodayKey();
    if (settings.store.dailyDate !== today) {
        settings.store.dailyDate = today;
        settings.store.dailyCount = 0;
    }
}

function clampNumber(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
}

function formatCountdown(ms) {
    const safe = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    if (hrs > 0) {
        return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ---------- Synthesized Built-in WAV Sounds (No external links required) ----------

function encodePcmWavDataUri(samples, sampleRate) {
    const numSamples = samples.length;
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    function writeStr(offset, str) {
        for (let i = 0; i < str.length; i++) {
            view.setUint8(offset + i, str.charCodeAt(i));
        }
    }

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, numSamples * 2, true);

    for (let i = 0; i < numSamples; i++) {
        const clamped = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(44 + i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    }

    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunkSize = 8192;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return "data:audio/wav;base64," + btoa(binary);
}

function addDroplet(samples, sampleRate, startSec, durationSec, fStart, fEnd, amp) {
    const startIdx = Math.floor(startSec * sampleRate);
    const len = Math.floor(durationSec * sampleRate);
    let phase = 0;
    for (let i = 0; i < len && startIdx + i < samples.length; i++) {
        const t = i / len;
        const freq = fStart + (fEnd - fStart) * Math.pow(t, 1.35);
        phase += (2 * Math.PI * freq) / sampleRate;
        const attack = Math.min(1, t / 0.08);
        const decay = Math.exp(-t * 5.2);
        samples[startIdx + i] += Math.sin(phase) * attack * decay * amp;
    }
}

function addTone(samples, sampleRate, startSec, durationSec, freq, amp) {
    const startIdx = Math.floor(startSec * sampleRate);
    const len = Math.floor(durationSec * sampleRate);
    for (let i = 0; i < len && startIdx + i < samples.length; i++) {
        const t = i / len;
        const env = Math.min(1, t / 0.04) * Math.exp(-t * 4.5);
        const sec = i / sampleRate;
        const wave = Math.sin(2 * Math.PI * freq * sec) * 0.8 + Math.sin(2 * Math.PI * freq * 2 * sec) * 0.2;
        samples[startIdx + i] += wave * env * amp;
    }
}

function getBuiltinWavDataUri(soundId) {
    if (builtinWavCache.has(soundId)) return builtinWavCache.get(soundId);

    const sampleRate = 22050;
    let samples;

    if (soundId === "aqua_ripple") {
        samples = new Float32Array(Math.floor(sampleRate * 0.65));
        addDroplet(samples, sampleRate, 0.01, 0.14, 460, 1080, 0.52);
        addDroplet(samples, sampleRate, 0.17, 0.14, 580, 1320, 0.58);
        addDroplet(samples, sampleRate, 0.34, 0.18, 720, 1580, 0.50);
    } else if (soundId === "aqua_chime") {
        samples = new Float32Array(Math.floor(sampleRate * 0.95));
        addTone(samples, sampleRate, 0.01, 0.45, 523.25, 0.38);
        addTone(samples, sampleRate, 0.13, 0.48, 659.25, 0.36);
        addTone(samples, sampleRate, 0.25, 0.58, 783.99, 0.36);
        addTone(samples, sampleRate, 0.38, 0.54, 1046.5, 0.34);
    } else if (soundId === "double_drop") {
        samples = new Float32Array(Math.floor(sampleRate * 0.55));
        addDroplet(samples, sampleRate, 0.01, 0.13, 520, 1280, 0.65);
        addDroplet(samples, sampleRate, 0.20, 0.16, 620, 1520, 0.72);
    } else {
        // Default: water_drop
        samples = new Float32Array(Math.floor(sampleRate * 0.32));
        addDroplet(samples, sampleRate, 0.01, 0.14, 480, 1260, 0.72);
        addDroplet(samples, sampleRate, 0.15, 0.12, 860, 1540, 0.28);
    }

    const uri = encodePcmWavDataUri(samples, sampleRate);
    builtinWavCache.set(soundId, uri);
    return uri;
}

// ---------- Custom Uploaded Audio Storage (IndexedDB via DataStore with IDB fallback) ----------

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

async function readCustomSoundsMap() {
    const api = getApiRef();
    try {
        if (api.DataStore && typeof api.DataStore.get === "function") {
            const val = await api.DataStore.get(DATASTORE_KEY);
            return val && typeof val === "object" ? val : {};
        }
    } catch {}

    try {
        const db = await openFallbackDb();
        return await new Promise(resolve => {
            const tx = db.transaction(IDB_FALLBACK_STORE, "readonly");
            const store = tx.objectStore(IDB_FALLBACK_STORE);
            const req = store.get(DATASTORE_KEY);
            req.onsuccess = () => resolve(req.result && typeof req.result === "object" ? req.result : {});
            req.onerror = () => resolve({});
            tx.oncomplete = () => db.close();
        });
    } catch {
        return {};
    }
}

async function writeCustomSoundsMap(mapObj) {
    const api = getApiRef();
    try {
        if (api.DataStore && typeof api.DataStore.set === "function") {
            await api.DataStore.set(DATASTORE_KEY, mapObj);
            return true;
        }
    } catch {}

    try {
        const db = await openFallbackDb();
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_FALLBACK_STORE, "readwrite");
            const store = tx.objectStore(IDB_FALLBACK_STORE);
            const req = store.put(mapObj, DATASTORE_KEY);
            req.onsuccess = () => resolve(true);
            req.onerror = () => reject(req.error);
            tx.oncomplete = () => db.close();
        });
    } catch {
        return false;
    }
}

function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(reader.error || new Error("File read failed"));
        reader.readAsDataURL(file);
    });
}

async function saveUploadedSound(file) {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const isAudioMime = typeof file.type === "string" && file.type.startsWith("audio/");
    if (!isAudioMime && !ALLOWED_AUDIO_EXTS.has(ext)) {
        throw new Error("نوع الملف غير مدعوم. اختر ملف صوتي (.mp3, .wav, .ogg, .m4a, .aac, .flac, .webm).");
    }
    if (file.size > MAX_AUDIO_FILE_BYTES) {
        throw new Error("حجم الملف أكبر من الحد المسموح (10 ميجابايت).");
    }

    const dataUri = await readFileAsDataUrl(file);
    if (!dataUri.startsWith("data:")) {
        throw new Error("تعذر قراءة الملف الصوتي.");
    }

    const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const all = await readCustomSoundsMap();
    all[id] = {
        id,
        name: file.name,
        size: file.size,
        mimeType: file.type || "audio/mpeg",
        dataUri,
        addedAt: Date.now()
    };
    const ok = await writeCustomSoundsMap(all);
    if (!ok) {
        throw new Error("تعذر حفظ الملف الصوتي محلياً.");
    }
    return all[id];
}

async function deleteUploadedSound(id) {
    const all = await readCustomSoundsMap();
    if (all[id]) {
        delete all[id];
        await writeCustomSoundsMap(all);
    }
    if (settings.store.customSoundId === id) {
        const remainingIds = Object.keys(all);
        settings.store.customSoundId = remainingIds[0] || "";
        if (!remainingIds.length && settings.store.soundSource === "custom") {
            settings.store.soundSource = "builtin";
        }
    }
}

// ---------- Soundboard Helpers ----------

function getAllSoundboardSounds() {
    try {
        const SoundboardStore = getStoreSafe("SoundboardStore");
        const GuildStore = getStoreSafe("GuildStore");
        if (!SoundboardStore || typeof SoundboardStore.getSounds !== "function") return [];

        const raw = SoundboardStore.getSounds();
        if (!raw) return [];

        const entries = typeof raw.entries === "function" ? Array.from(raw.entries()) : Object.entries(raw);
        const list = [];

        for (const [guildKey, guildSounds] of entries) {
            if (!Array.isArray(guildSounds)) continue;
            const guild = guildKey && guildKey !== "0" ? GuildStore?.getGuild?.(guildKey) : null;
            const guildName = guildKey === "0" || !guildKey
                ? "أصوات ديسكورد الافتراضية"
                : (guild?.name || `سيرفر (${guildKey})`);

            for (const s of guildSounds) {
                if (!s || !s.soundId) continue;
                const resolvedGuildId = s.guildId ?? guildKey ?? "0";
                list.push({
                    soundId: String(s.soundId),
                    guildId: resolvedGuildId === "0" ? "0" : String(resolvedGuildId),
                    guildName,
                    name: String(s.name || s.soundId),
                    emojiName: s.emojiName || (s.emojiId ? "🔊" : "🎵"),
                    available: s.available !== false
                });
            }
        }

        return list;
    } catch {
        return [];
    }
}

function tryFetchSoundboardSounds() {
    try {
        const fn = typeof findByProps === "function"
            ? findByProps("fetchSoundboardSounds") || findByProps("maybeFetchSoundboardSounds")
            : null;
        if (fn && typeof fn.fetchSoundboardSounds === "function") {
            return Promise.resolve(fn.fetchSoundboardSounds()).catch(() => {});
        }
        if (fn && typeof fn.maybeFetchSoundboardSounds === "function") {
            return Promise.resolve(fn.maybeFetchSoundboardSounds()).catch(() => {});
        }
    } catch {}
    return Promise.resolve();
}

function getSoundboardCdnUrl(soundId) {
    const cdnHost = (typeof window !== "undefined" && window.GLOBAL_ENV && window.GLOBAL_ENV.CDN_HOST) || "cdn.discordapp.com";
    return `https://${cdnHost}/soundboard-sounds/${encodeURIComponent(soundId)}`;
}

// ---------- Playback Engine (Local + Voice Channel Soundboard) ----------

function stopCurrentAudio() {
    if (activeAudioCleanup) {
        try {
            activeAudioCleanup();
        } catch {}
        activeAudioCleanup = null;
    }
}

function getAudioContextClass() {
    if (typeof window !== "undefined") {
        return window.AudioContext || window.webkitAudioContext || null;
    }
    if (typeof globalThis !== "undefined") {
        return globalThis.AudioContext || globalThis.webkitAudioContext || null;
    }
    return null;
}

async function getReadyAudioContext() {
    const AudioCtx = getAudioContextClass();
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
        sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended" && typeof sharedAudioCtx.resume === "function") {
        try {
            await sharedAudioCtx.resume();
        } catch {}
    }
    return sharedAudioCtx;
}

function scheduleOscDroplet(ctx, dest, startTime, durationSec, fStart, fEnd, amp) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(fStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), startTime + durationSec);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(amp, startTime + durationSec * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
    return () => {
        try { osc.stop(); } catch {}
        try { osc.disconnect(); } catch {}
        try { gain.disconnect(); } catch {}
    };
}

function scheduleOscTone(ctx, dest, startTime, durationSec, freq, amp) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(amp, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
    return () => {
        try { osc.stop(); } catch {}
        try { osc.disconnect(); } catch {}
        try { gain.disconnect(); } catch {}
    };
}

async function playBuiltinViaWebAudio(soundId, volumePct) {
    stopCurrentAudio();
    const vol = clampNumber(volumePct, 0, 100, 75);
    if (vol <= 0) return true;

    const gainScale = Math.max(0.02, Math.min(1, vol / 100));
    const ctx = await getReadyAudioContext();
    if (ctx && typeof ctx.createOscillator === "function" && typeof ctx.createGain === "function") {
        try {
            const master = ctx.createGain();
            master.gain.setValueAtTime(gainScale, ctx.currentTime);
            master.connect(ctx.destination);

            const t0 = ctx.currentTime + 0.015;
            const stops = [];

            if (soundId === "aqua_ripple") {
                stops.push(scheduleOscDroplet(ctx, master, t0, 0.14, 460, 1080, 0.55));
                stops.push(scheduleOscDroplet(ctx, master, t0 + 0.16, 0.14, 580, 1320, 0.6));
                stops.push(scheduleOscDroplet(ctx, master, t0 + 0.33, 0.18, 720, 1580, 0.52));
            } else if (soundId === "aqua_chime") {
                stops.push(scheduleOscTone(ctx, master, t0, 0.45, 523.25, 0.4));
                stops.push(scheduleOscTone(ctx, master, t0 + 0.12, 0.48, 659.25, 0.38));
                stops.push(scheduleOscTone(ctx, master, t0 + 0.24, 0.58, 783.99, 0.38));
                stops.push(scheduleOscTone(ctx, master, t0 + 0.37, 0.54, 1046.5, 0.36));
            } else if (soundId === "double_drop") {
                stops.push(scheduleOscDroplet(ctx, master, t0, 0.13, 520, 1280, 0.65));
                stops.push(scheduleOscDroplet(ctx, master, t0 + 0.19, 0.16, 620, 1520, 0.72));
            } else {
                stops.push(scheduleOscDroplet(ctx, master, t0, 0.14, 480, 1260, 0.72));
                stops.push(scheduleOscDroplet(ctx, master, t0 + 0.14, 0.12, 860, 1540, 0.32));
            }

            activeAudioCleanup = () => {
                for (const fn of stops) fn();
                try { master.disconnect(); } catch {}
            };
            return true;
        } catch {}
    }

    return playLocalAudioSrc(getBuiltinWavDataUri(soundId), vol);
}

function dataUriToArrayBuffer(dataUri) {
    const commaIdx = dataUri.indexOf(",");
    if (commaIdx === -1) return null;
    const meta = dataUri.slice(0, commaIdx);
    const payload = dataUri.slice(commaIdx + 1);
    if (meta.includes(";base64")) {
        const binary = atob(payload);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
    }
    const decoded = decodeURIComponent(payload);
    const bytes = new Uint8Array(decoded.length);
    for (let i = 0; i < decoded.length; i++) {
        bytes[i] = decoded.charCodeAt(i);
    }
    return bytes.buffer;
}

async function playBufferViaWebAudio(arrayBuffer, volumePct) {
    const ctx = await getReadyAudioContext();
    if (!ctx || typeof ctx.decodeAudioData !== "function") return false;
    try {
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = audioBuffer;
        gain.gain.setValueAtTime(Math.max(0, Math.min(1, volumePct / 100)), ctx.currentTime);
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(0);
        activeAudioCleanup = () => {
            try { source.stop(); } catch {}
            try { source.disconnect(); } catch {}
            try { gain.disconnect(); } catch {}
        };
        return true;
    } catch {
        return false;
    }
}

async function playHtmlAudioDirect(src, volumePct) {
    try {
        const audio = new Audio();
        if (typeof src === "string" && src.startsWith("http")) {
            audio.crossOrigin = "anonymous";
        }
        audio.src = src;
        audio.volume = Math.max(0, Math.min(1, volumePct / 100));
        activeAudioCleanup = () => {
            try {
                audio.pause();
                audio.src = "";
            } catch {}
        };
        const p = audio.play();
        if (p && typeof p.then === "function") {
            await p;
        }
        return true;
    } catch {
        return false;
    }
}

async function playLocalAudioSrc(src, volumePct) {
    stopCurrentAudio();
    const vol = clampNumber(volumePct, 0, 100, 75);
    if (vol <= 0) return true;

    // 1. Data URIs (uploaded files / WAV): decode via Web Audio API first (most reliable in Electron)
    if (typeof src === "string" && src.startsWith("data:")) {
        try {
            const buf = dataUriToArrayBuffer(src);
            if (buf && await playBufferViaWebAudio(buf, vol)) {
                return true;
            }
        } catch {}
    }

    // 2. Direct HTMLAudioElement playback (no broken dependency on AudioPlayerAPI plugin state)
    if (await playHtmlAudioDirect(src, vol)) {
        return true;
    }

    // 3. Remote URL fetch -> Web Audio decode fallback
    if (typeof src === "string" && src.startsWith("http") && typeof fetch === "function") {
        try {
            const res = await fetch(src);
            if (res.ok) {
                const buf = await res.arrayBuffer();
                if (await playBufferViaWebAudio(buf, vol)) {
                    return true;
                }
            }
        } catch {}
    }

    showSafeToast("تعذر تشغيل ملف الصوت — جرب صوتاً آخر أو تأكد من مخرج الصوت.", "FAILURE");
    return false;
}

function getDiscordBundledSoundUrl(soundId) {
    try {
        if (cachedDiscordSoundModule === undefined) {
            const findFn = typeof find === "function"
                ? find
                : (getVencordRef().Webpack && getVencordRef().Webpack.find);
            cachedDiscordSoundModule = typeof findFn === "function"
                ? findFn(m => m && m.resolve && m.id && typeof m.keys === "function" && m.keys().some(k => k.endsWith(".mp3"))) || null
                : null;
        }
        if (cachedDiscordSoundModule) {
            const keys = cachedDiscordSoundModule.keys();
            const targetKey = keys.find(k => k === `./${soundId}.mp3` || k.endsWith(`/${soundId}.mp3`));
            if (targetKey) {
                const mod = cachedDiscordSoundModule(targetKey);
                if (typeof mod === "string") return mod;
                if (mod && typeof mod.default === "string") return mod.default;
            }
        }
    } catch {}
    return null;
}

function isAudioPlayerApiEnabled() {
    try {
        const vc = getVencordRef();
        return Boolean(vc.Plugins && typeof vc.Plugins.isPluginEnabled === "function" && vc.Plugins.isPluginEnabled("AudioPlayerAPI"));
    } catch {
        return false;
    }
}

async function playDiscordNativeSound(soundId, volumePct) {
    stopCurrentAudio();
    const vol = clampNumber(volumePct, 0, 100, 75);
    if (vol <= 0) return true;
    const cleanId = String(soundId || "user_join");

    // 1. Direct bundled mp3 asset from Discord's webpack soundpack (works regardless of AudioPlayerAPI)
    const assetUrl = getDiscordBundledSoundUrl(cleanId);
    if (assetUrl) {
        if (await playLocalAudioSrc(assetUrl, vol)) return true;
    }

    // 2. Discord's native SoundUtils.playSound(name, volume0to1)
    try {
        const findPropsFn = typeof findByProps === "function"
            ? findByProps
            : (getVencordRef().Webpack && getVencordRef().Webpack.findByProps);
        const SoundUtils = typeof findPropsFn === "function"
            ? (findPropsFn("playSound", "createSound") || findPropsFn("playSound"))
            : null;
        if (SoundUtils && typeof SoundUtils.playSound === "function") {
            SoundUtils.playSound(cleanId, Math.max(0, Math.min(1, vol / 100)));
            return true;
        }
        if (SoundUtils && typeof SoundUtils.createSound === "function") {
            const player = SoundUtils.createSound(cleanId, Math.max(0, Math.min(1, vol / 100)));
            if (player && typeof player.play === "function") {
                player.play();
                activeAudioCleanup = () => { try { player.stop?.(); } catch {} };
                return true;
            }
        }
    } catch {}

    // 3. Only use Vencord.Api.AudioPlayer if AudioPlayerAPI plugin is actually enabled
    const api = getApiRef();
    if (isAudioPlayerApiEnabled() && api.AudioPlayer && typeof api.AudioPlayer.playAudio === "function") {
        try {
            const p = api.AudioPlayer.playAudio(cleanId, { volume: vol });
            activeAudioCleanup = () => { try { p?.stop?.(); } catch {} };
            return true;
        } catch {}
    }

    // 4. Unpatched AudioPlayerConstructor(name, volume0to1) when AudioPlayerAPI is disabled
    if (!isAudioPlayerApiEnabled()) {
        try {
            const findCodeFn = typeof findByCode === "function"
                ? findByCode
                : (getVencordRef().Webpack && getVencordRef().Webpack.findByCode);
            const AudioCtor = typeof findCodeFn === "function" ? findCodeFn("could not play audio") : null;
            if (typeof AudioCtor === "function") {
                const instance = new AudioCtor(cleanId, Math.max(0, Math.min(1, vol / 100)), "default");
                if (instance && typeof instance.play === "function") {
                    instance.play();
                    activeAudioCleanup = () => { try { instance.stop?.(); } catch {} };
                    return true;
                }
            }
        } catch {}
    }

    // 5. Guaranteed Web Audio fallback so user never gets total silence
    return playBuiltinViaWebAudio("aqua_chime", vol);
}

async function resolveLocalAudioSource() {
    const source = settings.store.soundSource || "builtin";

    if (source === "discord") {
        const discordId = settings.store.discordSoundId || "user_join";
        const meta = DISCORD_NATIVE_SOUNDS.find(d => d.id === discordId) || DISCORD_NATIVE_SOUNDS[0];
        return { kind: "discord", soundId: meta.id, label: meta.name };
    }

    if (source === "custom" && settings.store.customSoundId) {
        const customMap = await readCustomSoundsMap();
        const entry = customMap[settings.store.customSoundId];
        if (entry && entry.dataUri) {
            return { kind: "url", src: entry.dataUri, label: `📁 ${entry.name}` };
        }
    }

    if (source === "soundboard" && settings.store.soundboardSoundId) {
        const label = settings.store.soundboardSoundName || settings.store.soundboardSoundId;
        return {
            kind: "url",
            src: getSoundboardCdnUrl(settings.store.soundboardSoundId),
            label: `🎛️ ${label}`
        };
    }

    const builtinId = settings.store.builtinSoundId || "water_drop";
    const meta = BUILTIN_SOUNDS.find(b => b.id === builtinId) || BUILTIN_SOUNDS[0];
    return {
        kind: "builtin",
        soundId: meta.id,
        label: meta.name
    };
}

async function playResolvedLocalAudio(resolved, volumePct) {
    if (!resolved) return false;
    if (resolved.kind === "builtin") {
        return playBuiltinViaWebAudio(resolved.soundId, volumePct);
    }
    if (resolved.kind === "discord") {
        return playDiscordNativeSound(resolved.soundId, volumePct);
    }
    return playLocalAudioSrc(resolved.src, volumePct);
}

async function sendSoundboardInVoiceChannel(soundId, guildId) {
    const SelectedChannelStore = getStoreSafe("SelectedChannelStore");
    const c = getCommonRef();
    const RestAPI = c.RestAPI;
    const Constants = c.Constants;

    const voiceChannelId = SelectedChannelStore?.getVoiceChannelId?.();
    if (!voiceChannelId) {
        return { ok: false, reason: "not_in_vc" };
    }
    if (!soundId) {
        return { ok: false, reason: "no_soundboard_sound" };
    }
    if (!RestAPI || typeof RestAPI.post !== "function" || !Constants?.Endpoints?.SEND_SOUNDBOARD_SOUND) {
        return { ok: false, reason: "api_unavailable" };
    }

    const body = { sound_id: String(soundId) };
    if (guildId && guildId !== "0") {
        body.source_guild_id = String(guildId);
    }

    try {
        await RestAPI.post({
            url: Constants.Endpoints.SEND_SOUNDBOARD_SOUND(voiceChannelId),
            body
        });
        return { ok: true };
    } catch (err) {
        return { ok: false, reason: "request_failed", error: err };
    }
}

function showWaterNotification() {
    if (!settings.store.showNotification) return;

    const api = getApiRef();
    const title = String(settings.store.reminderTitle || "").trim() || DEFAULT_REMINDER_TITLE;
    const body = String(settings.store.reminderMessage || "").trim() || DEFAULT_REMINDER_MESSAGE;

    try {
        if (api.Notifications && typeof api.Notifications.showNotification === "function") {
            api.Notifications.showNotification({
                title,
                body,
                color: "#38bdf8",
                noPersist: true
            });
            return;
        }
    } catch {}

    showSafeToast(`${title} — ${body}`, "MESSAGE");
}

async function triggerReminder(isManualTest) {
    const MediaEngineStore = getStoreSafe("MediaEngineStore");
    const SelectedChannelStore = getStoreSafe("SelectedChannelStore");
    const isDeaf = Boolean(MediaEngineStore?.isSelfDeaf?.() || MediaEngineStore?.isDeaf?.());

    if (!isManualTest && settings.store.pauseWhenDeafened && isDeaf) {
        lastTriggerLabel = "تم تأجيل الصوت لأنك مسوي Deafened";
        notifyUi();
        return;
    }

    const mode = settings.store.playbackMode || "local";
    const inVc = Boolean(SelectedChannelStore?.getVoiceChannelId?.());
    const sbId = settings.store.soundboardSoundId || "";
    const sbGuild = settings.store.soundboardGuildId || "0";
    const sbName = settings.store.soundboardSoundName || sbId;

    let deliveryLabel = "تشغيل محلي";

    if (mode === "vc" || (mode === "auto" && inVc && sbId)) {
        if (inVc && sbId) {
            const res = await sendSoundboardInVoiceChannel(sbId, sbGuild);
            if (res.ok) {
                deliveryLabel = `داخل الروم الصوتي (🎛️ ${sbName})`;
            } else if (settings.store.vcFallbackToLocal || mode === "auto") {
                const local = await resolveLocalAudioSource();
                await playResolvedLocalAudio(local, settings.store.volume);
                deliveryLabel = `محلي (${local.label} — تعذر إرسال الساوند بورد للروم)`;
            } else {
                showSafeToast("تعذر إرسال صوت الساوند بورد داخل الروم الصوتي.", "FAILURE");
                deliveryLabel = "فشل الإرسال للروم";
            }
        } else if (settings.store.vcFallbackToLocal || mode === "auto") {
            const local = await resolveLocalAudioSource();
            await playResolvedLocalAudio(local, settings.store.volume);
            deliveryLabel = inVc
                ? `محلي (${local.label} — اختر صوت Soundboard لإرساله بالروم)`
                : `محلي (${local.label})`;
        } else {
            const reason = !inVc
                ? "أنت لست داخل روم صوتي حالياً."
                : "اختر صوتاً من تبويب الساوند بورد لإرساله داخل الروم الصوتي.";
            showSafeToast(`💧 ${reason}`, "MESSAGE");
            deliveryLabel = reason;
        }
    } else {
        const local = await resolveLocalAudioSource();
        await playResolvedLocalAudio(local, settings.store.volume);
        deliveryLabel = `على جهازك فقط (${local.label})`;
    }

    if (!isManualTest) {
        ensureTodayCounter();
        settings.store.dailyCount = (Number(settings.store.dailyCount) || 0) + 1;
    }

    lastTriggerLabel = `${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} — ${deliveryLabel}`;
    showWaterNotification();
    notifyUi();
}

// ---------- Timer Engine ----------

function resetReminderTimer(customSeconds) {
    const intervalMins = clampNumber(settings.store.intervalMinutes, 1, 240, 45);
    const ms = customSeconds ? customSeconds * 1000 : intervalMins * 60 * 1000;
    nextReminderAt = Date.now() + ms;
    remainingWhenPausedMs = ms;
    notifyUi();
}

function toggleTimerPaused() {
    if (isPaused) {
        isPaused = false;
        const restoreMs = remainingWhenPausedMs > 1000
            ? remainingWhenPausedMs
            : clampNumber(settings.store.intervalMinutes, 1, 240, 45) * 60 * 1000;
        nextReminderAt = Date.now() + restoreMs;
    } else {
        remainingWhenPausedMs = Math.max(1000, nextReminderAt - Date.now());
        isPaused = true;
    }
    settings.store.reminderActive = !isPaused;
    notifyUi();
}

function startTimerLoop() {
    if (tickTimer) {
        clearInterval(tickTimer);
        tickTimer = null;
    }

    isPaused = settings.store.reminderActive === false;
    resetReminderTimer();

    tickTimer = setInterval(() => {
        if (!pluginStarted) return;
        if (isPaused) return;
        const now = Date.now();
        if (now >= nextReminderAt) {
            resetReminderTimer();
            return triggerReminder(false).catch(() => {});
        } else if (uiSubscribers.size > 0) {
            notifyUi();
        }
    }, 1000);
}

// ---------- Styles ----------

function injectPluginStyles() {
    if (document.getElementById(STYLE_ELEMENT_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ELEMENT_ID;
    style.textContent = `
        .wr-root {
            direction: rtl;
            text-align: right;
            display: flex;
            flex-direction: column;
            gap: 14px;
            color: var(--text-normal, #dcddde);
            font-size: 13px;
        }
        .wr-card {
            background: var(--background-secondary, #2b2d31);
            border: 1px solid var(--background-modifier-accent, rgba(255,255,255,0.08));
            border-radius: 10px;
            padding: 14px;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        .wr-hero {
            background: linear-gradient(135deg, rgba(56, 189, 248, 0.14), rgba(14, 165, 233, 0.05));
            border-color: rgba(56, 189, 248, 0.28);
        }
        .wr-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            flex-wrap: wrap;
        }
        .wr-title {
            font-size: 14px;
            font-weight: 700;
            color: var(--header-primary, #ffffff);
            margin: 0;
        }
        .wr-muted {
            font-size: 12px;
            color: var(--text-muted, #949ba4);
            line-height: 1.5;
        }
        .wr-timer-big {
            font-size: 26px;
            font-weight: 800;
            font-variant-numeric: tabular-nums;
            color: #38bdf8;
            letter-spacing: 0.5px;
        }
        .wr-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 4px 10px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 600;
            background: rgba(56, 189, 248, 0.16);
            color: #7dd3fc;
        }
        .wr-btn-row {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .wr-btn {
            border: 1px solid rgba(255,255,255,0.1);
            background: var(--button-secondary-background, #383a40);
            color: var(--text-normal, #ffffff);
            padding: 7px 12px;
            border-radius: 7px;
            cursor: pointer;
            font-size: 12px;
            font-weight: 600;
            transition: opacity 0.15s ease, background 0.15s ease;
        }
        .wr-btn:hover { opacity: 0.92; }
        .wr-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .wr-btn-primary {
            background: #0284c7;
            border-color: #38bdf8;
            color: #ffffff;
        }
        .wr-btn-danger {
            background: rgba(239, 68, 68, 0.18);
            border-color: rgba(239, 68, 68, 0.35);
            color: #fca5a5;
        }
        .wr-btn-active {
            background: rgba(56, 189, 248, 0.22);
            border-color: #38bdf8;
            color: #e0f2fe;
        }
        .wr-seg {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 8px;
        }
        .wr-seg-card {
            background: var(--background-tertiary, #1e1f22);
            border: 1px solid rgba(255,255,255,0.08);
            border-radius: 8px;
            padding: 10px;
            cursor: pointer;
            text-align: right;
            display: flex;
            flex-direction: column;
            gap: 4px;
            color: var(--text-normal, #dcddde);
        }
        .wr-seg-card.active {
            border-color: #38bdf8;
            background: rgba(56, 189, 248, 0.14);
        }
        .wr-input {
            background: var(--background-tertiary, #1e1f22);
            border: 1px solid rgba(255,255,255,0.12);
            color: var(--text-normal, #ffffff);
            border-radius: 7px;
            padding: 7px 10px;
            font-size: 13px;
            outline: none;
        }
        .wr-input:focus { border-color: #38bdf8; }
        .wr-list {
            display: flex;
            flex-direction: column;
            gap: 6px;
            max-height: 230px;
            overflow-y: auto;
            padding-left: 4px;
        }
        .wr-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 8px 10px;
            border-radius: 8px;
            background: var(--background-tertiary, #1e1f22);
            border: 1px solid rgba(255,255,255,0.06);
        }
        .wr-item.active {
            border-color: #38bdf8;
            background: rgba(56, 189, 248, 0.12);
        }
        .wr-warn {
            background: rgba(245, 158, 11, 0.14);
            border: 1px solid rgba(245, 158, 11, 0.35);
            color: #fde68a;
            border-radius: 8px;
            padding: 9px 11px;
            font-size: 12px;
            line-height: 1.5;
        }
        .wr-toggle {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 4px 0;
            cursor: pointer;
        }
    `;
    document.head.appendChild(style);
}

function removePluginStyles() {
    document.getElementById(STYLE_ELEMENT_ID)?.remove();
}

// ---------- Settings UI Component (Pure React.createElement) ----------

function WaterReminderSettingsPanel() {
    const R = getReactRef();
    const c = getCommonRef();
    const useStateFn = R?.useState || c.useState;
    const useEffectFn = R?.useEffect || c.useEffect;
    const useMemoFn = R?.useMemo || c.useMemo;
    const useRefFn = R?.useRef || c.useRef;

    const s = settings.use([
        "reminderTitle",
        "reminderMessage",
        "playbackMode",
        "intervalMinutes",
        "soundSource",
        "builtinSoundId",
        "discordSoundId",
        "soundboardSoundId",
        "soundboardGuildId",
        "soundboardSoundName",
        "customSoundId",
        "volume",
        "showNotification",
        "pauseWhenDeafened",
        "reminderActive",
        "vcFallbackToLocal",
        "dailyCount",
        "dailyDate"
    ]) || settings.store;

    if (!R || typeof R.createElement !== "function" || !useStateFn || !useEffectFn || !useMemoFn || !useRefFn) {
        return null;
    }

    const [, setTick] = useStateFn(0);
    const [customSounds, setCustomSounds] = useStateFn({});
    const [sbSounds, setSbSounds] = useStateFn(() => getAllSoundboardSounds());
    const [sbSearch, setSbSearch] = useStateFn("");
    const [uploadBusy, setUploadBusy] = useStateFn(false);
    const [minuteDraft, setMinuteDraft] = useStateFn(String(clampNumber(s.intervalMinutes, 1, 240, 45)));
    const [titleDraft, setTitleDraft] = useStateFn(String(s.reminderTitle ?? DEFAULT_REMINDER_TITLE));
    const [msgDraft, setMsgDraft] = useStateFn(String(s.reminderMessage ?? DEFAULT_REMINDER_MESSAGE));
    const fileInputRef = useRefFn(null);
    const msgSaveTimerRef = useRefFn(null);
    const latestTitleRef = useRefFn(String(s.reminderTitle ?? DEFAULT_REMINDER_TITLE));
    const latestMsgRef = useRefFn(String(s.reminderMessage ?? DEFAULT_REMINDER_MESSAGE));

    useEffectFn(() => {
        injectPluginStyles();
        ensureTodayCounter();
        readCustomSoundsMap().then(setCustomSounds);
        setSbSounds(getAllSoundboardSounds());
        const unsub = subscribeUi(() => setTick(v => v + 1));
        return () => {
            unsub();
            if (msgSaveTimerRef.current) clearTimeout(msgSaveTimerRef.current);
            if (!pluginStarted) removePluginStyles();
        };
    }, []);

    useEffectFn(() => {
        setMinuteDraft(String(clampNumber(s.intervalMinutes, 1, 240, 45)));
    }, [s.intervalMinutes]);

    useEffectFn(() => {
        const val = String(s.reminderTitle ?? DEFAULT_REMINDER_TITLE);
        latestTitleRef.current = val;
        setTitleDraft(val);
    }, [s.reminderTitle]);

    useEffectFn(() => {
        const val = String(s.reminderMessage ?? DEFAULT_REMINDER_MESSAGE);
        latestMsgRef.current = val;
        setMsgDraft(val);
    }, [s.reminderMessage]);

    function flushMessageDrafts() {
        if (msgSaveTimerRef.current) {
            clearTimeout(msgSaveTimerRef.current);
            msgSaveTimerRef.current = null;
        }
        settings.store.reminderTitle = latestTitleRef.current;
        settings.store.reminderMessage = latestMsgRef.current;
    }

    function scheduleMessageDraftSave() {
        if (msgSaveTimerRef.current) clearTimeout(msgSaveTimerRef.current);
        msgSaveTimerRef.current = setTimeout(() => {
            flushMessageDrafts();
        }, 180);
    }

    const h = R.createElement;
    const defaultMs = clampNumber(s.intervalMinutes, 1, 240, 45) * 60 * 1000;
    const remainingMs = !pluginStarted
        ? defaultMs
        : (isPaused ? remainingWhenPausedMs : Math.max(0, nextReminderAt - Date.now()));
    let inVc = false;
    try {
        const SelectedChannelStore = getStoreSafe("SelectedChannelStore");
        inVc = Boolean(SelectedChannelStore?.getVoiceChannelId?.());
    } catch {}

    const filteredSbSounds = useMemoFn(() => {
        const q = sbSearch.trim().toLowerCase();
        if (!q) return sbSounds;
        return sbSounds.filter(item =>
            item.name.toLowerCase().includes(q) || item.guildName.toLowerCase().includes(q)
        );
    }, [sbSounds, sbSearch]);

    const customList = useMemoFn(() => {
        return Object.values(customSounds || {}).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
    }, [customSounds]);

    function updateInterval(mins) {
        const clean = clampNumber(mins, 1, 240, 45);
        settings.store.intervalMinutes = clean;
        setMinuteDraft(String(clean));
        if (pluginStarted) resetReminderTimer();
    }

    async function handleFilePicked(ev) {
        const file = ev.target.files && ev.target.files[0];
        ev.target.value = "";
        if (!file) return;

        setUploadBusy(true);
        try {
            const saved = await saveUploadedSound(file);
            const all = await readCustomSoundsMap();
            setCustomSounds(all);
            settings.store.customSoundId = saved.id;
            settings.store.soundSource = "custom";
            showSafeToast(`تم حفظ الصوت "${saved.name}" محلياً!`, "SUCCESS");
            await playLocalAudioSrc(saved.dataUri, settings.store.volume);
        } catch (err) {
            showSafeToast(err instanceof Error ? err.message : String(err), "FAILURE");
        } finally {
            setUploadBusy(false);
        }
    }

    async function handleRefreshSoundboard() {
        await tryFetchSoundboardSounds();
        setSbSounds(getAllSoundboardSounds());
        showSafeToast("تم تحديث قائمة أصوات الساوند بورد.", "MESSAGE");
    }

    const activeSourceTab = s.soundSource || "builtin";
    const needsSoundboardWarning = (s.playbackMode === "vc") && !s.soundboardSoundId;

    return h("div", { className: "wr-root" },
        // 1. Custom Reminder Message Card (FIRST thing in Settings as requested)
        h("div", { className: "wr-card wr-hero" },
            h("div", { className: "wr-row" },
                h("div", { className: "wr-title" }, "💬 رسالة التذكير"),
                h("button", {
                    type: "button",
                    className: "wr-btn wr-btn-primary",
                    onClick: () => {
                        flushMessageDrafts();
                        return triggerReminder(true);
                    }
                }, "▶ تجربة التذكير والصوت الآن")
            ),
            h("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } },
                h("div", { style: { display: "flex", flexDirection: "column", gap: "4px" } },
                    h("span", { className: "wr-muted" }, "عنوان الإشعار:"),
                    h("input", {
                        type: "text",
                        className: "wr-input",
                        placeholder: DEFAULT_REMINDER_TITLE,
                        value: titleDraft,
                        onChange: e => {
                            const val = e.target.value;
                            latestTitleRef.current = val;
                            setTitleDraft(val);
                            scheduleMessageDraftSave();
                        },
                        onBlur: () => flushMessageDrafts()
                    })
                ),
                h("div", { style: { display: "flex", flexDirection: "column", gap: "4px" } },
                    h("span", { className: "wr-muted" }, "اكتب رسالة التذكير:"),
                    h("textarea", {
                        rows: 2,
                        className: "wr-input",
                        style: { resize: "vertical", fontFamily: "inherit" },
                        placeholder: DEFAULT_REMINDER_MESSAGE,
                        value: msgDraft,
                        onChange: e => {
                            const val = e.target.value;
                            latestMsgRef.current = val;
                            setMsgDraft(val);
                            scheduleMessageDraftSave();
                        },
                        onBlur: () => flushMessageDrafts()
                    })
                ),
                h("div", { className: "wr-btn-row" },
                    MESSAGE_PRESETS.map((preset, idx) =>
                        h("button", {
                            key: idx,
                            type: "button",
                            className: `wr-btn ${msgDraft === preset ? "wr-btn-active" : ""}`,
                            onClick: () => {
                                latestMsgRef.current = preset;
                                setMsgDraft(preset);
                                flushMessageDrafts();
                            }
                        }, preset)
                    )
                )
            )
        ),

        // 2. Hero status & countdown
        h("div", { className: "wr-card" },
            h("div", { className: "wr-row" },
                h("div", null,
                    h("div", { className: "wr-title" }, "💧 حالة التذكير الدوري"),
                    h("div", { className: "wr-muted" },
                        !pluginStarted
                            ? "البلجن غير مفعّل بعد — فعّل البلجن من قائمة البلجنات لبدء المؤقت"
                            : isPaused
                                ? "المؤقت متوقف مؤقتاً"
                                : `الوضع الحالي: ${s.playbackMode === "vc" ? "داخل الروم الصوتي (Soundboard)" : s.playbackMode === "auto" ? (inVc ? "تلقائي (داخل الروم)" : "تلقائي (محلي)") : "محلي على جهازك"}`
                    )
                ),
                h("div", { style: { textAlign: "left" } },
                    h("div", { className: "wr-timer-big" }, formatCountdown(remainingMs)),
                    h("div", { className: "wr-badge" }, `أكواب/تذكيرات اليوم: ${Number(s.dailyCount) || 0}`)
                )
            ),
            lastTriggerLabel
                ? h("div", { className: "wr-muted" }, `آخر تنبيه: ${lastTriggerLabel}`)
                : null,
            h("div", { className: "wr-btn-row" },
                h("button", {
                    type: "button",
                    className: "wr-btn wr-btn-primary",
                    onClick: () => {
                        ensureTodayCounter();
                        settings.store.dailyCount = (Number(settings.store.dailyCount) || 0) + 1;
                        resetReminderTimer();
                        showSafeToast("💧 بالصحة والعافية! تم تصفير المؤقت.", "SUCCESS");
                    }
                }, "💧 شربت الآن (تصفير المؤقت)"),
                h("button", {
                    type: "button",
                    className: "wr-btn",
                    onClick: () => triggerReminder(true)
                }, "▶ تجربة التذكير الآن"),
                h("button", {
                    type: "button",
                    className: "wr-btn",
                    onClick: () => {
                        if (!pluginStarted) {
                            showSafeToast("فعّل البلجن من قائمة البلجنات أولاً لتشغيل المؤقت.", "MESSAGE");
                            return;
                        }
                        isPaused = false;
                        settings.store.reminderActive = true;
                        resetReminderTimer(10);
                        showSafeToast("⏱️ تم ضبط اختبار بعد 10 ثوانٍ.", "MESSAGE");
                    }
                }, "⏱️ اختبار بعد 10ث"),
                h("button", {
                    type: "button",
                    className: "wr-btn",
                    disabled: !pluginStarted,
                    onClick: toggleTimerPaused
                }, isPaused ? "▶ استئناف المؤقت" : "⏸ إيقاف مؤقت")
            )
        ),

        // 2. Playback Mode Card
        h("div", { className: "wr-card" },
            h("div", { className: "wr-title" }, "أين يشتغل الصوت؟"),
            h("div", { className: "wr-seg" },
                [
                    { id: "local", title: "🎧 جهازي فقط", desc: "محلي لك في أي وقت داخل أو خارج الروم" },
                    { id: "vc", title: "🔊 داخل الروم الصوتي", desc: "يرسله عبر Soundboard ليسمعه الجميع" },
                    { id: "auto", title: "⚡ تلقائي ذكي", desc: "يرسل للروم إذا كنت متصل، وإلا محلي" }
                ].map(opt =>
                    h("button", {
                        key: opt.id,
                        type: "button",
                        className: `wr-seg-card ${s.playbackMode === opt.id ? "active" : ""}`,
                        onClick: () => { settings.store.playbackMode = opt.id; }
                    },
                        h("strong", { style: { fontSize: "13px" } }, opt.title),
                        h("span", { className: "wr-muted" }, opt.desc)
                    )
                )
            ),
            needsSoundboardWarning
                ? h("div", { className: "wr-warn" }, "ملاحظة: إرسال صوت داخل الروم الصوتي عبر ديسكورد يتطلب اختيار صوت من تبويب «أصوات الساوند بورد» بالأسفل (ديسكورد لا يسمح بإرسال ملفات MP3 المحلية لـ Soundboard الروم).")
                : null,
            (s.playbackMode === "vc" || s.playbackMode === "auto")
                ? h("label", { className: "wr-toggle" },
                    h("span", null, "تشغيل الصوت المحلي كبديل إذا لم تكن في روم صوتي"),
                    h("input", {
                        type: "checkbox",
                        checked: Boolean(s.vcFallbackToLocal),
                        onChange: e => { settings.store.vcFallbackToLocal = e.target.checked; }
                    })
                )
                : null,
            h("label", { className: "wr-toggle" },
                h("span", null, "إظهار إشعار تذكيري داخل ديسكورد مع الصوت"),
                h("input", {
                    type: "checkbox",
                    checked: Boolean(s.showNotification),
                    onChange: e => { settings.store.showNotification = e.target.checked; }
                })
            ),
            h("label", { className: "wr-toggle" },
                h("span", null, "تأجيل الصوت إذا كنت مسوي Deafened"),
                h("input", {
                    type: "checkbox",
                    checked: Boolean(s.pauseWhenDeafened),
                    onChange: e => { settings.store.pauseWhenDeafened = e.target.checked; }
                })
            )
        ),

        // 3. Interval & Volume Card
        h("div", { className: "wr-card" },
            h("div", { className: "wr-title" }, "مدة التنبيه ومستوى الصوت"),
            h("div", { className: "wr-row" },
                h("div", { className: "wr-btn-row" },
                    QUICK_INTERVALS.map(mins =>
                        h("button", {
                            key: mins,
                            type: "button",
                            className: `wr-btn ${Number(s.intervalMinutes) === mins ? "wr-btn-active" : ""}`,
                            onClick: () => updateInterval(mins)
                        }, `${mins} دقيقة`)
                    )
                ),
                h("div", { className: "wr-row", style: { gap: "6px" } },
                    h("span", { className: "wr-muted" }, "مدة مخصصة (دقيقة):"),
                    h("input", {
                        type: "number",
                        min: 1,
                        max: 240,
                        className: "wr-input",
                        style: { width: "78px" },
                        value: minuteDraft,
                        onChange: e => setMinuteDraft(e.target.value),
                        onBlur: () => updateInterval(minuteDraft),
                        onKeyDown: e => {
                            if (e.key === "Enter") updateInterval(minuteDraft);
                        }
                    }),
                    h("button", {
                        type: "button",
                        className: "wr-btn",
                        onClick: () => updateInterval(minuteDraft)
                    }, "تطبيق")
                )
            ),
            h("div", { className: "wr-row", style: { marginTop: "4px" } },
                h("span", null, `مستوى الصوت المحلي: ${clampNumber(s.volume, 0, 100, 75)}%`),
                h("input", {
                    type: "range",
                    min: 0,
                    max: 100,
                    value: clampNumber(s.volume, 0, 100, 75),
                    style: { width: "200px", accentColor: "#38bdf8" },
                    onChange: e => { settings.store.volume = Number(e.target.value); }
                })
            )
        ),

        // 4. Sound Source Picker Card
        h("div", { className: "wr-card" },
            h("div", { className: "wr-row" },
                h("div", { className: "wr-title" }, "اختيار صوت التذكير"),
                h("button", {
                    type: "button",
                    className: "wr-btn",
                    onClick: stopCurrentAudio
                }, "⏹ إيقاف الصوت")
            ),
            h("div", { className: "wr-btn-row" },
                [
                    { id: "builtin", label: "💧 أصوات مدمجة" },
                    { id: "discord", label: "🔔 أصوات ديسكورد" },
                    { id: "soundboard", label: "🎛️ أصوات الساوند بورد" },
                    { id: "custom", label: "📁 من جهازك (ملف صوتي)" }
                ].map(tab =>
                    h("button", {
                        key: tab.id,
                        type: "button",
                        className: `wr-btn ${activeSourceTab === tab.id ? "wr-btn-active" : ""}`,
                        onClick: () => { settings.store.soundSource = tab.id; }
                    }, tab.label)
                )
            ),

            // Tab A: Built-in sounds
            activeSourceTab === "builtin"
                ? h("div", { className: "wr-list" },
                    BUILTIN_SOUNDS.map(item => {
                        const isSelected = (s.builtinSoundId || "water_drop") === item.id;
                        return h("div", {
                            key: item.id,
                            className: `wr-item ${isSelected ? "active" : ""}`
                        },
                            h("div", null,
                                h("div", { style: { fontWeight: 600 } }, item.name),
                                h("div", { className: "wr-muted" }, item.subtitle)
                            ),
                            h("div", { className: "wr-btn-row" },
                                h("button", {
                                    type: "button",
                                    className: "wr-btn",
                                    onClick: () => playBuiltinViaWebAudio(item.id, settings.store.volume)
                                }, "▶ معاينة"),
                                h("button", {
                                    type: "button",
                                    className: `wr-btn ${isSelected ? "wr-btn-primary" : ""}`,
                                    onClick: () => {
                                        settings.store.builtinSoundId = item.id;
                                        settings.store.soundSource = "builtin";
                                        playBuiltinViaWebAudio(item.id, settings.store.volume);
                                    }
                                }, isSelected ? "✓ مختار" : "اختيار")
                            )
                        );
                    })
                )
                : null,

            // Tab D: Discord Native Sounds (join voice, stream started, mention, message...)
            activeSourceTab === "discord"
                ? h("div", { className: "wr-list" },
                    DISCORD_NATIVE_SOUNDS.map(item => {
                        const isSelected = (s.discordSoundId || "user_join") === item.id;
                        return h("div", {
                            key: item.id,
                            className: `wr-item ${isSelected ? "active" : ""}`
                        },
                            h("div", null,
                                h("div", { style: { fontWeight: 600 } }, item.name),
                                h("div", { className: "wr-muted" }, item.subtitle)
                            ),
                            h("div", { className: "wr-btn-row" },
                                h("button", {
                                    type: "button",
                                    className: "wr-btn",
                                    onClick: () => playDiscordNativeSound(item.id, settings.store.volume)
                                }, "▶ معاينة"),
                                h("button", {
                                    type: "button",
                                    className: `wr-btn ${isSelected ? "wr-btn-primary" : ""}`,
                                    onClick: () => {
                                        settings.store.discordSoundId = item.id;
                                        settings.store.soundSource = "discord";
                                        playDiscordNativeSound(item.id, settings.store.volume);
                                    }
                                }, isSelected ? "✓ مختار" : "اختيار")
                            )
                        );
                    })
                )
                : null,

            // Tab B: Discord Soundboard
            activeSourceTab === "soundboard"
                ? h("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } },
                    h("div", { className: "wr-row" },
                        h("input", {
                            type: "text",
                            className: "wr-input",
                            style: { flex: 1, minWidth: "180px" },
                            placeholder: "ابحث باسم الصوت أو السيرفر...",
                            value: sbSearch,
                            onChange: e => setSbSearch(e.target.value)
                        }),
                        h("button", {
                            type: "button",
                            className: "wr-btn",
                            onClick: handleRefreshSoundboard
                        }, "🔄 تحديث القائمة")
                    ),
                    s.soundboardSoundId
                        ? h("div", { className: "wr-muted" }, `المختار حالياً للساوند بورد: ${s.soundboardSoundName || s.soundboardSoundId}`)
                        : h("div", { className: "wr-muted" }, "نصيحة: تقدر أيضاً تضغط كلك يمين على أي صوت في نافذة Soundboard داخل ديسكورد وتختار «تعيين لتذكير شرب الماء»."),
                    filteredSbSounds.length === 0
                        ? h("div", { className: "wr-muted", style: { padding: "10px 0" } }, "لم يتم العثور على أصوات Soundboard محملة حالياً. افتح قائمة الساوند بورد في أي روم صوتي أو اضغط تحديث.")
                        : h("div", { className: "wr-list" },
                            filteredSbSounds.slice(0, 120).map(item => {
                                const isSelected = s.soundboardSoundId === item.soundId;
                                return h("div", {
                                    key: `${item.guildId}_${item.soundId}`,
                                    className: `wr-item ${isSelected ? "active" : ""}`
                                },
                                    h("div", null,
                                        h("div", { style: { fontWeight: 600 } }, `${item.emojiName} ${item.name}`),
                                        h("div", { className: "wr-muted" }, item.guildName)
                                    ),
                                    h("div", { className: "wr-btn-row" },
                                        h("button", {
                                            type: "button",
                                            className: "wr-btn",
                                            onClick: () => playLocalAudioSrc(getSoundboardCdnUrl(item.soundId), settings.store.volume)
                                        }, "▶ معاينة"),
                                        h("button", {
                                            type: "button",
                                            className: `wr-btn ${isSelected ? "wr-btn-primary" : ""}`,
                                            onClick: () => {
                                                settings.store.soundboardSoundId = item.soundId;
                                                settings.store.soundboardGuildId = item.guildId;
                                                settings.store.soundboardSoundName = item.name;
                                                settings.store.soundSource = "soundboard";
                                                showSafeToast(`تم اختيار صوت الساوند بورد: ${item.name}`, "SUCCESS");
                                            }
                                        }, isSelected ? "✓ مختار" : "اختيار")
                                    )
                                );
                            })
                        )
                )
                : null,

            // Tab C: Upload from local device
            activeSourceTab === "custom"
                ? h("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } },
                    h("input", {
                        ref: fileInputRef,
                        type: "file",
                        accept: ".mp3,.wav,.ogg,.m4a,.aac,.flac,.webm,audio/*",
                        style: { display: "none" },
                        onChange: handleFilePicked
                    }),
                    h("div", { className: "wr-row" },
                        h("button", {
                            type: "button",
                            className: "wr-btn wr-btn-primary",
                            disabled: uploadBusy,
                            onClick: () => fileInputRef.current?.click()
                        }, uploadBusy ? "جاري الحفظ..." : "➕ إضافة ملف صوتي من جهازك"),
                        h("span", { className: "wr-muted" }, "الصيغ المدعومة: MP3, WAV, OGG, M4A, AAC, FLAC, WEBM (حتى 10MB)")
                    ),
                    customList.length === 0
                        ? h("div", { className: "wr-muted", style: { padding: "8px 0" } }, "لا توجد ملفات صوتية مضافة من جهازك بعد.")
                        : h("div", { className: "wr-list" },
                            customList.map(item => {
                                const isSelected = s.customSoundId === item.id;
                                return h("div", {
                                    key: item.id,
                                    className: `wr-item ${isSelected ? "active" : ""}`
                                },
                                    h("div", null,
                                        h("div", { style: { fontWeight: 600 } }, `📁 ${item.name}`),
                                        h("div", { className: "wr-muted" }, formatBytes(item.size))
                                    ),
                                    h("div", { className: "wr-btn-row" },
                                        h("button", {
                                            type: "button",
                                            className: "wr-btn",
                                            onClick: () => playLocalAudioSrc(item.dataUri, settings.store.volume)
                                        }, "▶ معاينة"),
                                        h("button", {
                                            type: "button",
                                            className: `wr-btn ${isSelected ? "wr-btn-primary" : ""}`,
                                            onClick: () => {
                                                settings.store.customSoundId = item.id;
                                                settings.store.soundSource = "custom";
                                            }
                                        }, isSelected ? "✓ مختار" : "اختيار"),
                                        h("button", {
                                            type: "button",
                                            className: "wr-btn wr-btn-danger",
                                            onClick: async () => {
                                                await deleteUploadedSound(item.id);
                                                setCustomSounds(await readCustomSoundsMap());
                                            }
                                        }, "حذف")
                                    )
                                );
                            })
                        )
                )
                : null
        )
    );
}

// ---------- Settings Definition ----------

function renderWaterReminderPanelComponent() {
    const R = getReactRef();
    if (!R || typeof R.createElement !== "function") return null;
    return R.createElement(WaterReminderSettingsPanel, null);
}

const settings = definePluginSettings({
    panel: {
        type: OptionType.COMPONENT,
        description: "واجهة إعدادات تذكير شرب الماء",
        component: renderWaterReminderPanelComponent
    },
    playbackMode: {
        type: OptionType.CUSTOM,
        default: "local"
    },
    reminderTitle: {
        type: OptionType.CUSTOM,
        default: DEFAULT_REMINDER_TITLE
    },
    reminderMessage: {
        type: OptionType.CUSTOM,
        default: DEFAULT_REMINDER_MESSAGE
    },
    intervalMinutes: {
        type: OptionType.CUSTOM,
        default: 45
    },
    soundSource: {
        type: OptionType.CUSTOM,
        default: "builtin"
    },
    builtinSoundId: {
        type: OptionType.CUSTOM,
        default: "water_drop"
    },
    discordSoundId: {
        type: OptionType.CUSTOM,
        default: "user_join"
    },
    soundboardSoundId: {
        type: OptionType.CUSTOM,
        default: ""
    },
    soundboardGuildId: {
        type: OptionType.CUSTOM,
        default: "0"
    },
    soundboardSoundName: {
        type: OptionType.CUSTOM,
        default: ""
    },
    customSoundId: {
        type: OptionType.CUSTOM,
        default: ""
    },
    volume: {
        type: OptionType.CUSTOM,
        default: 75
    },
    showNotification: {
        type: OptionType.CUSTOM,
        default: true
    },
    pauseWhenDeafened: {
        type: OptionType.CUSTOM,
        default: true
    },
    reminderActive: {
        type: OptionType.CUSTOM,
        default: true
    },
    vcFallbackToLocal: {
        type: OptionType.CUSTOM,
        default: true
    },
    dailyCount: {
        type: OptionType.CUSTOM,
        default: 0
    },
    dailyDate: {
        type: OptionType.CUSTOM,
        default: ""
    }
});

// ---------- Soundboard Context Menu Patch ----------

function soundButtonContextPatch(children, ctx) {
    try {
        const sound = ctx && ctx.sound;
        if (!sound || !sound.soundId || !Array.isArray(children)) return;
        const c = getCommonRef();
        const R = getReactRef();
        const Menu = c.Menu;
        if (!R || !Menu || !Menu.MenuGroup || !Menu.MenuItem) return;

        children.push(
            R.createElement(
                Menu.MenuGroup,
                null,
                R.createElement(Menu.MenuItem, {
                    id: "water-reminder-set-sound",
                    label: "💧 تعيين لتذكير شرب الماء",
                    action: () => {
                        settings.store.soundboardSoundId = String(sound.soundId);
                        settings.store.soundboardGuildId = sound.guildId ? String(sound.guildId) : "0";
                        settings.store.soundboardSoundName = String(sound.name || sound.soundId);
                        settings.store.soundSource = "soundboard";
                        showSafeToast(`💧 تم تعيين "${settings.store.soundboardSoundName}" لتذكير شرب الماء!`, "SUCCESS");
                        notifyUi();
                    }
                })
            )
        );
    } catch {}
}

// ---------- Plugin Export (Must stay last because evalUserPlugin rewrites `export default` to `return`) ----------

export default definePlugin({
    name: PLUGIN_NAME,
    description: "تذكير دوري لشرب الماء بأصوات مدمجة أو من الساوند بورد أو من جهازك، محلياً أو داخل الروم الصوتي 💧",
    authors: [{ name: "iMAboud", id: 0n }],
    tags: ["Utility", "Voice", "Fun"],
    startAt: StartAt?.WebpackReady || "WebpackReady",
    settings,
    contextMenus: {
        "sound-button-context": soundButtonContextPatch
    },

    start() {
        if (pluginStarted) return;
        pluginStarted = true;
        ensureTodayCounter();
        injectPluginStyles();
        startTimerLoop();
    },

    stop() {
        pluginStarted = false;
        if (tickTimer) {
            clearInterval(tickTimer);
            tickTimer = null;
        }
        stopCurrentAudio();
        if (sharedAudioCtx && typeof sharedAudioCtx.close === "function") {
            try {
                sharedAudioCtx.close();
            } catch {}
            sharedAudioCtx = null;
        }
        removePluginStyles();
        uiSubscribers.clear();
    }
});
