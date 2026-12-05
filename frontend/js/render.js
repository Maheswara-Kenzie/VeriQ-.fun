import { ui } from "./state.js";
import { statusMarkup } from "./status-view.js";
import { logMarkup } from "./log-view.js";
import { historyMarkup, syncHistoryCount } from "./history-view.js";
import { syncNavbar } from "./nav-view.js";
import { syncLobby } from "./lobby-view.js";
import { syncQuiz } from "./quiz-view.js";
import { syncAudioControls } from "./audio.js";
import { soloMenuMarkup, syncSolo } from "./Solo Code/solo-view.js";

function syncHomeMode() {
  const isSolo = ui.homeMode === "singleplayer";
  document.body.classList.toggle("singleplayer-mode", isSolo);
  const bottomNav = document.querySelector(".bottom-nav");
  if (bottomNav instanceof HTMLElement) {
    bottomNav.classList.toggle("is-hidden-for-singleplayer", isSolo);
    bottomNav.inert = isSolo;
  }
  document.querySelectorAll("[data-home-mode]").forEach((button) => {
    if (!(button instanceof HTMLButtonElement)) return;
    const active = button.dataset.homeMode === ui.homeMode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  const mpPanel = document.getElementById("home-multiplayer-panel");
  const spPanel = document.getElementById("home-singleplayer-panel");
  if (mpPanel) mpPanel.hidden = isSolo;
  if (spPanel) {
    spPanel.hidden = !isSolo;
    if (isSolo) {
      spPanel.innerHTML = soloMenuMarkup();
    }
  }
}

export function render() {
  const lobby = document.getElementById("lobby");
  const screen = document.getElementById("quiz-screen");
  const playing = ui.quiz.stage !== "lobby" || ui.solo.stage !== "lobby";
  if (lobby) lobby.hidden = playing;
  if (screen) screen.hidden = !playing;
  syncNavbar();
  syncHomeMode();
  syncLobby();
  syncAudioControls();
  const status = document.getElementById("status-container");
  if (status) status.innerHTML = statusMarkup();
  const activity = document.getElementById("activity-card");
  if (activity) activity.innerHTML = logMarkup();
  const history = document.getElementById("history-list");
  if (history) history.innerHTML = historyMarkup();
  syncHistoryCount();
  syncQuiz();
  syncSolo();
  document.querySelectorAll("[data-stat]").forEach((stat) => {
    const outcome = stat.dataset.stat;
    stat.textContent = String(ui.history.filter((entry) => entry.outcome === outcome).length);
  });
  document.querySelectorAll("[data-history-filter]").forEach((button) => {
    const active = button.dataset.historyFilter === ui.historyFilter;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}
