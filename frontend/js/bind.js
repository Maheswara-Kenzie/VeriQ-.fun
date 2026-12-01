import { ui, refs } from "./state.js";
import { connectPlayer } from "./connect.js";
import { disconnectPlayer, returnToLobby } from "./disconnect.js";
import { submitAnswer, confirmAnswer, findMatchAgain } from "./actions.js";
import { clearNavNotice, navigateTo, showNavNotice } from "./nav-view.js";
import { clearHistory, toggleHistoryReview } from "./history-view.js";
import { syncLobby } from "./lobby-view.js";
import { render } from "./render.js";
import { activateAudio, playSfx, setVolume, toggleMute } from "./audio.js";
import {
  startSoloLevel,
  selectSoloOption,
  submitSoloAnswer,
  useSoloPowerUp,
  exitSoloToLobby,
  resetSoloProgress,
} from "./Solo Code/solo-view.js";

function isMultiplayerActiveInLobby() {
  const socket = refs.activeSocket;
  const socketBusy =
    socket &&
    (socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING);
  return Boolean(
    socketBusy || ui.connected[1] || ui.serverMessage.status === "waiting",
  );
}

export function bindPage() {
  document.addEventListener("veriq:rematch-exit", () => returnToLobby());
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && ui.quiz.rematchCountdown !== null) {
      event.preventDefault();
      returnToLobby();
      return;
    }
    if (event.key === "Tab" && ui.quiz.rematchCountdown !== null) {
      const dialog = document.querySelector(".rematch-modal");
      const exitButton = dialog?.querySelector("[data-rematch-exit]");
      if (dialog && exitButton instanceof HTMLButtonElement) {
        event.preventDefault();
        exitButton.focus();
      }
    }
  });
  document.addEventListener("pointerdown", activateAudio, { once: true, capture: true });
  document.addEventListener("keydown", activateAudio, { once: true, capture: true });
  const navbar = document.querySelector(".top-navbar");
  if (navbar) {
    const syncScrolledState = () => {
      const quizScreen = document.getElementById("quiz-screen");
      const isScrolled =
        window.scrollY > 8 || (quizScreen instanceof HTMLElement && quizScreen.scrollTop > 8);
      navbar.classList.toggle("is-scrolled", isScrolled);
    };
    syncScrolledState();
    window.addEventListener("scroll", syncScrolledState, { passive: true });
    document.getElementById("quiz-screen")?.addEventListener("scroll", syncScrolledState, {
      passive: true,
    });
  }

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const clickedButton = target.closest("button");
    if (clickedButton instanceof HTMLButtonElement && !clickedButton.disabled) {
      if (clickedButton.matches("[data-audio-mute]")) toggleMute();
      else playSfx("click");
    }
    if (target.closest("[data-audio-mute]")) return;
    const navBtn = target.closest("[data-nav]");
    if (navBtn instanceof HTMLElement) {
      navigateTo(navBtn.dataset.nav);
      return;
    }
    const homeModeBtn = target.closest("[data-home-mode]");
    if (homeModeBtn instanceof HTMLElement) {
      const nextMode = homeModeBtn.dataset.homeMode;
      if (nextMode === "multiplayer" || nextMode === "singleplayer") {
        ui.homeMode = nextMode;
        clearNavNotice();
        render();
      }
      return;
    }
    const soloTopicBtn = target.closest("[data-solo-topic]");
    if (soloTopicBtn instanceof HTMLElement) {
      ui.soloView.selectedTopicId = soloTopicBtn.dataset.soloTopic || null;
      clearNavNotice();
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (target.closest("[data-solo-back-topics]")) {
      ui.soloView.selectedTopicId = null;
      clearNavNotice();
      render();
      return;
    }
    if (target.closest("[data-solo-open-reset]")) {
      ui.soloView.resetConfirmOpen = true;
      clearNavNotice();
      render();
      return;
    }
    if (target.closest("[data-solo-cancel-reset]")) {
      ui.soloView.resetConfirmOpen = false;
      render();
      return;
    }
    if (target.closest("[data-solo-confirm-reset]")) {
      resetSoloProgress();
      return;
    }
    const soloStartBtn = target.closest("[data-solo-start-level]");
    if (soloStartBtn instanceof HTMLButtonElement) {
      if (isMultiplayerActiveInLobby()) {
        showNavNotice("Putuskan koneksi multiplayer terlebih dahulu di tab Koneksi sebelum bermain Singleplayer.");
        return;
      }
      const topicId = soloStartBtn.dataset.soloTopicId || ui.soloView.selectedTopicId;
      const levelId = Number(soloStartBtn.dataset.soloStartLevel);
      if (topicId && Number.isFinite(levelId)) {
        clearNavNotice();
        startSoloLevel(topicId, levelId);
      }
      return;
    }
    const soloOptionBtn = target.closest("[data-solo-option]");
    if (soloOptionBtn instanceof HTMLButtonElement) {
      selectSoloOption(Number(soloOptionBtn.dataset.soloOption));
      return;
    }
    if (target.closest("[data-solo-submit]")) {
      submitSoloAnswer();
      return;
    }
    const soloPowerUpBtn = target.closest("[data-solo-powerup]");
    if (soloPowerUpBtn instanceof HTMLButtonElement) {
      useSoloPowerUp(soloPowerUpBtn.dataset.soloPowerup || "");
      return;
    }
    if (target.closest("[data-solo-exit]")) {
      exitSoloToLobby();
      return;
    }
    if (target.closest("[data-solo-replay]")) {
      if (ui.solo.topicId && ui.solo.levelId) {
        startSoloLevel(ui.solo.topicId, ui.solo.levelId);
      }
      return;
    }
    const soloNextLevelBtn = target.closest("[data-solo-next-level]");
    if (soloNextLevelBtn instanceof HTMLButtonElement) {
      const nextLevelId = Number(soloNextLevelBtn.dataset.soloNextLevel);
      if (ui.solo.topicId && Number.isFinite(nextLevelId)) {
        startSoloLevel(ui.solo.topicId, nextLevelId);
      }
      return;
    }
    const themeBtn = target.closest("[data-theme-toggle]");
    if (themeBtn) {
      const dark = document.documentElement.dataset.theme !== "dark";
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      try {
        localStorage.setItem("veriq-theme", dark ? "dark" : "light");
      } catch {
        // Keep theme toggle usable when browser storage is unavailable.
      }
      themeBtn.setAttribute("aria-pressed", String(dark));
      themeBtn.setAttribute("aria-label", dark ? "Aktifkan tema terang" : "Aktifkan tema gelap");
      themeBtn.innerHTML = `<span aria-hidden="true">${dark ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M20.8 15.5A9 9 0 0 1 8.5 3.2 9 9 0 1 0 20.8 15.5Z"/></svg>'}</span>`;
      return;
    }
    const historyFilter = target.closest("[data-history-filter]");
    if (historyFilter instanceof HTMLElement) {
      ui.historyFilter = historyFilter.dataset.historyFilter || "all";
      render();
      return;
    }
    if (target.closest("[data-power]")) {
      if (ui.connected[1] || ui.serverMessage.status === "waiting") disconnectPlayer(1);
      else connectPlayer(1);
      return;
    }
    if (target.closest("[data-go-connect]")) {
      navigateTo("connect", { focusName: true });
      return;
    }
    const reviewBtn = target.closest("[data-toggle-review]");
    if (reviewBtn instanceof HTMLElement) {
      toggleHistoryReview(reviewBtn.dataset.toggleReview);
      render();
      return;
    }
    if (target.closest("[data-clear-history]")) {
      clearHistory();
      render();
      return;
    }
    const disconnect = target.closest("[data-disconnect]");
    if (disconnect) {
      disconnectPlayer(Number(disconnect.dataset.disconnect));
      return;
    }
    if (target.closest("[data-home]")) {
      returnToLobby();
      return;
    }
    if (target.closest("[data-rematch-exit]")) {
      returnToLobby();
      return;
    }
    if (target.closest("[data-dismiss-rematch-notice]")) {
      ui.quiz.rematchNoticeOpen = false;
      render();
      return;
    }
    if (target.closest("[data-review-result]")) {
      const historyEntryId = ui.quiz.historyEntryId;
      if (!historyEntryId) return;
      returnToLobby();
      ui.historyFilter = "all";
      ui.expandedHistoryIds = [historyEntryId];
      navigateTo("history");
      return;
    }
    const option = target.closest("[data-option]");
    if (option) {
      submitAnswer(Number(option.dataset.option));
      return;
    }
    if (target.closest("[data-next-question]")) {
      confirmAnswer();
      return;
    }
    if (target.closest("[data-replay]")) findMatchAgain();
    else if (target.closest("[data-clear-log]")) {
      ui.logs = [];
      render();
    }
  });
  const themeButton = document.querySelector("[data-theme-toggle]");
  if (themeButton) {
    const dark = document.documentElement.dataset.theme === "dark";
    themeButton.setAttribute("aria-pressed", String(dark));
    themeButton.setAttribute("aria-label", dark ? "Aktifkan tema terang" : "Aktifkan tema gelap");
    themeButton.innerHTML = `<span aria-hidden="true">${dark ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M20.8 15.5A9 9 0 0 1 8.5 3.2 9 9 0 1 0 20.8 15.5Z"/></svg>'}</span>`;
  }
  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches("[data-player-form]")) return;
    event.preventDefault();
    connectPlayer(1);
  });
  document.addEventListener("input", (event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement)) return;
    if (field.matches("[data-audio-volume]")) {
      setVolume(Number(field.value));
      return;
    }
    if (!field.matches("[data-name]")) return;
    ui.names[Number(field.dataset.name)] = field.value;
    syncLobby();
  });
}
