import { ui, refs } from "./state.js";
import { setMessage } from "./status-view.js";
import { render } from "./render.js";
import { applyEvent } from "./apply-event.js";

const ANSWER_FEEDBACK_DURATION_MS = 1000;
const DEFERRED_FEEDBACK_EVENTS = new Set([
  "new_question",
  "game_over",
  "player_disconnected",
  "opponent_left",
  "result_opponent_left",
  "rematch_opponent_left",
  "rematch_timeout",
]);
let answerFeedbackTimer = null;
let queuedFeedbackEvents = [];

export function clearAnswerFeedback() {
  if (answerFeedbackTimer !== null) {
    window.clearTimeout(answerFeedbackTimer);
    answerFeedbackTimer = null;
  }
  queuedFeedbackEvents = [];
  ui.quiz.answerFeedback = null;
  ui.quiz.waitingAfterFeedback = false;
}

export function queueAnswerFeedbackEvent(eventType, parsed, message) {
  if (!ui.quiz.answerFeedback || !DEFERRED_FEEDBACK_EVENTS.has(eventType)) {
    return false;
  }
  queuedFeedbackEvents.push({ eventType, parsed, message });
  return true;
}

function finishAnswerFeedback() {
  answerFeedbackTimer = null;
  const quiz = ui.quiz;
  const queuedEvents = queuedFeedbackEvents;
  queuedFeedbackEvents = [];
  const shouldWaitForOpponent = quiz.waitingAfterFeedback;
  quiz.answerFeedback = null;
  quiz.waitingAfterFeedback = false;
  if (queuedEvents.length === 0 && shouldWaitForOpponent) {
    quiz.waitingForOpponent = true;
  }
  for (const event of queuedEvents) {
    applyEvent(event.eventType, event.parsed, event.message);
  }
  render();
}

function startAnswerFeedback(isCorrect) {
  clearAnswerFeedback();
  const quiz = ui.quiz;
  quiz.answerFeedback = {
    questionIndex: quiz.questionIndex,
    selectedAnswer: quiz.selectedAnswer,
    isCorrect,
  };
  quiz.answerCorrect = isCorrect;
  quiz.waitingAfterFeedback = quiz.questionIndex >= quiz.totalQuestions - 1;
  answerFeedbackTimer = window.setTimeout(
    finishAnswerFeedback,
    ANSWER_FEEDBACK_DURATION_MS,
  );
}

function fail(message) {
  setMessage({ type: "error", status: "error", message });
  render();
}

export function submitAnswer(answerIndex) {
  const quiz = ui.quiz;
  if (quiz.answerSubmitted) return;
  quiz.selectedAnswer = answerIndex;
  render();
}

export function confirmAnswer() {
  const socket = refs.activeSocket;
  const quiz = ui.quiz;
  if (!socket || socket.readyState !== WebSocket.OPEN) return;
  if (!quiz.roomId || quiz.selectedAnswer === null || quiz.answerSubmitted) return;

  const isCorrect = quiz.selectedAnswer === quiz.correctAnswer;
  quiz.playerResults[quiz.questionIndex] = isCorrect;

  try {
    socket.send(
      JSON.stringify({
        action: "submit_answer",
        room_id: quiz.roomId,
        question_index: quiz.questionIndex,
        answer_index: quiz.selectedAnswer,
      }),
    );
  } catch {
    fail("Jawaban gagal dikirim karena koneksi terputus.");
    return;
  }
  quiz.answerSubmitted = true;
  startAnswerFeedback(isCorrect);
  const entry = quiz.questionLog.find(
    (item) => item.questionIndex === quiz.questionIndex,
  );
  if (entry) {
    entry.selectedAnswer = quiz.selectedAnswer;
    entry.isCorrect = isCorrect;
  }
  render();
}

export function findMatchAgain() {
  const socket = refs.activeSocket;
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    fail("Koneksi ke server terputus. Sambungkan kembali dari halaman utama.");
    return;
  }
  try {
    socket.send(JSON.stringify({ action: "request_rematch" }));
  } catch {
    fail("Gagal mencari lawan karena koneksi terputus.");
    return;
  }
  ui.quiz.rematchWaiting = true;
  render();
}
