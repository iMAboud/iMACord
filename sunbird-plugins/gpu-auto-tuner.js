// @description Hardware-aware GPU & stream codec auto-tuner for Discord Phoenix (by iMCord)
// @version 1.0.0
// @author iMCord

const DEFAULT_PROFILE = /*__IMCORD_GPU_PROFILE_START__*/{"gpuName":"Auto-Detect (run iMCord Optimize GPU)","vendorName":"Unknown","vramMb":0,"tierId":"auto","tierLabel":"Auto Profile","encodeEngines":1,"mode":"balanced","videoCodec":"H265","fallbackVideoCodec":"H264","audioCodec":"opus","forceCodec":false,"summary":"Run 'Optimize GPU' in iMCord Installer to auto-tune Discord Phoenix for your exact GPU hardware."}/*__IMCORD_GPU_PROFILE_END__*/;

const EXPERIMENTS_CHECKLIST = [
  "2026-03-surface-direct-renderer -> Enabled (Direct D3D11 preview, removes 3D shader conversion)",
  "2026-07-nvenc-reconstructed-frames -> Disabled / Treatment 0 (Stops NVENC VMAF recon overhead)",
  "2026-11-screen-share-dtx -> Enabled (Near 0-1% GPU when screen is static)",
  "2026-10-desktop-game-perf -> Enabled (Gaming & stream GPU scheduler optimization)",
  "2026-07-reduce-leave-call-gpu -> Enabled (Releases GPU surfaces immediately after call)",
  "2026-12-vmaf-on-the-gpu -> Disabled (Keep VMAF off GPU shaders)",
];

let panel = null;
let savedPos = null;
let streamQualityHandle = null;

function applyStreamQualityUnlock(enabled) {
  if (streamQualityHandle) {
    try { streamQualityHandle(); } catch {}
    streamQualityHandle = null;
  }
  if (enabled && typeof phoenix.ui.unlockStreamQuality === "function") {
    try {
      streamQualityHandle = phoenix.ui.unlockStreamQuality();
    } catch (err) {
      phoenix.log.warn("unlockStreamQuality unavailable: " + String(err));
    }
  }
}

const settings = phoenix.settings.define({
  infoNotice: {
    type: "notice",
    title: "Detected GPU: " + (DEFAULT_PROFILE.gpuName || "Unknown GPU"),
    description:
      (DEFAULT_PROFILE.tierLabel || "Auto Profile") +
      " | Codec: " + (DEFAULT_PROFILE.videoCodec || "auto") +
      (DEFAULT_PROFILE.fallbackVideoCodec && DEFAULT_PROFILE.fallbackVideoCodec !== "none"
        ? " (fallback: " + DEFAULT_PROFILE.fallbackVideoCodec + ")"
        : "") +
      " | Mode: " + (DEFAULT_PROFILE.mode || "balanced"),
  },
  detectedGpu: {
    type: "text",
    title: "Detected GPU Hardware",
    description: "Auto-detected by iMCord Beta via DXGI. Re-run 'Optimize GPU' in iMCord Installer after hardware changes.",
    default: DEFAULT_PROFILE.gpuName || "Not detected yet",
  },
  gpuTier: {
    type: "text",
    title: "Hardware Tier & Engine",
    description: "Encoder architecture and hardware capability classification.",
    default: DEFAULT_PROFILE.tierLabel || "Auto",
  },
  activeCodec: {
    type: "text",
    title: "Applied Stream Codec Profile",
    description: "Synced with stream-codec-selector. Change anytime in Settings -> Sunbird -> stream-codec-selector.",
    default:
      (DEFAULT_PROFILE.videoCodec || "auto") +
      (DEFAULT_PROFILE.fallbackVideoCodec && DEFAULT_PROFILE.fallbackVideoCodec !== "none"
        ? " -> " + DEFAULT_PROFILE.fallbackVideoCodec
        : "") +
      " / " + (DEFAULT_PROFILE.audioCodec || "opus") +
      (DEFAULT_PROFILE.forceCodec ? " (forced)" : ""),
  },
  presetMode: {
    type: "select",
    title: "Target Tuning Profile",
    description: "Reference profile applied by iMCord Installer. Re-run iMCord 'Optimize GPU' to switch system-wide codec & device_prefs.",
    default: DEFAULT_PROFILE.mode || "balanced",
    options: [
      { value: "balanced", label: "Balanced (Lowest 3D + Sharp Quality)" },
      { value: "ultra", label: "Ultra Quality (AV1 / Max Fidelity)" },
      { value: "low-gpu", label: "Minimum GPU (Lowest Encode Load)" },
    ],
    onChange(mode) {
      const cmd = "iMCordCLI.exe -phoenix-optimize-gpu -gpu-mode " + mode;
      phoenix.ui.toast("Selected " + mode + " - run 'Optimize GPU' in iMCord or: " + cmd);
      if (panel) panel.update({ title: "iMCord GPU Auto-Tuner", sections: buildSections() });
    },
  },
  unlockStreamQuality: {
    type: "switch",
    title: "Unlock Stream Quality (1080p / Source 60fps)",
    description: "Unlocks high-resolution & 60fps Go Live options natively on Desktop Phoenix.",
    default: true,
    onChange(val) {
      applyStreamQualityUnlock(val);
    },
  },
  startupNotice: {
    type: "switch",
    title: "Show Startup GPU Profile Toast",
    description: "Briefly displays your active GPU tuning profile when Discord Phoenix starts.",
    default: false,
  },
  openPanelBtn: {
    type: "button",
    title: "Open GPU Auto-Tuner Panel",
    description: "View GPU profile, low-3D tips, and recommended Experiments (shortcut: Alt+G or /gpu)",
    onPress() { openPanel(); },
  },
  copyExperimentsBtn: {
    type: "button",
    title: "Copy Recommended Experiments Checklist",
    description: "Copies the exact Phoenix Experiments names to toggle in Settings -> Experiments.",
    onPress() { copyExperiments(); },
  },
});

function copyExperiments() {
  const text =
    "iMCord Phoenix GPU Experiments (" + (settings.detectedGpu || DEFAULT_PROFILE.gpuName) + "):\n" +
    EXPERIMENTS_CHECKLIST.map(function (line) { return "- " + line; }).join("\n");
  try {
    phoenix.ui.copy(text);
    phoenix.ui.toast("Copied Phoenix GPU Experiments checklist!");
  } catch (err) {
    phoenix.log.error("Clipboard copy failed: " + String(err));
  }
}

function copyRetuneCommand() {
  const mode = settings.presetMode || DEFAULT_PROFILE.mode || "balanced";
  const cmd = "iMCordCLI.exe -phoenix-optimize-gpu -gpu-mode " + mode;
  try {
    phoenix.ui.copy(cmd);
    phoenix.ui.toast("Copied: " + cmd);
  } catch (err) {
    phoenix.log.error("Clipboard copy failed: " + String(err));
  }
}

function buildSections() {
  const gpu = settings.detectedGpu || DEFAULT_PROFILE.gpuName || "Unknown GPU";
  const tier = settings.gpuTier || DEFAULT_PROFILE.tierLabel || "Auto";
  const codec = settings.activeCodec || DEFAULT_PROFILE.videoCodec || "auto";
  const mode = settings.presetMode || DEFAULT_PROFILE.mode || "balanced";
  const vram = DEFAULT_PROFILE.vramMb ? (" | " + Math.round(DEFAULT_PROFILE.vramMb / 1024 * 10) / 10 + " GB VRAM") : "";
  const note = DEFAULT_PROFILE.summary || "Auto-tuned codec & device_prefs for lowest 3D GPU overhead and sharp stream quality.";

  return [
    {
      type: "text",
      text: "GPU: " + gpu + vram + "\nTier: " + tier + "\nCodec: " + codec + " [" + mode + "]",
    },
    {
      type: "text",
      text: note + "\n\nTip: Right-click your stream preview -> Hide Preview to keep 3D GPU under 1% (Task Manager 'Video Encode' runs on the separate hardware encoder chip).",
    },
    {
      type: "text",
      text: "Recommended Settings -> Experiments:\n" + EXPERIMENTS_CHECKLIST.map(function (x) { return "- " + x; }).join("\n"),
    },
    {
      type: "buttons",
      align: "spread",
      buttons: [
        { label: "Copy Experiments", primary: true, onPress: copyExperiments },
        { label: "Copy Re-Tune CLI", onPress: copyRetuneCommand },
      ],
    },
  ];
}

function openPanel() {
  if (panel) {
    panel.update({ title: "iMCord GPU Auto-Tuner", sections: buildSections() });
    return;
  }
  const win = phoenix.ui.windowSize ? phoenix.ui.windowSize() : null;
  const x = savedPos ? savedPos.x : (win ? Math.max(20, win.width - 390) : 40);
  const y = savedPos ? savedPos.y : (win ? Math.max(60, Math.floor((win.height - 360) / 2)) : 80);
  panel = phoenix.ui.showFloatingPanel({
    title: "iMCord GPU Auto-Tuner",
    width: 360,
    drag: "panel",
    x: x,
    y: y,
    sections: buildSections(),
    onMove: function (nx, ny) { savedPos = { x: nx, y: ny }; },
    onClose: function () { panel = null; },
  });
}

function closePanel() {
  if (!panel) return;
  try { panel.close(); } catch {}
  panel = null;
}

applyStreamQualityUnlock(settings.unlockStreamQuality !== false);

phoenix.log.info(
  "[iMCord GPU Auto-Tuner] Active for " +
    (settings.detectedGpu || DEFAULT_PROFILE.gpuName || "Unknown GPU") +
    " -> " +
    (settings.activeCodec || DEFAULT_PROFILE.videoCodec || "auto")
);

if (settings.startupNotice) {
  phoenix.ui.toast(
    "GPU Tuner: " + (DEFAULT_PROFILE.videoCodec || "auto") + " (" + (DEFAULT_PROFILE.gpuName || "Auto") + ")"
  );
}

if (phoenix.ui.addShortcut) {
  phoenix.ui.addShortcut({
    key: "g",
    alt: true,
    run: function () { panel ? closePanel() : openPanel(); },
  });
}

phoenix.commands.register({
  name: "gpu",
  description: "Open iMCord GPU Auto-Tuner status & optimization checklist",
  execute: function () {
    panel ? closePanel() : openPanel();
  },
});

phoenix.onUnload(function () {
  closePanel();
  applyStreamQualityUnlock(false);
});
