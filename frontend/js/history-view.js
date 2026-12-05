import { ui } from "./state.js";
import { escapeHtml } from "./escape.js";
import { formatElapsed } from "./game-hud.js";
import { saveStoredHistory, clearStoredHistory } from "./history-storage.js";

const OUTCOME_META = {
  win: { label: "Menang", badgeClass: "outcome-win", scoreClass: "is-win" },
  lose: { label: "Kalah", badgeClass: "outcome-lose", scoreClass: "is-lose" },
  draw: { label: "Seri", badgeClass: "outcome-draw", scoreClass: "" },
  aborted: { label: "Terhenti", badgeClass: "outcome-aborted", scoreClass: "" },
};

function formatMatchDate(timestamp) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

function formatDurationSeconds(seconds, fallback = "00:00") {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return fallback;
  }
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export function recordMatchHistory(quiz) {
  if (quiz.historySaved || quiz.startedAt === null) return;

  const scoreEntries = Object.entries(quiz.scores);
  const ownEntry =
    scoreEntries.find(([playerId]) => playerId === quiz.playerId) ||
    (!quiz.playerId ? scoreEntries[0] : null);
  const opponentEntry = scoreEntries.find(
    ([playerId]) => playerId !== ownEntry?.[0],
  );

  const ownName = ownEntry
    ? quiz.players[ownEntry[0]] || ui.names[1]?.trim() || "Anda"
    : quiz.players[quiz.playerId] || ui.names[1]?.trim() || "Anda";
  const opponentName = opponentEntry
    ? quiz.players[opponentEntry[0]] || quiz.opponent || "Lawan"
    : quiz.opponent || "Lawan";
  const durations = quiz.durations || {};
  const matchDuration = formatElapsed(quiz.startedAt, quiz.endedAt ?? Date.now());
  const ownDuration = ownEntry
    ? formatDurationSeconds(durations[ownEntry[0]], matchDuration)
    : matchDuration;
  const opponentDuration = opponentEntry
    ? formatDurationSeconds(durations[opponentEntry[0]], matchDuration)
    : matchDuration;

  const hasBothScores = Boolean(ownEntry && opponentEntry);
  const ownScore = ownEntry ? ownEntry[1] : 0;
  const opponentScore = opponentEntry ? opponentEntry[1] : 0;

  let outcome = "aborted";
  if (quiz.completed && hasBothScores) {
    if (ownScore > opponentScore) outcome = "win";
    else if (ownScore < opponentScore) outcome = "lose";
    else {
      const ownDurationSeconds = typeof durations[ownEntry[0]] === "number" ? durations[ownEntry[0]] : 999999;
      const opponentDurationSeconds = typeof durations[opponentEntry[0]] === "number" ? durations[opponentEntry[0]] : 999999;
      outcome = ownDurationSeconds <= opponentDurationSeconds ? "win" : "lose";
    }
  }

  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    playedAt: quiz.endedAt ?? Date.now(),
    ownName,
    opponentName,
    ownScore,
    opponentScore,
    hasBothScores,
    outcome,
    duration: ownDuration,
    ownDuration,
    opponentDuration,
    questions: (quiz.questionLog || []).map((item) => ({ ...item })),
  };

  ui.history = [entry, ...ui.history].slice(0, 50);
  quiz.historySaved = true;
  quiz.historyEntryId = entry.id;
  saveStoredHistory(ui.history);
}

export function clearHistory() {
  ui.history = [];
  ui.expandedHistoryIds = [];
  clearStoredHistory();
}

export function toggleHistoryReview(entryId) {
  if (ui.expandedHistoryIds.includes(entryId)) {
    ui.expandedHistoryIds = ui.expandedHistoryIds.filter((id) => id !== entryId);
  } else {
    ui.expandedHistoryIds = [...ui.expandedHistoryIds, entryId];
  }
}

function reviewMarkup(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return `<div class="history-review-panel">
      <p class="history-review-answer">Detail soal tidak tersedia untuk pertandingan ini.</p>
    </div>`;
  }

  const items = questions
    .map((item, idx) => {
      const letter =
        typeof item.selectedAnswer === "number"
          ? String.fromCharCode(65 + item.selectedAnswer)
          : null;
      const chosenText =
        letter && Array.isArray(item.options) && item.options[item.selectedAnswer]
          ? `${letter}. ${item.options[item.selectedAnswer]}`
          : "Tidak terjawab";

      const correctLetter =
        typeof item.correctAnswer === "number"
          ? String.fromCharCode(65 + item.correctAnswer)
          : null;
      const correctText =
        correctLetter && Array.isArray(item.options) && item.options[item.correctAnswer]
          ? `${correctLetter}. ${item.options[item.correctAnswer]}`
          : null;

      const statusLabel =
        item.isCorrect === true
          ? "Benar (+100)"
          : item.isCorrect === false
            ? "Kurang tepat"
            : "Belum dinilai";
      const statusClass =
        item.isCorrect === true
          ? "status-success"
          : item.isCorrect === false
            ? "status-error"
            : "status-waiting";
      const reviewStateClass =
        item.isCorrect === true
          ? " is-correct"
          : item.isCorrect === false
            ? " is-incorrect"
            : "";

      return `<div class="history-review-item${reviewStateClass}">
        <div class="history-review-item-head">
          <span>Soal ${idx + 1}</span>
          <span class="activity-tag ${statusClass}">${statusLabel}</span>
        </div>
        <strong>${escapeHtml(item.question)}</strong>
        <p class="history-review-answer">Jawaban kamu: ${escapeHtml(chosenText)}</p>
        ${
          correctText
            ? `<p class="history-review-correct${item.isCorrect === false ? " is-wrong" : ""}">Jawaban Benar: ${escapeHtml(correctText)}</p>`
            : ""
        }
      </div>`;
    })
    .join("");

  return `<div class="history-review-panel">${items}</div>`;
}

export function syncHistoryCount() {
  const count = document.getElementById("history-count");
  if (count) {
    const total = ui.history.length;
    count.textContent = `${total} pertandingan`;
  }
  const clearBtn = document.querySelector("[data-clear-history]");
  if (clearBtn) {
    clearBtn.disabled = ui.history.length === 0;
  }
}

export function historyMarkup() {
  if (ui.history.length === 0) {
    return `<div class="activity-card">
      <div class="empty-state">
        <strong>Belum ada riwayat pertandingan</strong>
        <p>Selesaikan duel kuis 1v1 terlebih dahulu untuk melihat catatan kemenangan/kekalahan serta pembahasan soal di sini.</p>
        <div class="history-empty-action">
          <button class="hero-play-button" type="button" data-go-connect>Mulai bermain <span aria-hidden="true">&#x2197;</span></button>
        </div>
      </div>
    </div>`;
  }

  const filteredHistory = ui.historyFilter === "all"
    ? ui.history
    : ui.history.filter((entry) => entry.outcome === ui.historyFilter);
  const cards = filteredHistory
    .map((entry) => {
      const meta = OUTCOME_META[entry.outcome] || OUTCOME_META.aborted;
      const initial = (entry.opponentName || "?").trim().charAt(0).toUpperCase() || "?";
      const isExpanded = ui.expandedHistoryIds.includes(entry.id);
      const scoreSummary = entry.hasBothScores
        ? `${entry.ownScore} vs ${entry.opponentScore} poin`
        : `${entry.ownScore} poin`;
      const pointsDelta = entry.ownScore > 0 ? `+${entry.ownScore}` : `${entry.ownScore}`;
      const questionCount = Array.isArray(entry.questions) ? entry.questions.length : 0;
      const correctCount = Array.isArray(entry.questions) ? entry.questions.filter((question) => question.isCorrect === true).length : 0;
      const wrongCount = Array.isArray(entry.questions) ? entry.questions.filter((question) => question.isCorrect === false).length : 0;

      return `<article class="history-card">
        <div class="history-card-main">
          <div class="history-card-top">
            <span class="history-mode-badge">Multiplayer quiz</span>
            <span class="history-date">${escapeHtml(formatMatchDate(entry.playedAt))}</span>
          </div>
          <div class="history-matchup">
            <span class="history-vs">VS</span>
            <span class="history-avatar" aria-hidden="true">${escapeHtml(initial)}</span>
            <div class="history-opponent-info">
              <strong>${escapeHtml(entry.opponentName || "Lawan")}</strong>
              <span>Pemain: ${escapeHtml(entry.ownName || "Kamu")} &middot; Kamu ${escapeHtml(entry.ownDuration || entry.duration || "00:00")} &middot; Lawan ${escapeHtml(entry.opponentDuration || entry.duration || "00:00")}</span>
            </div>
          </div>
          <div class="history-stats">
            <span class="history-outcome-badge ${meta.badgeClass}">${meta.label}</span>
            <span class="history-score-summary">
              <span>${escapeHtml(scoreSummary)}</span>
              <span class="history-score-points ${meta.scoreClass}">(${escapeHtml(pointsDelta)} pts)</span>
            </span>
          </div>
        </div>
        <div class="history-answer-counts"><span>Benar ${correctCount}</span><span>Salah ${wrongCount}</span></div>
        <div class="history-card-footer">
          <button
            class="history-review-button"
            type="button"
            data-toggle-review="${escapeHtml(entry.id)}"
            aria-expanded="${isExpanded ? "true" : "false"}"
          >
            ${isExpanded ? "Tutup pembahasan" : "Lihat pembahasan"} <span aria-hidden="true">${isExpanded ? "&#x2303;" : "&#x2304;"}</span>
          </button>
          <span class="history-date">${questionCount} soal</span>
        </div>
        ${isExpanded ? reviewMarkup(entry.questions) : ""}
      </article>`;
    })
    .join("");

  return `<div class="history-list">${cards || `<div class="activity-card"><div class="empty-state"><strong>Belum ada hasil untuk filter ini</strong></div></div>`}</div>`;
}
