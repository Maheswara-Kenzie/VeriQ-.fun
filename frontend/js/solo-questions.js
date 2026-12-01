// Bank soal mode Singleplayer (terpisah dari bank soal multiplayer).
// Catatan: Soal di bawah adalah data placeholder sementara untuk pengujian Fase 1
// dan akan diganti dengan draf soal final pada Fase 2.

function createPlaceholderQuestions(topicTitle, levelNumber) {
  return Array.from({ length: 5 }, (_, index) => {
    const num = index + 1;
    return {
      question: `[Placeholder ${topicTitle} - Level ${levelNumber} Soal ${num}] Pilih jawaban yang benar untuk uji alur solo:`,
      options: [
        `Jawaban benar (A) — ${topicTitle} L${levelNumber}.${num}`,
        `Pengecoh B — ${topicTitle} L${levelNumber}.${num}`,
        `Pengecoh C — ${topicTitle} L${levelNumber}.${num}`,
        `Pengecoh D — ${topicTitle} L${levelNumber}.${num}`,
      ],
      answer: 0,
    };
  });
}

function createLevels(topicTitle) {
  return Array.from({ length: 5 }, (_, index) => {
    const levelId = index + 1;
    return {
      id: levelId,
      title: `Level ${levelId}`,
      questions: createPlaceholderQuestions(topicTitle, levelId),
    };
  });
}

export const SOLO_TOPICS = [
  {
    id: "pengetahuan-umum",
    title: "Pengetahuan Umum",
    description: "Uji wawasan umum dari tingkat dasar hingga menengah dalam 5 level bertahap.",
    levels: createLevels("Pengetahuan Umum"),
  },
  {
    id: "biologi-dasar",
    title: "Biologi Dasar",
    description: "Pahami konsep fundamental biologi secara bertahap dalam 5 level tantangan.",
    levels: createLevels("Biologi Dasar"),
  },
];

export function getSoloTopic(topicId) {
  return SOLO_TOPICS.find((topic) => topic.id === topicId) || null;
}

export function getSoloLevel(topicId, levelId) {
  const topic = getSoloTopic(topicId);
  if (!topic) return null;
  return topic.levels.find((level) => level.id === levelId) || null;
}
