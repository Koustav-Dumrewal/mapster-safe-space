import type {
  ActiveRound,
  AnyPlace,
  BonusQuestion,
  CountryPlace,
  GameMode,
  GuessResult,
  IndianStatePlace,
  StoredProgress,
} from "./types";
import { COUNTRIES } from "./countriesData";
import { INDIAN_STATES } from "./indiaStatesData";
import {
  DIRECTION_ARROWS,
  bearingDirection,
  computeProximity,
  createSeededRng,
  haversineDistanceKm,
  pickRandomDistractors,
  shuffleWithRng,
} from "./geo";

export const MAX_GUESSES = 6;
export const MAIN_PUZZLE_POINTS = 30;
export const BONUS_QUESTION_COUNT = 7;
export const BONUS_QUESTION_POINTS = 10;
export const TOTAL_ROUND_POINTS =
  MAIN_PUZZLE_POINTS + BONUS_QUESTION_COUNT * BONUS_QUESTION_POINTS; // 100

// Reference max distances for proximity normalization
const MAX_GLOBAL_DISTANCE_KM = 20000;
const MAX_INDIA_DISTANCE_KM = 3200;

export function getPlacesForMode(mode: GameMode): AnyPlace[] {
  return mode === "global" ? COUNTRIES : INDIAN_STATES;
}

export function getPlaceById(mode: GameMode, id: string): AnyPlace | undefined {
  return getPlacesForMode(mode).find((p) => p.id === id);
}

export function getUnseenPlaces(
  mode: GameMode,
  progress: StoredProgress
): AnyPlace[] {
  const seen = new Set(
    mode === "global" ? progress.seenGlobalIds : progress.seenNationalIds
  );
  return getPlacesForMode(mode).filter((p) => !seen.has(p.id));
}

export function pickNextPlace(
  mode: GameMode,
  progress: StoredProgress,
  seed: number = Date.now()
): AnyPlace | null {
  const unseen = getUnseenPlaces(mode, progress);
  if (unseen.length === 0) return null;
  const rng = createSeededRng(seed);
  const idx = Math.floor(rng() * unseen.length);
  return unseen[idx];
}

export function evaluateGuess(
  mode: GameMode,
  target: AnyPlace,
  guessPlace: AnyPlace
): GuessResult {
  const isCorrect = target.id === guessPlace.id;
  if (isCorrect) {
    return {
      placeId: guessPlace.id,
      name: guessPlace.name,
      distanceKm: 0,
      direction: "N",
      directionArrow: "🎉",
      proximity: 100,
      isCorrect: true,
    };
  }

  const distanceKm = haversineDistanceKm(
    guessPlace.lat,
    guessPlace.lng,
    target.lat,
    target.lng
  );
  const direction = bearingDirection(
    guessPlace.lat,
    guessPlace.lng,
    target.lat,
    target.lng
  );
  const maxDist =
    mode === "global" ? MAX_GLOBAL_DISTANCE_KM : MAX_INDIA_DISTANCE_KM;
  const proximity = computeProximity(distanceKm, maxDist);

  return {
    placeId: guessPlace.id,
    name: guessPlace.name,
    distanceKm,
    direction,
    directionArrow: DIRECTION_ARROWS[direction],
    proximity,
    isCorrect: false,
  };
}

function buildCountryBonusPool(
  target: CountryPlace,
  rng: () => number
): BonusQuestion[] {
  const all = COUNTRIES;
  const q: BonusQuestion[] = [];

  // 1. Capital
  {
    const distractors = pickRandomDistractors(
      all,
      (c) => c.id === target.id || c.capital === target.capital,
      3,
      rng
    ).map((c) => c.capital);
    q.push({
      id: `${target.id}-capital`,
      kind: "capital",
      categoryLabel: "Capital",
      prompt: `What is the capital city of ${target.name}?`,
      options: shuffleWithRng([target.capital, ...distractors], rng),
      correctAnswer: target.capital,
      explanation: `${target.capital} is the capital of ${target.name}.`,
    });
  }

  // 2. Click on the World Map (non-MCQ)
  q.push({
    id: `${target.id}-world-map`,
    kind: "world_map_click",
    categoryLabel: "World map",
    prompt: `Find and click ${target.name} on the world map.`,
    options: [],
    correctAnswer: target.isoNumeric,
    explanation: `${target.name} is located in ${target.continent}.`,
    hint: `Region hint: look in ${target.continent}.`,
  });

  // 3. Country shape guess (MCQ with real vector silhouettes)
  {
    const distractors = pickRandomDistractors(
      all,
      (c) => c.id === target.id,
      3,
      rng
    );
    const combined = shuffleWithRng([target, ...distractors], rng);
    q.push({
      id: `${target.id}-shape`,
      kind: "country_shape",
      categoryLabel: "Country shape",
      prompt: `Which silhouette matches the shape of ${target.name}?`,
      options: combined.map((c) => c.name),
      shapeOptionIds: combined.map((c) => c.isoNumeric),
      correctAnswer: target.name,
      explanation: `That's the outline of ${target.name} in ${target.continent}.`,
    });
  }

  // 4. Currency
  {
    const distractors = pickRandomDistractors(
      all,
      (c) => c.id === target.id || c.currency === target.currency,
      3,
      rng
    ).map((c) => c.currency);
    q.push({
      id: `${target.id}-currency`,
      kind: "currency",
      categoryLabel: "Currency",
      prompt: `Which currency is used in ${target.name}?`,
      options: shuffleWithRng([target.currency, ...distractors], rng),
      correctAnswer: target.currency,
      explanation: `${target.name} uses the ${target.currency}.`,
    });
  }

  // 5. Landmark
  {
    const distractors = pickRandomDistractors(
      all,
      (c) => c.id === target.id || c.landmark === target.landmark,
      3,
      rng
    ).map((c) => c.landmark);
    q.push({
      id: `${target.id}-landmark`,
      kind: "landmark",
      categoryLabel: "Landmark",
      prompt: `Which famous landmark is located in ${target.name}?`,
      options: shuffleWithRng([target.landmark, ...distractors], rng),
      correctAnswer: target.landmark,
      explanation: `${target.landmark} is one of the best-known landmarks in ${target.name}.`,
    });
  }

  // 6. Official language
  {
    const distractors = pickRandomDistractors(
      all,
      (c) => c.id === target.id || c.languages === target.languages,
      3,
      rng
    ).map((c) => c.languages);
    q.push({
      id: `${target.id}-language`,
      kind: "language",
      categoryLabel: "Language",
      prompt: `Which language(s) are officially spoken in ${target.name}?`,
      options: shuffleWithRng([target.languages, ...distractors], rng),
      correctAnswer: target.languages,
      explanation: `People in ${target.name} speak ${target.languages}.`,
    });
  }

  // 7. Neighbouring country
  if (target.neighbours[0] && !target.neighbours[0].includes("No land")) {
    const answer = target.neighbours[0];
    const distractors = pickRandomDistractors(
      all,
      (c) =>
        c.id === target.id ||
        target.neighbours.includes(c.name) ||
        c.name === answer,
      3,
      rng
    ).map((c) => c.name);
    q.push({
      id: `${target.id}-neighbour`,
      kind: "neighbour",
      categoryLabel: "Neighbour",
      prompt: `Which of these shares a land border with ${target.name}?`,
      options: shuffleWithRng([answer, ...distractors], rng),
      correctAnswer: answer,
      explanation: `${target.name} shares a border with ${answer}.`,
    });
  }

  // 8. Population
  {
    const distractors = pickRandomDistractors(
      all,
      (c) => c.id === target.id || c.population === target.population,
      3,
      rng
    ).map((c) => c.population);
    q.push({
      id: `${target.id}-population`,
      kind: "population",
      categoryLabel: "Population",
      prompt: `Roughly how many people live in ${target.name}?`,
      options: shuffleWithRng([target.population, ...distractors], rng),
      correctAnswer: target.population,
      explanation: `${target.name} has a population of ${target.population}.`,
    });
  }

  // 9. Ranking question
  if (target.rankingQuestion) {
    q.push({
      id: `${target.id}-ranking`,
      kind: "ranking",
      categoryLabel: "World rank",
      prompt: target.rankingQuestion.prompt,
      options: shuffleWithRng([...target.rankingQuestion.options], rng),
      correctAnswer: target.rankingQuestion.answer,
      explanation: target.rankingQuestion.explanation,
    });
  }

  // 10. Ocean / sea bordered
  {
    const distractors = pickRandomDistractors(
      all,
      (c) => c.id === target.id || c.ocean === target.ocean,
      3,
      rng
    ).map((c) => c.ocean);
    q.push({
      id: `${target.id}-ocean`,
      kind: "ocean",
      categoryLabel: "Oceans & seas",
      prompt: `Which ocean or sea borders ${target.name}?`,
      options: shuffleWithRng([target.ocean, ...distractors], rng),
      correctAnswer: target.ocean,
      explanation: `${target.name}: ${target.ocean}.`,
    });
  }

  // 11. Hello word
  {
    const distractors = pickRandomDistractors(
      all,
      (c) =>
        c.id === target.id || c.helloWord.word === target.helloWord.word,
      3,
      rng
    ).map((c) => c.helloWord.word);
    q.push({
      id: `${target.id}-hello`,
      kind: "hello",
      categoryLabel: "Say hello",
      prompt: `How do people commonly say "Hello" in ${target.name}?`,
      options: shuffleWithRng([target.helloWord.word, ...distractors], rng),
      correctAnswer: target.helloWord.word,
      explanation: `"${target.helloWord.word}" is a common greeting in ${target.helloWord.language}.`,
    });
  }

  // 12. Famous person
  {
    const distractors = pickRandomDistractors(
      all,
      (c) =>
        c.id === target.id ||
        c.famousPerson.name === target.famousPerson.name,
      3,
      rng
    ).map((c) => c.famousPerson.name);
    q.push({
      id: `${target.id}-famous`,
      kind: "famous_person",
      categoryLabel: "Famous figure",
      prompt: `Which famous person is closely linked with ${target.name}?`,
      options: shuffleWithRng([target.famousPerson.name, ...distractors], rng),
      correctAnswer: target.famousPerson.name,
      explanation: `${target.famousPerson.name} (${target.famousPerson.role}) is famously connected with ${target.name}.`,
    });
  }

  // 13. Two truths and a lie
  q.push({
    id: `${target.id}-2t1l`,
    kind: "two_truths_lie",
    categoryLabel: "2 truths & 1 lie",
    prompt: `Two statements about ${target.name} are true and one is false. Spot the LIE:`,
    options: shuffleWithRng(
      [...target.twoTruthsLie.truths, target.twoTruthsLie.lie],
      rng
    ),
    correctAnswer: target.twoTruthsLie.lie,
    explanation: target.twoTruthsLie.explanation,
  });

  // 14. Antipode
  q.push({
    id: `${target.id}-antipode`,
    kind: "antipode",
    categoryLabel: "Antipodes",
    prompt: `If you dug straight through the centre of the Earth from ${target.name}, where would you pop out?`,
    options: shuffleWithRng([...target.antipode.options], rng),
    correctAnswer: target.antipode.answer,
    explanation: target.antipode.explanation,
  });

  // 15. Border count
  {
    const base = target.borderCount;
    const rawOpts = new Set<string>([String(base)]);
    for (const delta of [1, 2, 3, -1, 4, 5]) {
      if (rawOpts.size >= 4) break;
      const val = base + delta;
      if (val >= 0) rawOpts.add(String(val));
    }
    q.push({
      id: `${target.id}-borders`,
      kind: "border_count",
      categoryLabel: "Borders",
      prompt: `How many countries share a land border with ${target.name}?`,
      options: shuffleWithRng(Array.from(rawOpts), rng),
      correctAnswer: String(base),
      explanation:
        base === 0
          ? `${target.name} is an island nation with 0 land borders.`
          : `${target.name} shares land borders with ${base} ${base === 1 ? "country" : "countries"}.`,
    });
  }

  // 16. National emblem
  {
    const distractors = pickRandomDistractors(
      all,
      (c) => c.id === target.id || c.emblem === target.emblem,
      3,
      rng
    ).map((c) => c.emblem);
    q.push({
      id: `${target.id}-emblem`,
      kind: "emblem",
      categoryLabel: "National emblem",
      prompt: `Which national symbol or emblem represents ${target.name}?`,
      options: shuffleWithRng([target.emblem, ...distractors], rng),
      correctAnswer: target.emblem,
      explanation: `${target.emblem} is a signature symbol of ${target.name}.`,
    });
  }

  // 17. Extra signature trivia
  q.push({
    id: `${target.id}-extra`,
    kind: "known_for",
    categoryLabel: "Signature trivia",
    prompt: target.extraTrivia.prompt,
    options: shuffleWithRng([...target.extraTrivia.options], rng),
    correctAnswer: target.extraTrivia.answer,
    explanation: target.extraTrivia.explanation,
  });

  // Always include 1 interactive map question + 1 shape guess + 5 varied MCQs
  const mustHaveIds = new Set([
    `${target.id}-world-map`,
    `${target.id}-shape`,
    `${target.id}-capital`,
  ]);
  const mustHaves = q.filter((item) => mustHaveIds.has(item.id));
  const rest = shuffleWithRng(
    q.filter((item) => !mustHaveIds.has(item.id)),
    rng
  );

  // Pick 4 from rest, then order so capital comes early, shape mid, map click nicely placed
  const selected = shuffleWithRng([...mustHaves, ...rest.slice(0, 4)], rng);
  return selected.slice(0, BONUS_QUESTION_COUNT);
}

function buildStateBonusPool(
  target: IndianStatePlace,
  rng: () => number
): BonusQuestion[] {
  const all = INDIAN_STATES;
  const label = target.isUnionTerritory ? "Union Territory" : "state";
  const q: BonusQuestion[] = [];

  // 1. Capital
  {
    const distractors = pickRandomDistractors(
      all,
      (s) => s.id === target.id || s.capital === target.capital,
      3,
      rng
    ).map((s) => s.capital);
    q.push({
      id: `${target.id}-capital`,
      kind: "capital",
      categoryLabel: "Capital",
      prompt: `What is the capital of ${target.name}?`,
      options: shuffleWithRng([target.capital, ...distractors], rng),
      correctAnswer: target.capital,
      explanation: `${target.capital} is the capital of ${target.name}.`,
    });
  }

  // 2. Neighbouring state
  if (target.neighbours[0] && !target.neighbours[0].includes("No land")) {
    const answer = target.neighbours[0];
    const distractors = pickRandomDistractors(
      all,
      (s) =>
        s.id === target.id ||
        target.neighbours.includes(s.name) ||
        s.name === answer,
      3,
      rng
    ).map((s) => s.name);
    q.push({
      id: `${target.id}-neighbour`,
      kind: "neighbour",
      categoryLabel: "Neighbour",
      prompt: `Which of these shares a border with ${target.name}?`,
      options: shuffleWithRng([answer, ...distractors], rng),
      correctAnswer: answer,
      explanation: `${target.name} shares a border with ${answer}.`,
    });
  }

  // 3. Language
  {
    const distractors = pickRandomDistractors(
      all,
      (s) => s.id === target.id || s.languages === target.languages,
      3,
      rng
    ).map((s) => s.languages);
    q.push({
      id: `${target.id}-language`,
      kind: "language",
      categoryLabel: "Language",
      prompt: `Which language(s) are widely spoken in ${target.name}?`,
      options: shuffleWithRng([target.languages, ...distractors], rng),
      correctAnswer: target.languages,
      explanation: `${target.languages} is/are widely spoken in ${target.name}.`,
    });
  }

  // 4. Landmark
  {
    const distractors = pickRandomDistractors(
      all,
      (s) => s.id === target.id || s.landmark === target.landmark,
      3,
      rng
    ).map((s) => s.landmark);
    q.push({
      id: `${target.id}-landmark`,
      kind: "landmark",
      categoryLabel: "Landmark",
      prompt: `Which famous landmark is located in ${target.name}?`,
      options: shuffleWithRng([target.landmark, ...distractors], rng),
      correctAnswer: target.landmark,
      explanation: `${target.landmark} is a famous landmark in ${target.name}.`,
    });
  }

  // 5. Ranking
  if (target.rankingQuestion) {
    q.push({
      id: `${target.id}-ranking`,
      kind: "ranking",
      categoryLabel: "India rank",
      prompt: target.rankingQuestion.prompt,
      options: shuffleWithRng([...target.rankingQuestion.options], rng),
      correctAnswer: target.rankingQuestion.answer,
      explanation: target.rankingQuestion.explanation,
    });
  }

  // 6. Water body / coast
  {
    const distractors = pickRandomDistractors(
      all,
      (s) => s.id === target.id || s.waterBody === target.waterBody,
      3,
      rng
    ).map((s) => s.waterBody);
    q.push({
      id: `${target.id}-water`,
      kind: "ocean",
      categoryLabel: "Coast & rivers",
      prompt: `Which coastal water body or geography describes ${target.name}?`,
      options: shuffleWithRng([target.waterBody, ...distractors], rng),
      correctAnswer: target.waterBody,
      explanation: `${target.name}: ${target.waterBody}.`,
    });
  }

  // 7. Hello greeting
  {
    const distractors = pickRandomDistractors(
      all,
      (s) =>
        s.id === target.id || s.helloWord.word === target.helloWord.word,
      3,
      rng
    ).map((s) => s.helloWord.word);
    q.push({
      id: `${target.id}-hello`,
      kind: "hello",
      categoryLabel: "Say hello",
      prompt: `Which traditional greeting is commonly heard in ${target.name}?`,
      options: shuffleWithRng([target.helloWord.word, ...distractors], rng),
      correctAnswer: target.helloWord.word,
      explanation: `"${target.helloWord.word}" is used in ${target.helloWord.language}.`,
    });
  }

  // 8. Famous person
  {
    const distractors = pickRandomDistractors(
      all,
      (s) =>
        s.id === target.id ||
        s.famousPerson.name === target.famousPerson.name,
      3,
      rng
    ).map((s) => s.famousPerson.name);
    q.push({
      id: `${target.id}-famous`,
      kind: "famous_person",
      categoryLabel: "Famous figure",
      prompt: `Who is closely connected with ${target.name}?`,
      options: shuffleWithRng([target.famousPerson.name, ...distractors], rng),
      correctAnswer: target.famousPerson.name,
      explanation: `${target.famousPerson.name} (${target.famousPerson.role}).`,
    });
  }

  // 9. Two truths & 1 lie
  q.push({
    id: `${target.id}-2t1l`,
    kind: "two_truths_lie",
    categoryLabel: "2 truths & 1 lie",
    prompt: `Two statements about ${target.name} are true and one is false. Spot the LIE:`,
    options: shuffleWithRng(
      [...target.twoTruthsLie.truths, target.twoTruthsLie.lie],
      rng
    ),
    correctAnswer: target.twoTruthsLie.lie,
    explanation: target.twoTruthsLie.explanation,
  });

  // 10. Border count
  {
    const base = target.borderCount;
    const rawOpts = new Set<string>([String(base)]);
    for (const delta of [1, 2, -1, 3, 4]) {
      if (rawOpts.size >= 4) break;
      const val = base + delta;
      if (val >= 0) rawOpts.add(String(val));
    }
    q.push({
      id: `${target.id}-borders`,
      kind: "border_count",
      categoryLabel: "Borders",
      prompt: `How many Indian states/UTs share a border with ${target.name}?`,
      options: shuffleWithRng(Array.from(rawOpts), rng),
      correctAnswer: String(base),
      explanation:
        base === 0
          ? `${target.name} is an island ${label} with no land borders.`
          : `${target.name} borders ${base} Indian ${base === 1 ? "state/UT" : "states/UTs"}.`,
    });
  }

  // 11. State animal / emblem
  {
    const distractors = pickRandomDistractors(
      all,
      (s) =>
        s.id === target.id ||
        s.stateAnimalOrBird === target.stateAnimalOrBird,
      3,
      rng
    ).map((s) => s.stateAnimalOrBird);
    q.push({
      id: `${target.id}-emblem`,
      kind: "emblem",
      categoryLabel: "State symbol",
      prompt: `Which animal is the official symbol of ${target.name}?`,
      options: shuffleWithRng([target.stateAnimalOrBird, ...distractors], rng),
      correctAnswer: target.stateAnimalOrBird,
      explanation: `The ${target.stateAnimalOrBird} is the official animal symbol of ${target.name}.`,
    });
  }

  // 12. Population
  {
    const distractors = pickRandomDistractors(
      all,
      (s) => s.id === target.id || s.population === target.population,
      3,
      rng
    ).map((s) => s.population);
    q.push({
      id: `${target.id}-population`,
      kind: "population",
      categoryLabel: "Population",
      prompt: `Roughly how many people live in ${target.name}?`,
      options: shuffleWithRng([target.population, ...distractors], rng),
      correctAnswer: target.population,
      explanation: `${target.name} has a population of about ${target.population}.`,
    });
  }

  // 13. Extra signature trivia
  q.push({
    id: `${target.id}-extra`,
    kind: "known_for",
    categoryLabel: "Known for",
    prompt: target.extraTrivia.prompt,
    options: shuffleWithRng([...target.extraTrivia.options], rng),
    correctAnswer: target.extraTrivia.answer,
    explanation: target.extraTrivia.explanation,
  });

  // Always include capital + ranking (when available) + 2 truths & a lie
  const mustHaveIds = new Set([
    `${target.id}-capital`,
    `${target.id}-ranking`,
    `${target.id}-2t1l`,
  ]);
  const mustHaves = q.filter((item) => mustHaveIds.has(item.id));
  const rest = shuffleWithRng(
    q.filter((item) => !mustHaveIds.has(item.id)),
    rng
  );

  return shuffleWithRng(
    [...mustHaves, ...rest.slice(0, BONUS_QUESTION_COUNT - mustHaves.length)],
    rng
  ).slice(0, BONUS_QUESTION_COUNT);
}

export function createRound(
  mode: GameMode,
  target: AnyPlace,
  seed: number = Date.now()
): ActiveRound {
  const rng = createSeededRng(seed);
  const bonusQuestions =
    target.mode === "global"
      ? buildCountryBonusPool(target, rng)
      : buildStateBonusPool(target, rng);

  return {
    roundId: `${mode}-${target.id}-${seed}`,
    mode,
    target,
    phase: "main",
    guesses: [],
    mainSolved: false,
    mainRevealed: false,
    mainPoints: 0,
    bonusQuestions,
    bonusIndex: 0,
    bonusRecords: [],
    bonusPoints: 0,
    currentQuestionAnswered: false,
    lastSelectedAnswer: null,
    startedAt: Date.now(),
    completedEventSent: false,
  };
}
