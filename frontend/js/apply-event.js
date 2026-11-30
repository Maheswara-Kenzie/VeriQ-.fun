import { ui } from "./state.js";
import { setMessage } from "./status-view.js";
import { numberRecord, stringRecord } from "./records.js";
import { readQuestion } from "./read-question.js";
import { recordMatchHistory } from "./history-view.js";
import { playSfx } from "./audio.js";
import { clearRematchCountdown } from "./rematch.js";

function recordQuestionEntry(quiz, next) {
  const existingIndex = quiz.questionLog.findIndex(
    (item) => item.questionIndex === next.questionIndex,
  );
  const entry = {
    questionIndex: next.questionIndex,
    question: next.question,
    options: next.options,
    selectedAnswer: null,
    isCorrect: null,
    correctAnswer: next.correctAnswer,
  };
  if (existingIndex >= 0) {
    quiz.questionLog[existingIndex] = {
      ...quiz.questionLog[existingIndex],
      question: next.question,
      options: next.options,
      correctAnswer: next.correctAnswer ?? quiz.questionLog[existingIndex].correctAnswer,
    };
  } else {
    quiz.questionLog.push(entry);
  }
}

export function applyEvent(eventType, parsed, message) {
  const quiz = ui.quiz;
  if (eventType === "matched" || eventType === "match_found") {
    clearRematchCountdown();
    playSfx("match");
    quiz.stage = "starting";
    quiz.completed = false;
    quiz.historySaved = false;
    quiz.historyEntryId = null;
    quiz.questionLog = [];
    quiz.playerResults = {};
    quiz.opponentResults = {};
    quiz.answerSubmitted = false;
    quiz.waitingForOpponent = false;
    quiz.answerFeedback = null;
    quiz.waitingAfterFeedback = false;
    quiz.opponentLeft = false;
    quiz.opponentWantsRematch = false;
    quiz.rematchWaiting = false;
    quiz.rematchUnavailable = false;
    quiz.rematchMessage = "";
    quiz.rematchRequester = "";
    quiz.rematchNoticeOpen = false;
    quiz.rematchCountdown = null;
    quiz.startedAt = Date.now();
    quiz.endedAt = null;
    if (typeof parsed.player_id === "string") quiz.playerId = parsed.player_id;
    if (typeof parsed.room_id === "string") quiz.roomId = parsed.room_id;
    if (typeof parsed.opponent === "string") quiz.opponent = parsed.opponent;
    return;
  }
  if (eventType === "new_question") {
    const next = readQuestion(parsed, quiz);
    if (!next) {
      setMessage({
        type: "error",
        status: "error",
        message: "The server sent an invalid quiz question.",
      });
      return;
    }
    if (quiz.startedAt === null) quiz.startedAt = Date.now();
    Object.assign(quiz, next);
    quiz.selectedAnswer = null;
    quiz.answerCorrect = null;
    quiz.answerSubmitted = false;
    quiz.waitingForOpponent = false;
    quiz.answerFeedback = null;
    quiz.waitingAfterFeedback = false;
    recordQuestionEntry(quiz, next);
    return;
  }
  if (eventType === "answer_result" && typeof parsed.is_correct === "boolean") {
    playSfx(parsed.is_correct ? "correct" : "incorrect");
    quiz.answerCorrect = parsed.is_correct;
    if (typeof parsed.correct_answer === "number") {
      quiz.correctAnswer = parsed.correct_answer;
    }
    quiz.playerResults[quiz.questionIndex] = parsed.is_correct;
    const item = quiz.questionLog.find(
      (entry) => entry.questionIndex === quiz.questionIndex,
    );
    if (item) {
      item.isCorrect = parsed.is_correct;
      if (typeof parsed.correct_answer === "number") {
        item.correctAnswer = parsed.correct_answer;
      }
    }
    return;
  }
  if (eventType === "score_update") {
    quiz.scores = numberRecord(parsed.scores);
    quiz.players = stringRecord(parsed.players);
    if (parsed.player_results && typeof parsed.player_results === "object") {
      for (const [pid, resMap] of Object.entries(parsed.player_results)) {
        const formattedRes = {};
        for (const [k, v] of Object.entries(resMap)) {
          formattedRes[Number(k)] = Boolean(v);
        }
        if (pid === quiz.playerId) {
          quiz.playerResults = formattedRes;
        } else {
          quiz.opponentResults = formattedRes;
        }
      }
    }
    return;
  }
  if (eventType === "game_over") {
    const scoreEntries = Object.entries(parsed.scores || {});
    const ownScore = parsed.scores?.[quiz.playerId];
    const opponentEntry = scoreEntries.find(([playerId]) => playerId !== quiz.playerId);
    const opponentScore = opponentEntry?.[1];
    const ownDuration = parsed.durations?.[quiz.playerId];
    const opponentDuration = opponentEntry
      ? parsed.durations?.[opponentEntry[0]]
      : undefined;
    const isDraw = typeof ownScore === "number" && ownScore === opponentScore &&
      ownDuration === opponentDuration;
    if (typeof ownScore === "number" && typeof opponentScore === "number") {
      playSfx(isDraw ? "draw" : ownScore > opponentScore ||
        (ownScore === opponentScore && ownDuration < opponentDuration) ? "win" : "loss");
    }
    quiz.stage = "result";
    quiz.completed = true;
    quiz.endedAt = Date.now();
    quiz.waitingForOpponent = false;
    quiz.rematchWaiting = false;
    quiz.rematchUnavailable = false;
    quiz.rematchMessage = "";
    quiz.rematchRequester = "";
    quiz.rematchNoticeOpen = false;
    quiz.rematchCountdown = null;
    quiz.answerFeedback = null;
    quiz.waitingAfterFeedback = false;
    quiz.winnerText =
      typeof parsed.winner_text === "string" ? parsed.winner_text : message.message;
    if (parsed.scores !== undefined) quiz.scores = numberRecord(parsed.scores);
    if (parsed.players !== undefined) quiz.players = stringRecord(parsed.players);
    quiz.durations = parsed.durations || {};
    recordMatchHistory(quiz);
    return;
  }
  if (eventType === "player_disconnected" || eventType === "opponent_left") {
    quiz.stage = "result";
    quiz.completed = false;
    quiz.endedAt = Date.now();
    quiz.answerFeedback = null;
    quiz.waitingAfterFeedback = false;
    quiz.winnerText = message.message;
    recordMatchHistory(quiz);
    return;
  }
  if (eventType === "result_opponent_left") {
    quiz.opponentLeft = true;
    quiz.opponentWantsRematch = false;
    quiz.rematchWaiting = false;
    quiz.rematchNoticeOpen = false;
    quiz.rematchMessage =
      typeof parsed.opponent_name === "string"
        ? `Lawan (${parsed.opponent_name}) telah keluar dari antrean.`
        : "Lawan telah keluar dari antrean.";
    return;
  }
  if (eventType === "result_opponent_reconnected") {
    quiz.opponentLeft = false;
    quiz.rematchMessage = "";
    return;
  }
  if (eventType === "rematch_waiting") {
    quiz.rematchWaiting = true;
    quiz.rematchNoticeOpen = false;
    quiz.rematchMessage = "Menunggu lawan menerima rematch.";
    return;
  }
  if (eventType === "rematch_closed") {
    quiz.rematchWaiting = false;
    quiz.rematchUnavailable = true;
    quiz.opponentWantsRematch = false;
    quiz.rematchNoticeOpen = false;
    quiz.rematchMessage = message.message;
    return;
  }
  if (eventType === "rematch_requested") {
    quiz.opponentWantsRematch = true;
    quiz.rematchRequester =
      typeof parsed.requester_name === "string"
        ? parsed.requester_name
        : quiz.opponent || "Lawan";
    quiz.rematchNoticeOpen = true;
    quiz.rematchMessage = "";
    return;
  }
  if (eventType === "error" && quiz.stage === "question") {
    quiz.selectedAnswer = null;
  }
}
