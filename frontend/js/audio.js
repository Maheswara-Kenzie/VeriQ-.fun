const STORAGE_KEY = "veriq-audio";
const BGM_NOTES = [
  392, 523, 659, 523, 440, 523, 587, 523,
  392, 659, 784, 659, 523, 440, 587, 523,
];
const BGM_BASS = [130.81, 130.81, 164.81, 164.81, 110.0, 110.0, 146.83, 146.83];
const BGM_CHORDS = {
  0: [261.63, 329.63, 392.0],
  4: [220.0, 261.63, 329.63],
};

function readSettings() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const volume =
      typeof stored.volume === "number" && Number.isFinite(stored.volume)
        ? Math.min(1, Math.max(0, stored.volume))
        : 0.35;
    return { volume, muted: stored.muted === true };
  } catch {
    return { volume: 0.35, muted: false };
  }
}

const settings = readSettings();
let context = null;
let masterGain = null;
let audioUnlocked = false;
let bgmTimer = null;
let bgmIndex = 0;

function persistSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn("Audio settings could not be saved.", error);
  }
}

function updateMasterGain() {
  if (!masterGain || !context) return;
  masterGain.gain.setTargetAtTime(
    settings.muted ? 0 : settings.volume * 4,
    context.currentTime,
    0.015,
  );
}

function ensureContext() {
  if (context) return context;
  if (typeof window.AudioContext !== "function") {
    console.error("Web Audio API is not supported by this browser.");
    return null;
  }
  context = new window.AudioContext();
  masterGain = context.createGain();
  masterGain.connect(context.destination);
  updateMasterGain();
  return context;
}

function playTone(frequency, duration, waveform, level, startAt) {
  if (!context || !masterGain) return;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  const endAt = startAt + duration;

  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.exponentialRampToValueAtTime(level, startAt + 0.025);
  envelope.gain.exponentialRampToValueAtTime(0.0001, endAt);
  oscillator.connect(envelope);
  envelope.connect(masterGain);
  oscillator.start(startAt);
  oscillator.stop(endAt + 0.02);
}

function stopBgm() {
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function startBgm() {
  if (
    !audioUnlocked ||
    settings.muted ||
    settings.volume === 0 ||
    bgmTimer !== null ||
    !context
  ) {
    return;
  }
  const playNextNote = () => {
    if (document.hidden || !context) return;
    const startAt = context.currentTime + 0.02;
    const harmonicIndex = bgmIndex % BGM_BASS.length;
    playTone(BGM_NOTES[bgmIndex], 0.34, "triangle", 0.024, startAt);
    if (harmonicIndex % 2 === 0) {
      playTone(BGM_BASS[harmonicIndex], 0.58, "sine", 0.032, startAt);
    }
    const chord = BGM_CHORDS[harmonicIndex];
    if (chord) {
      for (const freq of chord) {
        playTone(freq, 2.2, "sine", 0.011, startAt);
      }
    }
    bgmIndex = (bgmIndex + 1) % BGM_NOTES.length;
  };
  playNextNote();
  bgmTimer = window.setInterval(playNextNote, 620);
}

export function activateAudio() {
  const audioContext = ensureContext();
  if (!audioContext) return;
  audioUnlocked = true;
  audioContext.resume().then(startBgm).catch((error) => {
    console.error("Audio could not be started.", error);
  });
}

export function playSfx(name) {
  if (!context || settings.muted || settings.volume === 0) return;
  const now = context.currentTime + 0.015;
  const sounds = {
    click: [[660, 0, 0.07, 0.035]],
    match: [
      [523, 0, 0.14, 0.08],
      [659, 0.12, 0.18, 0.08],
      [784, 0.25, 0.24, 0.08],
    ],
    correct: [
      [659, 0, 0.12, 0.11],
      [784, 0.11, 0.19, 0.11],
    ],
    incorrect: [[196, 0, 0.24, 0.1]],
    win: [
      [523, 0, 0.18, 0.1],
      [659, 0.12, 0.18, 0.1],
      [784, 0.24, 0.18, 0.1],
      [1047, 0.36, 0.34, 0.1],
    ],
    loss: [
      [392, 0, 0.18, 0.09],
      [330, 0.16, 0.18, 0.09],
      [262, 0.32, 0.32, 0.09],
    ],
    draw: [
      [440, 0, 0.2, 0.08],
      [554, 0.18, 0.26, 0.08],
    ],
  };
  const notes = sounds[name];
  if (!notes) return;
  for (const [frequency, delay, duration, level] of notes) {
    playTone(frequency, duration, "triangle", level, now + delay);
  }
}

export function setVolume(value) {
  if (!Number.isFinite(value)) return;
  settings.volume = Math.min(1, Math.max(0, value));
  updateMasterGain();
  if (settings.volume === 0 || settings.muted) stopBgm();
  else startBgm();
  persistSettings();
  syncAudioControls();
}

export function toggleMute() {
  settings.muted = !settings.muted;
  updateMasterGain();
  if (settings.muted) stopBgm();
  else startBgm();
  persistSettings();
  syncAudioControls();
}

export function syncAudioControls() {
  const muteButton = document.querySelector("[data-audio-mute]");
  const volumeControl = document.querySelector("[data-audio-volume]");
  const muted = settings.muted || settings.volume === 0;
  if (muteButton instanceof HTMLButtonElement) {
    muteButton.textContent = muted ? "Nyalakan" : "Mute";
    muteButton.setAttribute("aria-label", muted ? "Nyalakan suara" : "Matikan suara");
    muteButton.setAttribute("aria-pressed", String(settings.muted));
  }
  if (volumeControl instanceof HTMLInputElement) {
    volumeControl.value = String(settings.volume);
  }
}
