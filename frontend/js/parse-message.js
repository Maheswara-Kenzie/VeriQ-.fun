import { setMessage } from "./status-view.js";
import { addLog } from "./log-view.js";
import { applyEvent } from "./apply-event.js";
import { ui } from "./state.js";
import { clearAnswerFeedback, queueAnswerFeedbackEvent } from "./actions.js";
import { render } from "./render.js";
import { savePlayerSession } from "./player-session.js";
import { beginRematchCountdown } from "./rematch.js";

const STATUSES = ["waiting", "success", "error", "info"];

export function onMessage(playerName, raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const message = {
      type: "error",
      status: "error",
      message: "Invalid message received from the server.",
    };
    setMessage(message);
    addLog(playerName, message.message, message.status);
    render();
    return;
  }
  if (typeof parsed !== "object" || parsed === null) {
    return;
  }
  const eventType =
    typeof parsed.type === "string"
      ? parsed.type
      : typeof parsed.event === "string"
        ? parsed.event
        : "message";
  if (
    eventType === "player_created" &&
    typeof parsed.player_id === "string" &&
    typeof parsed.session_token === "string"
  ) {
    savePlayerSession(parsed.player_id, parsed.session_token);
  }
  const status = STATUSES.includes(parsed.status) ? parsed.status : "info";
  const message = {
    type: eventType,
    status,
    message: typeof parsed.message === "string" ? parsed.message : raw,
  };
  setMessage(message);
  addLog(playerName, message.message, message.status);
  if (eventType === "matched" || eventType === "match_found") {
    clearAnswerFeedback();
  }
  if (queueAnswerFeedbackEvent(eventType, parsed, message)) {
    render();
    return;
  }
  applyEvent(eventType, parsed, message);
  if (
    eventType === "rematch_opponent_left" ||
    eventType === "rematch_timeout" ||
    eventType === "result_session_expired"
  ) {
    const opponentName =
      typeof parsed.opponent_name === "string" ? parsed.opponent_name : ui.quiz.opponent;
    const reason =
      eventType === "rematch_timeout"
        ? "Lawan belum menerima rematch."
        : eventType === "result_session_expired"
          ? "Masa reconnect telah habis. Kembali ke beranda."
          : `Lawan (${opponentName || "Player B"}) telah keluar dari antrean.`;
    beginRematchCountdown(reason);
  }
  if (
    eventType === "answer_result" &&
    typeof parsed.is_correct === "boolean" &&
    ui.quiz.answerFeedback
  ) {
    ui.quiz.answerFeedback.isCorrect = parsed.is_correct;
  }
  render();
}
