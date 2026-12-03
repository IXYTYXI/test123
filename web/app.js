"use strict";

const workspace = document.querySelector(".workspace");
const form = document.querySelector("#duration-form");
const presetGroup = document.querySelector("#presets");
const customGroup = document.querySelector("#custom");
const presets = [...presetGroup.querySelectorAll("button")];
const fields = [...customGroup.querySelectorAll("input")];
const [hours, minutes, seconds] = fields;
const errorText = document.querySelector("#duration-error");
const digits = document.querySelector("#digits");
const stateText = document.querySelector("#state");
const dialRing = document.querySelector("#dial-ring");
const progressBar = document.querySelector("#progress-bar");
const progressText = document.querySelector("#progress-text");
const primaryButton = document.querySelector("#primary");
const primaryLabel = document.querySelector("#primary-label");
const resetButton = document.querySelector("#reset");
const soundButton = document.querySelector("#sound");

const number = new Intl.NumberFormat("zh-CN", { minimumIntegerDigits: 2, useGrouping: false });
const percent = new Intl.NumberFormat("zh-CN", { style: "percent", maximumFractionDigits: 0 });
const statusLabels = {
  ready: ["准备就绪", "开始倒计时"],
  running: ["计时中", "暂停"],
  paused: ["已暂停", "继续倒计时"],
  done: ["时间到", "再计一次"],
};

let mode = "ready";
let durationMs = 5 * 60 * 1000;
let remainingMs = durationMs;
let deadline = 0;
let intervalId;
let soundEnabled = true;
let audioContext;

function readDuration() {
  const values = fields.map((field) => field.value === "" ? 0 : field.valueAsNumber);
  const invalidIndex = fields.findIndex((field, index) =>
    field.validity.badInput || !Number.isInteger(values[index]) || values[index] < 0 || values[index] > Number(field.max)
  );

  if (invalidIndex !== -1) {
    const field = fields[invalidIndex];
    return { field, message: `请输入 0 到 ${field.max} 之间的整数。` };
  }

  const [wholeHours, wholeMinutes, wholeSeconds] = values;
  const total = (wholeHours * 3600 + wholeMinutes * 60 + wholeSeconds) * 1000;
  if (total === 0) {
    return { field: seconds, message: "请设置至少 1 秒的倒计时。" };
  }

  return { total };
}

function showError(result) {
  errorText.textContent = result.message ?? "";
  for (const field of fields) {
    if (field === result.field) {
      field.setAttribute("aria-invalid", "true");
    } else {
      field.removeAttribute("aria-invalid");
    }
  }
}

function renderTime() {
  const wholeSeconds = Math.ceil(remainingMs / 1000);
  const readout = durationMs === 0
    ? "––:––:––"
    : [
        Math.floor(wholeSeconds / 3600),
        Math.floor(wholeSeconds / 60) % 60,
        wholeSeconds % 60,
      ].map((part) => number.format(part)).join(":");

  if (digits.textContent !== readout) {
    digits.textContent = readout;
  }

  const remaining = durationMs > 0 ? remainingMs / durationMs : 0;
  const elapsedMs = durationMs - remainingMs;
  const elapsed = durationMs > 0 ? elapsedMs / durationMs : 0;
  const completedPercent = durationMs > 0 ? Math.floor(elapsedMs * 100 / durationMs) / 100 : 0;
  const progress = percent.format(completedPercent);
  dialRing.style.setProperty("--remaining", `${remaining * 100}%`);
  progressBar.style.width = `${elapsed * 100}%`;
  if (progressText.textContent !== progress) {
    progressText.textContent = progress;
  }
}

function renderControls() {
  workspace.dataset.state = mode;
  const [status, action] = statusLabels[mode];
  const statusLabel = mode === "ready" && durationMs === 0 ? "等待设置" : status;
  if (stateText.textContent !== statusLabel) {
    stateText.textContent = statusLabel;
  }
  primaryLabel.textContent = action;
  presetGroup.disabled = customGroup.disabled = mode === "running" || mode === "paused";
  resetButton.disabled = mode === "ready";

  for (const preset of presets) {
    preset.setAttribute("aria-pressed", String(durationMs === Number(preset.dataset.minutes) * 60 * 1000));
  }
}

function stopTicking() {
  window.clearInterval(intervalId);
  intervalId = undefined;
}

function prepareAudio() {
  if (!soundEnabled || !window.AudioContext) {
    return;
  }
  audioContext ??= new AudioContext();
  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {
      // The visual completion status still works when the browser blocks audio.
    });
  }
}

function playCompletionSound() {
  if (!soundEnabled || audioContext?.state !== "running") {
    return;
  }

  const start = audioContext.currentTime;
  const notes = [660, 880, 1100];
  for (const [index, frequency] of notes.entries()) {
    const at = start + index * 0.13;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.001, at);
    volume.gain.exponentialRampToValueAtTime(0.16, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.19);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.20);
  }
}

function tick() {
  if (mode !== "running") {
    return;
  }
  remainingMs = Math.max(0, Math.min(durationMs, deadline - Date.now()));
  if (remainingMs === 0) {
    stopTicking();
    mode = "done";
    renderControls();
    playCompletionSound();
  }
  renderTime();
}

function previewDuration(result) {
  durationMs = result.total ?? 0;
  remainingMs = durationMs;
  mode = "ready";
  renderControls();
  renderTime();
}

presetGroup.addEventListener("click", (event) => {
  const preset = event.target.closest("button[data-minutes]");
  if (!preset) {
    return;
  }
  hours.value = "0";
  minutes.value = preset.dataset.minutes;
  seconds.value = "0";
  const result = readDuration();
  showError(result);
  previewDuration(result);
});

customGroup.addEventListener("input", () => {
  const result = readDuration();
  if (errorText.textContent) {
    showError(result);
  }
  previewDuration(result);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  if (mode === "running") {
    tick();
    if (mode === "running") {
      stopTicking();
      mode = "paused";
      renderControls();
    }
    return;
  }

  if (mode !== "paused") {
    const result = readDuration();
    showError(result);
    if (result.field) {
      result.field.focus();
      return;
    }
    durationMs = remainingMs = result.total;
  }

  if (fields.includes(document.activeElement)) {
    primaryButton.focus();
  }
  prepareAudio();
  deadline = Date.now() + remainingMs;
  mode = "running";
  renderControls();
  renderTime();
  intervalId = window.setInterval(tick, 125);
});

resetButton.addEventListener("click", () => {
  stopTicking();
  primaryButton.focus();
  previewDuration(readDuration());
});

soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
  if (soundEnabled) {
    prepareAudio();
  }
});

document.addEventListener("visibilitychange", tick);
