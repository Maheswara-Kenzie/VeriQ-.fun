import { ui } from "./state.js";
import { render } from "./render.js";

let countdownTimer = null;

export function clearRematchCountdown() {
  if (countdownTimer !== null) {
    window.clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

export function beginRematchCountdown(message) {
  clearRematchCountdown();
  ui.quiz.rematchWaiting = false;
  ui.quiz.rematchUnavailable = true;
  ui.quiz.rematchMessage = message;
  ui.quiz.rematchCountdown = 3;
  render();
  focusModal();
  countdownTimer = window.setInterval(() => {
    if (ui.quiz.stage !== "result" || ui.quiz.rematchCountdown === null) {
      clearRematchCountdown();
      return;
    }
    if (ui.quiz.rematchCountdown <= 1) {
      clearRematchCountdown();
      document.dispatchEvent(new Event("veriq:rematch-exit"));
      return;
    }
    ui.quiz.rematchCountdown -= 1;
    render();
    focusModal();
  }, 1000);
}

function focusModal() {
  window.requestAnimationFrame(() => {
    document.querySelector(".rematch-modal")?.focus();
  });
}
