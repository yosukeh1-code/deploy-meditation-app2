const patterns = {
  box: {
    label: "Box 4-4-4-4",
    phases: [
      { name: "Inhale", sec: 4, scale: 1.06 },
      { name: "Hold", sec: 4, scale: 1.02 },
      { name: "Exhale", sec: 4, scale: 0.94 },
      { name: "Hold", sec: 4, scale: 1.0 }
    ]
  },
  coherent: {
    label: "Coherent 5-5",
    phases: [
      { name: "Inhale", sec: 5, scale: 1.08 },
      { name: "Exhale", sec: 5, scale: 0.92 }
    ]
  },
  "478": {
    label: "4-7-8",
    phases: [
      { name: "Inhale", sec: 4, scale: 1.06 },
      { name: "Hold", sec: 7, scale: 1.02 },
      { name: "Exhale", sec: 8, scale: 0.92 }
    ]
  },
  grounding: {
    label: "Grounding 6-2-8",
    phases: [
      { name: "Inhale", sec: 6, scale: 1.08 },
      { name: "Hold", sec: 2, scale: 1.02 },
      { name: "Exhale", sec: 8, scale: 0.9 }
    ]
  }
};

const guidanceMap = {
  Inhale: "Breathe in slowly through the nose.",
  Exhale: "Let the breath fall out, unforced.",
  Hold: "Hold softly, keep the face relaxed."
};

const breathCountModeLabels = {
  inhale: "inhale",
  exhale: "exhale",
  cycle: "cycle"
};

const elements = {
  durationPills: document.querySelectorAll(".pill"),
  customMinutes: document.getElementById("customMinutes"),
  applyCustom: document.getElementById("applyCustom"),
  patternSelect: document.getElementById("patternSelect"),
  breathOn: document.getElementById("breathOn"),
  countSupportOn: document.getElementById("countSupportOn"),
  countMode: document.getElementById("countMode"),
  targetBreaths: document.getElementById("targetBreaths"),
  intention: document.getElementById("intention"),
  bellOn: document.getElementById("bellOn"),
  toneOn: document.getElementById("toneOn"),
  toneVolume: document.getElementById("toneVolume"),
  startBtn: document.getElementById("startBtn"),
  pauseBtn: document.getElementById("pauseBtn"),
  resetBtn: document.getElementById("resetBtn"),
  timeLeft: document.getElementById("timeLeft"),
  phaseLabel: document.getElementById("phaseLabel"),
  orb: document.getElementById("orb"),
  breathPhase: document.getElementById("breathPhase"),
  guidance: document.getElementById("guidance"),
  cyclesDone: document.getElementById("cyclesDone"),
  breathsDone: document.getElementById("breathsDone"),
  patternLabel: document.getElementById("patternLabel"),
  sessionState: document.getElementById("sessionState"),
  historyList: document.getElementById("historyList"),
  todayMinutes: document.getElementById("todayMinutes"),
  sessionCount: document.getElementById("sessionCount"),
  lastSession: document.getElementById("lastSession")
};

const ring = document.querySelector(".progress-ring__circle");
const ringRadius = ring.r.baseVal.value;
const ringCircumference = 2 * Math.PI * ringRadius;
ring.style.strokeDasharray = `${ringCircumference} ${ringCircumference}`;
ring.style.strokeDashoffset = `${ringCircumference}`;

let totalSeconds = 10 * 60;
let remainingSeconds = totalSeconds;
let timerId = null;
let running = false;
let paused = false;
let breathTimeoutId = null;
let breathIntervalId = null;
let currentPhaseIndex = 0;
let cycles = 0;
let breathCount = 0;
let targetBreathCount = 30;
let breathGoalReached = false;
let patternKey = "box";
let audioCtx = null;
let toneOscillator = null;
let toneGain = null;
let toneFilter = null;

function formatTime(value) {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateProgress() {
  const ratio = totalSeconds === 0 ? 0 : remainingSeconds / totalSeconds;
  const offset = ringCircumference * (1 - ratio);
  ring.style.strokeDashoffset = `${offset}`;
}

function updateTimeDisplay() {
  elements.timeLeft.textContent = formatTime(remainingSeconds);
  updateProgress();
}

function setActivePill(minutes) {
  elements.durationPills.forEach((pill) => {
    const isMatch = Number(pill.dataset.min) === minutes;
    pill.classList.toggle("active", isMatch);
  });
}

function setDuration(minutes) {
  totalSeconds = minutes * 60;
  remainingSeconds = totalSeconds;
  updateTimeDisplay();
  setActivePill(minutes);
  elements.customMinutes.value = minutes;
}

function updateControls() {
  elements.startBtn.disabled = running;
  elements.pauseBtn.disabled = !running;
  elements.pauseBtn.textContent = paused ? "Continue" : "Pause";
  const canReset = running || remainingSeconds !== totalSeconds;
  elements.resetBtn.disabled = !canReset;

  const disableControls = running;
  elements.durationPills.forEach((pill) => {
    pill.classList.toggle("disabled-control", disableControls);
    pill.disabled = disableControls;
  });
  elements.customMinutes.disabled = disableControls;
  elements.applyCustom.disabled = disableControls;
  elements.patternSelect.disabled = disableControls;
  elements.countSupportOn.disabled = disableControls;

  const disableCountConfig = disableControls || !elements.countSupportOn.checked;
  elements.countMode.disabled = disableCountConfig;
  elements.targetBreaths.disabled = disableCountConfig;
}

function setSessionState(label) {
  elements.sessionState.textContent = label;
}

function setBreathIdle() {
  elements.breathPhase.textContent = "Settle In";
  elements.guidance.textContent =
    "Find a comfortable posture. Let the jaw loosen and shoulders soften.";
  elements.phaseLabel.textContent = "Ready";
  elements.orb.style.setProperty("--orb-scale", 1);
  elements.orb.classList.remove("glow");
}

function sanitizeTargetBreaths() {
  const parsed = Number(elements.targetBreaths.value);
  const safeValue = Number.isFinite(parsed) ? parsed : targetBreathCount;
  targetBreathCount = Math.min(300, Math.max(1, Math.round(safeValue)));
  elements.targetBreaths.value = String(targetBreathCount);
}

function updateBreathCountDisplay() {
  if (!elements.countSupportOn.checked) {
    elements.breathsDone.textContent = "Off";
    elements.breathsDone.classList.remove("goal-reached");
    return;
  }

  elements.breathsDone.textContent = `${breathCount} / ${targetBreathCount}`;
  elements.breathsDone.classList.toggle("goal-reached", breathGoalReached);
}

function resetBreathCount() {
  sanitizeTargetBreaths();
  breathCount = 0;
  breathGoalReached = false;
  updateBreathCountDisplay();
}

function getCountModePhaseName() {
  if (elements.countMode.value === "inhale") {
    return "Inhale";
  }
  if (elements.countMode.value === "exhale") {
    return "Exhale";
  }
  return null;
}

function maybeCountBreath(triggerType, phaseName) {
  if (!elements.countSupportOn.checked) {
    return;
  }

  const mode = elements.countMode.value;
  const onCycleMode = mode === "cycle";
  const cycleTrigger = triggerType === "cycle";
  const phaseTrigger = triggerType === "phase";

  if ((onCycleMode && !cycleTrigger) || (!onCycleMode && !phaseTrigger)) {
    return;
  }
  if (phaseTrigger && phaseName !== getCountModePhaseName()) {
    return;
  }

  breathCount += 1;

  if (!breathGoalReached && breathCount >= targetBreathCount) {
    breathGoalReached = true;
    elements.guidance.textContent = "Breath target reached. Stay with this steady rhythm.";
    if (elements.bellOn.checked) {
      playChime();
    }
  }

  updateBreathCountDisplay();
}

function clearBreathTimers() {
  if (breathTimeoutId) {
    clearTimeout(breathTimeoutId);
    breathTimeoutId = null;
  }
  if (breathIntervalId) {
    clearInterval(breathIntervalId);
    breathIntervalId = null;
  }
}

function setBreathPhase(phase, timeLeft) {
  const timeLabel = timeLeft !== undefined ? ` • ${timeLeft}s` : "";
  elements.phaseLabel.textContent = `${phase.name}${timeLabel}`;
  elements.breathPhase.textContent = phase.name;
  elements.guidance.textContent = guidanceMap[phase.name] || "Breathe slowly.";
  elements.orb.style.setProperty("--orb-scale", phase.scale);
  elements.orb.style.transitionDuration = `${phase.sec}s`;
  elements.orb.classList.toggle("glow", phase.name === "Exhale");
}

function startBreathing(resetCycles = true) {
  clearBreathTimers();
  if (resetCycles) {
    cycles = 0;
    elements.cyclesDone.textContent = "0";
    resetBreathCount();
  }
  currentPhaseIndex = 0;
  runPhase();
}

function runPhase() {
  if (!running || paused || !elements.breathOn.checked) {
    return;
  }

  const pattern = patterns[patternKey];
  const phase = pattern.phases[currentPhaseIndex];
  let remaining = phase.sec;
  setBreathPhase(phase, remaining);
  maybeCountBreath("phase", phase.name);

  breathIntervalId = setInterval(() => {
    remaining -= 1;
    if (remaining >= 0) {
      setBreathPhase(phase, remaining);
    }
  }, 1000);

  breathTimeoutId = setTimeout(() => {
    clearInterval(breathIntervalId);
    breathIntervalId = null;

    currentPhaseIndex += 1;
    if (currentPhaseIndex >= pattern.phases.length) {
      currentPhaseIndex = 0;
      cycles += 1;
      elements.cyclesDone.textContent = String(cycles);
      maybeCountBreath("cycle");
    }
    runPhase();
  }, phase.sec * 1000);
}

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function playChime() {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(432, now);
  osc.frequency.exponentialRampToValueAtTime(660, now + 0.6);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.18, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.25);
}

function startTone() {
  if (toneOscillator) {
    return;
  }
  const ctx = getAudioContext();
  toneOscillator = ctx.createOscillator();
  toneGain = ctx.createGain();
  toneFilter = ctx.createBiquadFilter();

  toneFilter.type = "lowpass";
  toneFilter.frequency.value = 320;
  toneOscillator.type = "sine";
  toneOscillator.frequency.value = 136.1;

  const volume = Number(elements.toneVolume.value) / 100;
  toneGain.gain.value = volume * 0.05;

  toneOscillator.connect(toneFilter).connect(toneGain).connect(ctx.destination);
  toneOscillator.start();
}

function stopTone() {
  if (toneOscillator) {
    toneOscillator.stop();
    toneOscillator.disconnect();
    toneOscillator = null;
  }
  if (toneGain) {
    toneGain.disconnect();
    toneGain = null;
  }
  if (toneFilter) {
    toneFilter.disconnect();
    toneFilter = null;
  }
}

function updateToneVolume() {
  if (toneGain) {
    const volume = Number(elements.toneVolume.value) / 100;
    toneGain.gain.value = volume * 0.05;
  }
}

function startTimer() {
  timerId = setInterval(() => {
    if (!running || paused) {
      return;
    }

    remainingSeconds = Math.max(remainingSeconds - 1, 0);
    updateTimeDisplay();

    if (remainingSeconds <= 0) {
      completeSession();
    }
  }, 1000);
}

function startSession() {
  if (running) {
    return;
  }

  resetBreathCount();
  remainingSeconds = totalSeconds;
  updateTimeDisplay();
  running = true;
  paused = false;
  cycles = 0;
  elements.cyclesDone.textContent = "0";
  setSessionState("Active");

  if (elements.bellOn.checked) {
    playChime();
  }
  if (elements.breathOn.checked) {
    startBreathing(true);
  } else {
    setBreathIdle();
  }
  if (elements.toneOn.checked) {
    startTone();
  }

  startTimer();
  updateControls();
}

function pauseSession() {
  if (!running) {
    return;
  }
  paused = !paused;
  if (paused) {
    clearBreathTimers();
    setSessionState("Paused");
    elements.phaseLabel.textContent = "Paused";
  } else {
    setSessionState("Active");
    if (elements.breathOn.checked) {
      startBreathing(false);
    }
  }
  updateControls();
}

function resetSession() {
  running = false;
  paused = false;
  clearInterval(timerId);
  timerId = null;
  clearBreathTimers();
  stopTone();
  remainingSeconds = totalSeconds;
  updateTimeDisplay();
  setSessionState("Idle");
  setBreathIdle();
  resetBreathCount();
  updateControls();
}

function completeSession() {
  running = false;
  paused = false;
  clearInterval(timerId);
  timerId = null;
  clearBreathTimers();
  setSessionState("Complete");
  elements.phaseLabel.textContent = "Complete";
  elements.breathPhase.textContent = "Complete";
  elements.guidance.textContent = "Notice how your body feels right now.";
  if (elements.bellOn.checked) {
    playChime();
  }
  stopTone();
  logSession();
  updateControls();
}

function logSession() {
  const countEnabled = elements.countSupportOn.checked;
  const entry = {
    date: new Date().toISOString(),
    minutes: Math.round(totalSeconds / 60),
    pattern: patterns[patternKey].label,
    breaths: countEnabled ? breathCount : null,
    targetBreaths: countEnabled ? targetBreathCount : null,
    countMode: countEnabled ? elements.countMode.value : null,
    intention: elements.intention.value.trim()
  };

  const history = loadHistory();
  history.unshift(entry);
  const trimmed = history.slice(0, 6);
  saveHistory(trimmed);
  renderHistory(trimmed);
  updateStats(trimmed);
}

function loadHistory() {
  const raw = localStorage.getItem("stillpoint_sessions");
  if (!raw) {
    return [];
  }
  try {
    return JSON.parse(raw);
  } catch (error) {
    return [];
  }
}

function saveHistory(list) {
  localStorage.setItem("stillpoint_sessions", JSON.stringify(list));
}

function renderHistory(list) {
  elements.historyList.innerHTML = "";
  if (!list.length) {
    elements.historyList.innerHTML = "<li>No sessions yet.</li>";
    return;
  }

  list.forEach((entry) => {
    const item = document.createElement("li");
    const date = new Date(entry.date);
    const when = date.toLocaleString();
    const intention = entry.intention ? ` - ${entry.intention}` : "";
    const breathLabel =
      Number.isFinite(entry.breaths) && Number.isFinite(entry.targetBreaths)
        ? ` | breaths ${entry.breaths}/${entry.targetBreaths} (${breathCountModeLabels[entry.countMode] || "inhale"})`
        : "";
    item.textContent = `${entry.minutes} min | ${entry.pattern}${breathLabel} | ${when}${intention}`;
    elements.historyList.appendChild(item);
  });
}

function updateStats(list) {
  const history = list || loadHistory();
  elements.sessionCount.textContent = String(history.length);
  if (!history.length) {
    elements.lastSession.textContent = "--";
    elements.todayMinutes.textContent = "0 min";
    return;
  }

  const last = history[0];
  const lastDate = new Date(last.date);
  elements.lastSession.textContent = lastDate.toLocaleDateString();

  const todayKey = new Date().toDateString();
  const todayTotal = history.reduce((sum, entry) => {
    const entryDate = new Date(entry.date).toDateString();
    if (entryDate === todayKey) {
      return sum + entry.minutes;
    }
    return sum;
  }, 0);
  elements.todayMinutes.textContent = `${todayTotal} min`;
}

function init() {
  setDuration(10);
  setBreathIdle();
  resetBreathCount();
  updateTimeDisplay();
  updateControls();
  elements.patternLabel.textContent = patterns[patternKey].label;
  renderHistory(loadHistory());
  updateStats();
}

// Event listeners

elements.durationPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    const minutes = Number(pill.dataset.min);
    setDuration(minutes);
  });
});

elements.applyCustom.addEventListener("click", () => {
  const minutes = Number(elements.customMinutes.value);
  if (Number.isFinite(minutes) && minutes > 0) {
    setDuration(Math.min(minutes, 90));
  }
});

elements.patternSelect.addEventListener("change", (event) => {
  patternKey = event.target.value;
  elements.patternLabel.textContent = patterns[patternKey].label;
  if (running && !paused && elements.breathOn.checked) {
    startBreathing();
  }
});

elements.breathOn.addEventListener("change", () => {
  if (!running) {
    setBreathIdle();
    return;
  }
  if (elements.breathOn.checked) {
    startBreathing(true);
  } else {
    clearBreathTimers();
    setBreathIdle();
  }
});

elements.countSupportOn.addEventListener("change", () => {
  if (!running) {
    if (elements.countSupportOn.checked) {
      breathCount = 0;
      breathGoalReached = false;
    }
    sanitizeTargetBreaths();
    updateBreathCountDisplay();
  }
  updateControls();
});

elements.countMode.addEventListener("change", () => {
  if (!running) {
    updateBreathCountDisplay();
  }
});

elements.targetBreaths.addEventListener("change", () => {
  sanitizeTargetBreaths();
  if (!running) {
    breathCount = 0;
    breathGoalReached = false;
  }
  updateBreathCountDisplay();
});

elements.startBtn.addEventListener("click", startSession);

elements.pauseBtn.addEventListener("click", pauseSession);

elements.resetBtn.addEventListener("click", resetSession);

elements.toneOn.addEventListener("change", () => {
  if (!running) {
    return;
  }
  if (elements.toneOn.checked) {
    startTone();
  } else {
    stopTone();
  }
});

elements.toneVolume.addEventListener("input", updateToneVolume);

init();
