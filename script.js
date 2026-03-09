const DEFAULTS = {
  focus: 25,
  short: 5,
  long: 15,
  longBreakAfter: 4,
  alarm: "on",
  theme: "sunset"
};

let settings = loadSettings();
let mode = "focus";
let timeLeft = settings.focus * 60;
let timerId = null;
let isRunning = false;
let completedPomodoros = 0;

const timerDisplay = document.getElementById("timerDisplay");
const modeButtons = document.querySelectorAll(".mode-btn");
const startPauseBtn = document.getElementById("startPauseBtn");
const skipBtn = document.getElementById("skipBtn");
const popoutBtn = document.getElementById("popoutBtn");
const settingsBtn = document.getElementById("settingsBtn");
const settingsModal = document.getElementById("settingsModal");
const cancelSettings = document.getElementById("cancelSettings");
const saveSettings = document.getElementById("saveSettings");
const resetDefaults = document.getElementById("resetDefaults");
const phaseLabel = document.getElementById("phaseLabel");
const completedCount = document.getElementById("completedCount");
const cycleDots = document.getElementById("cycleDots");
const tabButtons = document.querySelectorAll(".tab-btn");
const tabContents = document.querySelectorAll(".tab-content");

const focusMinutes = document.getElementById("focusMinutes");
const shortMinutes = document.getElementById("shortMinutes");
const longMinutes = document.getElementById("longMinutes");
const longBreakAfter = document.getElementById("longBreakAfter");
const bgStyle = document.getElementById("bgStyle");
const alarmToggle = document.getElementById("alarmToggle");

applyTheme(settings.theme);
syncSettingsInputs();
updateDisplay();
updatePhaseUI();
updateDots();

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const selectedMode = btn.dataset.mode;
    switchMode(selectedMode);
  });
});

startPauseBtn.addEventListener("click", () => {
  if (isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
});

skipBtn.addEventListener("click", () => {
  completeCurrentPhase();
});

popoutBtn.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    try {
      await document.documentElement.requestFullscreen();
    } catch (err) {
      console.error("Fullscreen failed:", err);
    }
  } else {
    document.exitFullscreen();
  }
});

settingsBtn.addEventListener("click", () => {
  settingsModal.classList.remove("hidden");
});

cancelSettings.addEventListener("click", () => {
  syncSettingsInputs();
  settingsModal.classList.add("hidden");
});

saveSettings.addEventListener("click", () => {
  settings.focus = clampInt(focusMinutes.value, 1, 120, DEFAULTS.focus);
  settings.short = clampInt(shortMinutes.value, 1, 60, DEFAULTS.short);
  settings.long = clampInt(longMinutes.value, 1, 120, DEFAULTS.long);
  settings.longBreakAfter = clampInt(longBreakAfter.value, 1, 12, DEFAULTS.longBreakAfter);
  settings.theme = bgStyle.value;
  settings.alarm = alarmToggle.value;

  saveSettingsToStorage(settings);
  applyTheme(settings.theme);

  if (mode === "focus") timeLeft = settings.focus * 60;
  if (mode === "short") timeLeft = settings.short * 60;
  if (mode === "long") timeLeft = settings.long * 60;

  pauseTimer();
  updateDisplay();
  updateDots();
  settingsModal.classList.add("hidden");
});

resetDefaults.addEventListener("click", () => {
  settings = { ...DEFAULTS };
  saveSettingsToStorage(settings);
  applyTheme(settings.theme);
  syncSettingsInputs();
  switchMode("focus");
  completedPomodoros = 0;
  completedCount.textContent = completedPomodoros;
  updateDots();
});

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const tabId = btn.dataset.tab;
    tabButtons.forEach((b) => b.classList.remove("active"));
    tabContents.forEach((c) => c.classList.remove("active"));

    btn.classList.add("active");
    document.getElementById(tabId).classList.add("active");
  });
});

function startTimer() {
  if (timerId) return;

  isRunning = true;
  startPauseBtn.textContent = "❚❚";

  timerId = setInterval(() => {
    timeLeft--;
    updateDisplay();

    if (timeLeft <= 0) {
      pauseTimer();
      playAlarm();
      completeCurrentPhase();
    }
  }, 1000);
}

function pauseTimer() {
  isRunning = false;
  startPauseBtn.textContent = "▶";
  clearInterval(timerId);
  timerId = null;
}

function switchMode(newMode) {
  pauseTimer();
  mode = newMode;

  if (mode === "focus") timeLeft = settings.focus * 60;
  if (mode === "short") timeLeft = settings.short * 60;
  if (mode === "long") timeLeft = settings.long * 60;

  modeButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });

  updateDisplay();
  updatePhaseUI();
}

function completeCurrentPhase() {
  if (mode === "focus") {
    completedPomodoros++;
    completedCount.textContent = completedPomodoros;

    if (completedPomodoros % settings.longBreakAfter === 0) {
      switchMode("long");
    } else {
      switchMode("short");
    }
  } else {
    switchMode("focus");
  }

  updateDots();
}

function updateDisplay() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  document.title = `${timerDisplay.textContent} - ${labelForMode(mode)}`;
}

function updatePhaseUI() {
  phaseLabel.textContent = labelForMode(mode);
}

function updateDots() {
  cycleDots.innerHTML = "";
  for (let i = 0; i < settings.longBreakAfter; i++) {
    const dot = document.createElement("span");
    dot.className = "dot";
    if (i === completedPomodoros % settings.longBreakAfter) {
      dot.classList.add("active");
    }
    cycleDots.appendChild(dot);
  }
}

function labelForMode(currentMode) {
  if (currentMode === "focus") return "Focus";
  if (currentMode === "short") return "Short Break";
  return "Long Break";
}

function loadSettings() {
  const saved = localStorage.getItem("pomodoroSettings");
  if (!saved) return { ...DEFAULTS };

  try {
    return { ...DEFAULTS, ...JSON.parse(saved) };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveSettingsToStorage(newSettings) {
  localStorage.setItem("pomodoroSettings", JSON.stringify(newSettings));
}

function syncSettingsInputs() {
  focusMinutes.value = settings.focus;
  shortMinutes.value = settings.short;
  longMinutes.value = settings.long;
  longBreakAfter.value = settings.longBreakAfter;
  bgStyle.value = settings.theme;
  alarmToggle.value = settings.alarm;
}

function applyTheme(theme) {
  document.body.classList.remove("theme-midnight", "theme-forest");
  if (theme === "midnight") document.body.classList.add("theme-midnight");
  if (theme === "forest") document.body.classList.add("theme-forest");
}

function clampInt(value, min, max, fallback) {
  const num = parseInt(value, 10);
  if (Number.isNaN(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function playAlarm() {
  if (settings.alarm !== "on") return;

  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(880, ctx.currentTime);
  gainNode.gain.setValueAtTime(0.15, ctx.currentTime);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start();
  oscillator.stop(ctx.currentTime + 0.25);
}
