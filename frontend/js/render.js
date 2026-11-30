import { ui } from "./state.js";
import { statusMarkup } from "./status-view.js";
import { logMarkup } from "./log-view.js";
import { historyMarkup, syncHistoryCount } from "./history-view.js";
import { syncNavbar } from "./nav-view.js";
import { syncLobby } from "./lobby-view.js";
import { syncQuiz } from "./quiz-view.js";
import { syncAudioControls } from "./audio.js";

export function render() {
  const lobby = document.getElementById("lobby");
  const screen = document.getElementById("quiz-screen");
  const playing = ui.quiz.stage !== "lobby";
  if (lobby) lobby.hidden = playing;
  if (screen) screen.hidden = !playing;
  syncNavbar();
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
