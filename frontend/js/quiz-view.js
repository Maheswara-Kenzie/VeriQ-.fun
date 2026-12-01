import { ui } from "./state.js";
import { startingMarkup } from "./starting-view.js";
import { questionMarkup } from "./question-view.js";
import { resultMarkup } from "./result-view.js";
import { formatCountdown } from "./game-hud.js";
import { render } from "./render.js";

let stamp = "";
let timerInterval = null;

function syncElapsedTimer() {
  const isRunning =
    ui.quiz.stage !== "lobby" &&
    ui.quiz.startedAt !== null &&
    ui.quiz.endedAt === null;
  if (isRunning && timerInterval === null) {
    timerInterval = window.setInterval(updateElapsed, 1000);
  } else if (!isRunning && timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
  updateElapsed();
}

function updateElapsed() {
  const timer = document.getElementById("game-elapsed");
  if (timer && ui.quiz.startedAt !== null && ui.quiz.endedAt === null) {
    const text = formatCountdown(ui.quiz.startedAt);
    if (timer.textContent !== text) {
      timer.textContent = text;
    }
    if (text === "00:00" && ui.quiz.stage === "question" && !ui.quiz.waitingForOpponent && !ui.quiz.completed) {
      if (ui.quiz.answerFeedback) ui.quiz.waitingAfterFeedback = true;
      else ui.quiz.waitingForOpponent = true;
      render();
    }
  }
}

export function syncQuiz() {
  const root = document.getElementById("quiz-root");
  if (!root || ui.quiz.stage === "lobby") {
    stamp = "";
    if (root && ui.solo.stage === "lobby") root.innerHTML = "";
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    return;
  }
  const isRunning = ui.quiz.stage !== "lobby" && ui.quiz.startedAt !== null && ui.quiz.endedAt === null;
  if (isRunning && timerInterval === null) {
    timerInterval = window.setInterval(updateElapsed, 1000);
  } else if (!isRunning && timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }

  const results = JSON.stringify([ui.quiz.playerResults, ui.quiz.opponentResults]);
  const feedback = ui.quiz.answerFeedback
    ? `${ui.quiz.answerFeedback.questionIndex}:${ui.quiz.answerFeedback.selectedAnswer}:${ui.quiz.answerFeedback.isCorrect}`
    : "";
  const next = String(ui.quiz.stage) + String(ui.quiz.questionIndex) + String(ui.quiz.selectedAnswer) + String(ui.quiz.answerSubmitted) + String(ui.quiz.waitingForOpponent) + String(ui.quiz.waitingAfterFeedback) + feedback + String(ui.canFindAgain) + String(ui.quiz.opponentLeft) + String(ui.quiz.opponentWantsRematch) + String(ui.quiz.rematchWaiting) + String(ui.quiz.rematchUnavailable) + String(ui.quiz.rematchMessage) + String(ui.quiz.rematchCountdown) + results;
  if (next !== stamp) {
    stamp = next;
    if (ui.quiz.stage === "starting") root.innerHTML = startingMarkup(ui.quiz);
    else if (ui.quiz.stage === "question") root.innerHTML = questionMarkup(ui.quiz);
    else root.innerHTML = resultMarkup(ui.quiz, ui.canFindAgain);
  }
  updateElapsed();
}
