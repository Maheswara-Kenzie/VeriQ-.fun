import { ui } from "../../state.js";
import { escapeHtml } from "../../escape.js";
import { getSoloTopic, getSoloLevel } from "../solo-questions.js";

const STREAK_STEP_BONUS = 2;

function soloHudMarkup() {
  const s = ui.solo;
  const topic = getSoloTopic(s.topicId);
  const isPractice = s.mode === "practice";
  const nextStreakBonus = s.streak * STREAK_STEP_BONUS;

  return `<header class="game-hud solo-hud" aria-label="Status permainan singleplayer">
    <div class="solo-hud-left">
      <button class="solo-exit-button" type="button" data-solo-exit>Keluar</button>
      <div class="solo-hud-meta">
        <strong>${escapeHtml(topic?.title || "Singleplayer")} · Level ${s.levelId}</strong>
        <span>${isPractice ? "Mode Latihan Bebas" : `Nyawa: ${"♥".repeat(s.lives)}${s.lives === 0 ? "0" : ""}`}</span>
      </div>
    </div>
    <div class="solo-hud-right">
      ${
        isPractice
          ? `<span class="solo-hud-pill">Tanpa Timer</span>`
          : `<span id="solo-timer" class="solo-hud-pill${s.timeLeft <= 5 ? " is-urgent" : ""}">${s.timeLeft}d</span>`
      }
      <span class="solo-hud-pill">Streak ${s.streak}${nextStreakBonus > 0 ? ` (+${nextStreakBonus})` : ""}</span>
      <span class="solo-hud-pill is-score">${s.score} poin</span>
    </div>
  </header>`;
}

function soloPowerUpBarMarkup() {
  const s = ui.solo;
  const disabledAll = s.answerSubmitted;
  const isPractice = s.mode === "practice";

  return `<div class="solo-powerups" role="group" aria-label="Power-up">
    <button
      class="solo-powerup-button"
      type="button"
      data-solo-powerup="fiftyFifty"
      ${disabledAll || s.powerUps.fiftyFifty <= 0 || s.eliminatedOptions.length > 0 ? "disabled" : ""}
    >
      50:50 (${s.powerUps.fiftyFifty})
    </button>
    <button
      class="solo-powerup-button"
      type="button"
      data-solo-powerup="skip"
      ${disabledAll || s.powerUps.skip <= 0 ? "disabled" : ""}
    >
      Skip (${s.powerUps.skip})
    </button>
    <button
      class="solo-powerup-button"
      type="button"
      data-solo-powerup="extraLife"
      ${disabledAll || isPractice || s.powerUps.extraLife <= 0 ? "disabled" : ""}
    >
      +1 Nyawa (${s.powerUps.extraLife})
    </button>
  </div>`;
}

export function soloQuestionMarkup() {
  const s = ui.solo;
  const level = getSoloLevel(s.topicId, s.levelId);
  const current = level?.questions?.[s.questionIndex];
  if (!current) return "";

  const feedback =
    s.answerFeedback && s.answerFeedback.questionIndex === s.questionIndex
      ? s.answerFeedback
      : null;

  const options = current.options
    .map((option, index) => {
      const eliminated = s.eliminatedOptions.includes(index);
      const selected = s.selectedAnswer === index;
      const isCorrectOpt = feedback && feedback.correctAnswer === index;
      const isWrongSelected = feedback && selected && !feedback.isCorrect;

      let stateClass = selected ? " is-selected" : "";
      if (isWrongSelected) stateClass += " is-answer-incorrect";
      else if (isCorrectOpt) stateClass += " is-answer-correct";
      if (eliminated) stateClass += " is-eliminated";

      const letter = String.fromCharCode(65 + index);
      return `<button
        class="quiz-option${stateClass}"
        type="button"
        data-solo-option="${index}"
        ${s.answerSubmitted || eliminated ? "disabled" : ""}
        aria-pressed="${selected}"
      >
        <span class="quiz-option-letter">${letter}</span>
        <span class="quiz-option-copy">${escapeHtml(option)}</span>
      </button>`;
    })
    .join("");

  let feedbackText = "";
  if (feedback) {
    if (feedback.timedOut) {
      feedbackText = "Waktu habis! (-1 nyawa)";
    } else if (feedback.isCorrect) {
      feedbackText = `Benar! +${feedback.pointsEarned} poin`;
    } else {
      feedbackText = s.mode === "practice" ? "Kurang tepat!" : "Salah! (-1 nyawa)";
    }
  }

  return `<div class="quiz-layout">
    ${soloHudMarkup()}
    <section class="quiz-panel" aria-live="polite">
      <div class="quiz-progress-row">
        <p class="quiz-progress">SOAL ${s.questionIndex + 1} / ${s.totalQuestions}</p>
        ${soloPowerUpBarMarkup()}
      </div>
      <div class="quiz-progress-track" role="progressbar" aria-label="Kemajuan kuis" aria-valuemin="0" aria-valuemax="${s.totalQuestions}" aria-valuenow="${s.questionIndex + 1}">
        <span style="width: ${((s.questionIndex + 1) / s.totalQuestions) * 100}%"></span>
      </div>
      <h1 class="quiz-question">${escapeHtml(current.question)}</h1>
      <div class="quiz-options" role="group" aria-label="Pilihan jawaban">${options}</div>
      ${feedback ? `<div class="answer-feedback ${feedback.isCorrect ? "is-correct" : "is-incorrect"}" role="status" aria-atomic="true">${feedbackText}</div>` : ""}
      <div class="quiz-footer-action">
        <button
          class="quiz-next-button${s.selectedAnswer !== null && !s.answerSubmitted ? " is-active" : ""}"
          type="button"
          data-solo-submit
          ${s.selectedAnswer === null || s.answerSubmitted ? "disabled" : ""}
        >
          Selanjutnya
        </button>
      </div>
    </section>
  </div>`;
}

export function soloResultMarkup() {
  const s = ui.solo;
  const topic = getSoloTopic(s.topicId);
  const nextLevel = getSoloLevel(s.topicId, s.levelId + 1);
  const isPractice = s.mode === "practice";
  const accuracy = s.totalQuestions > 0 ? Math.round((s.correctCount / s.totalQuestions) * 100) : 0;
  const title = isPractice
    ? "Latihan Selesai"
    : s.passed
      ? `Level ${s.levelId} Lulus!`
      : `Level ${s.levelId} Belum Lulus`;

  const subtitle = isPractice
    ? "Mode latihan bebas selesai. Progres level utama tidak berubah."
    : s.passed
      ? "Syarat minimal 4/5 terpenuhi. Level berikutnya siap dimainkan."
      : s.lives <= 0
        ? "Nyawa habis sebelum level selesai. Coba lagi!"
        : "Jawaban benar kurang dari 4/5. Coba lagi untuk membuka level berikutnya.";

  return `<div class="quiz-layout">
    <section class="quiz-panel solo-result-panel">
      <span class="eyebrow">${escapeHtml(topic?.title || "SINGLEPLAYER")} · LEVEL ${s.levelId}</span>
      <h1 class="quiz-question">${title}</h1>
      <p class="solo-result-subtitle">${subtitle}</p>
      <div class="solo-result-grid">
        <div class="solo-stat-item"><span>Skor Akhir</span><strong>${s.score}</strong></div>
        <div class="solo-stat-item"><span>Benar</span><strong>${s.correctCount}/${s.totalQuestions}</strong></div>
        <div class="solo-stat-item"><span>Akurasi</span><strong>${accuracy}%</strong></div>
        <div class="solo-stat-item"><span>Max Streak</span><strong>${s.maxStreak}</strong></div>
      </div>
      <div class="solo-result-actions">
        <button class="hero-play-button" type="button" data-solo-replay>Main Lagi</button>
        ${
          nextLevel && (isPractice || s.passed)
            ? `<button class="hero-play-button solo-next-level-btn" type="button" data-solo-next-level="${nextLevel.id}">Level ${nextLevel.id}</button>`
            : ""
        }
        <button class="solo-back-button" type="button" data-solo-exit>Kembali ke Menu</button>
      </div>
    </section>
  </div>`;
}
