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
import world50m from "world-atlas/countries-50m.json";
import {
  DIRECTION_ARROWS,
  bearingDirection,
  computeProximity,
  createSeededRng,
  haversineDistanceKm,
  pickRandomDistractors,
  pickUniqueValues,
  shuffleWithRng,
} from "./geo";

export const MAX_GUESSES = 6;
export const MAIN_PUZZLE_POINTS = 30;
export const BONUS_QUESTION_COUNT = 7;
export const BONUS_QUESTION_POINTS = 10;
export const TOTAL_ROUND_POINTS =
  MAIN_PUZZLE_POINTS + BONUS_QUESTION_COUNT * BONUS_QUESTION_POINTS; // 100

const MAX_GLOBAL_DISTANCE_KM = 20000;
const MAX_INDIA_DISTANCE_KM = 3200;

/** Exact set of ISO numeric codes present with real high-res geometry in countries-50m.json */
const WORLD_50M_ISO_SET = new Set<string>(
  (
    (world50m as unknown as {
      objects?: { countries?: { geometries?: Array<{ id?: string | number }> } };
    }).objects?.countries?.geometries ?? []
  )
    .map((g) => (g.id !== undefined && g.id !== null ? String(g.id).padStart(3, "0") : ""))
    .filter(Boolean)
);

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

function formatArea(area: number): string {
  return `${area.toLocaleString("en-IN")} sq km`;
}

function computeAntipodeAnswer(
  target: CountryPlace,
  all: CountryPlace[],
  rng: () => number
): { answer: string; options: string[]; explanation: string } {
  if (target.antipode) {
    return {
      answer: target.antipode.answer,
      options: shuffleWithRng([...target.antipode.options], rng),
      explanation: target.antipode.explanation,
    };
  }

  // Exact antipode coordinates
  const antLat = -target.lat;
  const antLng = target.lng >= 0 ? target.lng - 180 : target.lng + 180;

  let nearest: CountryPlace | null = null;
  let nearestDist = Infinity;
  for (const c of all) {
    if (c.id === target.id) continue;
    const d = haversineDistanceKm(antLat, antLng, c.lat, c.lng);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = c;
    }
  }

  const labelFor = (c: CountryPlace) =>
    `${c.name} (${c.subregion || c.continent})`;

  // Friendly, clear description: nearest landmass / country to the exact antipode
  const oceanName =
    antLat < -50
      ? "Southern Ocean"
      : antLng > -180 && antLng < -70
      ? "Pacific Ocean"
      : antLng >= -70 && antLng <= 20
      ? "Atlantic Ocean"
      : "Indian / Pacific Ocean";

  const answer =
    nearest && nearestDist <= 1400
      ? `Near ${labelFor(nearest)}`
      : `${oceanName} (closest to ${nearest ? nearest.name : "open sea"})`;

  const distractorCandidates = pickUniqueValues(
    all,
    (c) => {
      if (c.id === target.id || (nearest && c.id === nearest.id)) return undefined;
      if (haversineDistanceKm(antLat, antLng, c.lat, c.lng) < 4000) return undefined;
      return `Near ${labelFor(c)}`;
    },
    answer,
    3,
    rng
  );

  return {
    answer,
    options: shuffleWithRng([answer, ...distractorCandidates], rng),
    explanation: `The exact opposite point of ${target.name} is at ${antLat.toFixed(1)}°, ${antLng.toFixed(1)}° — ${answer}.`,
  };
}

function buildCountryBonusPoolFull(
  target: CountryPlace,
  rng: () => number
): BonusQuestion[] {
  const all = COUNTRIES;
  const q: BonusQuestion[] = [];

  // 1. Capital
  if (target.capital && target.capital !== "No official capital") {
    const distractors = pickUniqueValues(
      all,
      (c) => (c.id !== target.id && c.capital !== "No official capital" ? c.capital : undefined),
      target.capital,
      3,
      rng
    );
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

  // 2. Continent / Region
  {
    const distinctContinents = Array.from(
      new Set(all.map((c) => c.continent).filter((x) => x && x !== target.continent))
    );
    const distractors = shuffleWithRng(distinctContinents, rng).slice(0, 3);
    q.push({
      id: `${target.id}-continent`,
      kind: "continent",
      categoryLabel: "Continent",
      prompt: `Which region or continent is ${target.name} located in?`,
      options: shuffleWithRng([target.continent, ...distractors], rng),
      correctAnswer: target.continent,
      explanation: `${target.name} is located in ${target.subregion || target.continent}.`,
    });
  }

  // 3. Subregion
  if (target.subregion && target.subregion !== target.continent) {
    const distinctSubs = Array.from(
      new Set(
        all
          .map((c) => c.subregion)
          .filter((x): x is string => Boolean(x && x !== target.subregion))
      )
    );
    const distractors = shuffleWithRng(distinctSubs, rng).slice(0, 3);
    q.push({
      id: `${target.id}-subregion`,
      kind: "subregion",
      categoryLabel: "Subregion",
      prompt: `Which subregion best places ${target.name}?`,
      options: shuffleWithRng([target.subregion, ...distractors], rng),
      correctAnswer: target.subregion,
      explanation: `${target.name} is part of ${target.subregion}.`,
    });
  }

  // 4. Currency
  if (target.currency && !target.currency.startsWith("No single")) {
    const distractors = pickUniqueValues(
      all,
      (c) => (c.id !== target.id && !c.currency.startsWith("No single") ? c.currency : undefined),
      target.currency,
      3,
      rng
    );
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

  // 5. Language
  if (target.languages && target.languages !== "Varies locally") {
    const distractors = pickUniqueValues(
      all,
      (c) => (c.id !== target.id && c.languages !== "Varies locally" ? c.languages : undefined),
      target.languages,
      3,
      rng
    );
    q.push({
      id: `${target.id}-language`,
      kind: "language",
      categoryLabel: "Language",
      prompt: `Which language(s) are officially spoken in ${target.name}?`,
      options: shuffleWithRng([target.languages, ...distractors], rng),
      correctAnswer: target.languages,
      explanation: `Common official language(s) in ${target.name}: ${target.languages}.`,
    });
  }

  // 6. Calling code (new dynamic theme!)
  if (target.callingCode) {
    const distinctCodes = Array.from(
      new Set(
        all
          .map((c) => c.callingCode)
          .filter((x): x is string => Boolean(x && x !== target.callingCode))
      )
    );
    const distractors = shuffleWithRng(distinctCodes, rng).slice(0, 3);
    q.push({
      id: `${target.id}-calling`,
      kind: "calling_code",
      categoryLabel: "Dialing code",
      prompt: `What is the international phone calling code for ${target.name}?`,
      options: shuffleWithRng([target.callingCode, ...distractors], rng),
      correctAnswer: target.callingCode,
      explanation: `Phone numbers in ${target.name} start with ${target.callingCode}.`,
    });
  }

  // 7. Internet domain / TLD (new dynamic theme!)
  if (target.tld) {
    const distinctTlds = Array.from(
      new Set(
        all
          .map((c) => c.tld)
          .filter((x): x is string => Boolean(x && x !== target.tld))
      )
    );
    const distractors = shuffleWithRng(distinctTlds, rng).slice(0, 3);
    q.push({
      id: `${target.id}-tld`,
      kind: "tld",
      categoryLabel: "Web domain",
      prompt: `Which country web domain belongs to ${target.name}?`,
      options: shuffleWithRng([target.tld, ...distractors], rng),
      correctAnswer: target.tld,
      explanation: `Websites registered for ${target.name} use the ${target.tld} domain.`,
    });
  }

  // 8. Hemisphere (new dynamic theme!)
  {
    const ns = target.lat >= 0 ? "Northern" : "Southern";
    const ew = target.lng >= 0 ? "Eastern" : "Western";
    const correct = `${ns} & ${ew}`;
    q.push({
      id: `${target.id}-hemisphere`,
      kind: "hemisphere",
      categoryLabel: "Hemispheres",
      prompt: `Which pair of hemispheres contains ${target.name}?`,
      options: shuffleWithRng(
        [
          "Northern & Eastern",
          "Northern & Western",
          "Southern & Eastern",
          "Southern & Western",
        ],
        rng
      ),
      correctAnswer: correct,
      explanation: `${target.name} lies in the ${correct} hemispheres.`,
    });
  }

  // 9. Landlocked vs Coastal (new dynamic theme!)
  if (typeof target.landlocked === "boolean") {
    const correct = target.landlocked
      ? "Landlocked (no ocean coastline)"
      : "Coastal / Island (touches sea or ocean)";
    q.push({
      id: `${target.id}-landlocked`,
      kind: "landlocked",
      categoryLabel: "Coastline",
      prompt: `Which statement best describes ${target.name}'s coastline?`,
      options: shuffleWithRng(
        [
          "Landlocked (no ocean coastline)",
          "Coastal / Island (touches sea or ocean)",
        ],
        rng
      ),
      correctAnswer: correct,
      explanation: target.landlocked
        ? `${target.name} is completely surrounded by land.`
        : `${target.name} has a coastline opening onto a sea or ocean.`,
    });
  }

  // 10. Border count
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
      prompt: `How many countries share a direct land border with ${target.name}?`,
      options: shuffleWithRng(Array.from(rawOpts), rng),
      correctAnswer: String(base),
      explanation:
        base === 0
          ? `${target.name} has 0 direct land borders.`
          : `${target.name} borders ${base} ${base === 1 ? "country" : "countries"}.`,
    });
  }

  // 11. Approximate area (new dynamic theme!)
  if (target.areaKm2 && target.areaKm2 > 0) {
    const answer = formatArea(target.areaKm2);
    const distractors = pickRandomDistractors(
      all,
      (c) =>
        c.id === target.id ||
        !c.areaKm2 ||
        Math.abs(c.areaKm2 - target.areaKm2!) / target.areaKm2! < 0.35,
      3,
      rng
    ).map((c) => formatArea(c.areaKm2!));
    if (distractors.length === 3) {
      q.push({
        id: `${target.id}-area`,
        kind: "area",
        categoryLabel: "Land area",
        prompt: `What is the approximate total area of ${target.name}?`,
        options: shuffleWithRng([answer, ...distractors], rng),
        correctAnswer: answer,
        explanation: `${target.name} covers roughly ${answer}.`,
      });
    }
  }

  // 12. Neighbour (when landlocked/bordering)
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

  // 13. Curated extras (when present for this country)
  if (target.landmark) {
    const withLandmarks = all.filter((c) => c.landmark && c.id !== target.id);
    if (withLandmarks.length >= 3) {
      const distractors = shuffleWithRng(withLandmarks, rng)
        .slice(0, 3)
        .map((c) => c.landmark!);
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
  }

  if (target.helloWord) {
    const withHello = all.filter(
      (c) =>
        c.helloWord &&
        c.id !== target.id &&
        c.helloWord.word !== target.helloWord!.word
    );
    if (withHello.length >= 3) {
      const distractors = shuffleWithRng(withHello, rng)
        .slice(0, 3)
        .map((c) => c.helloWord!.word);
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
  }

  if (target.famousPerson) {
    const withPeople = all.filter((c) => c.famousPerson && c.id !== target.id);
    if (withPeople.length >= 3) {
      const distractors = shuffleWithRng(withPeople, rng)
        .slice(0, 3)
        .map((c) => c.famousPerson!.name);
      q.push({
        id: `${target.id}-famous`,
        kind: "famous_person",
        categoryLabel: "Famous figure",
        prompt: `Which famous person is closely linked with ${target.name}?`,
        options: shuffleWithRng([target.famousPerson.name, ...distractors], rng),
        correctAnswer: target.famousPerson.name,
        explanation: `${target.famousPerson.name} (${target.famousPerson.role}).`,
      });
    }
  }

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

  if (target.twoTruthsLie) {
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
  }

  // Antipode (now generated accurately for ALL countries!)
  {
    const anti = computeAntipodeAnswer(target, all, rng);
    q.push({
      id: `${target.id}-antipode`,
      kind: "antipode",
      categoryLabel: "Antipodes",
      prompt: `If you dug straight through the centre of the Earth from ${target.name}, where would you pop out?`,
      options: anti.options,
      correctAnswer: anti.answer,
      explanation: anti.explanation,
    });
  }

  // Interactive world map click & country shape ONLY when real 50m geometry exists
  if (
    target.isoNumeric &&
    target.isoNumeric !== "000" &&
    WORLD_50M_ISO_SET.has(target.isoNumeric)
  ) {
    q.push({
      id: `${target.id}-world-map`,
      kind: "world_map_click",
      categoryLabel: "World map",
      prompt: `Find and click ${target.name} on the world map.`,
      options: [],
      correctAnswer: target.isoNumeric,
      explanation: `${target.name} is located in ${target.subregion || target.continent}.`,
      hint: `Hint: look in ${target.subregion || target.continent}.`,
    });

    const shapePool = all.filter(
      (c) =>
        c.id !== target.id &&
        c.isoNumeric &&
        WORLD_50M_ISO_SET.has(c.isoNumeric)
    );
    const shapeDistractors = shuffleWithRng(shapePool, rng).slice(0, 3);
    const combined = shuffleWithRng([target, ...shapeDistractors], rng);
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

  // Return full shuffled pool so createRound can slice 7 and replace spoiled ones
  return shuffleWithRng(q, rng);
}

function buildStateBonusPoolFull(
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

  // Note: "State or Union Territory?" is intentionally omitted because the badge
  // on the boundary card already tells the player whether it is a State or UT.

  // 2. Known for (signature trivia inspired by place culture & highlights)
  if (target.knownFor) {
    const distractors = pickUniqueValues(
      all,
      (s) => (s.id !== target.id ? s.knownFor : undefined),
      target.knownFor,
      3,
      rng
    );
    q.push({
      id: `${target.id}-known-for`,
      kind: "known_for",
      categoryLabel: "Known for",
      prompt: `What is ${target.name} especially known for?`,
      options: shuffleWithRng([target.knownFor, ...distractors], rng),
      correctAnswer: target.knownFor,
      explanation: `${target.name} is well known for ${target.knownFor}.`,
    });
  }

  // 3. Geographic Zone / Region (automatically swapped if player reveals the region hint)
  {
    const zones = Array.from(
      new Set(all.map((s) => s.region).filter((r) => r !== target.region))
    );
    const distractors = shuffleWithRng(zones, rng).slice(0, 3);
    q.push({
      id: `${target.id}-region`,
      kind: "region",
      categoryLabel: "Region",
      prompt: `Which part of India is ${target.name} located in?`,
      options: shuffleWithRng([target.region, ...distractors], rng),
      correctAnswer: target.region,
      explanation: `${target.name} sits in the ${target.region} region of India.`,
    });
  }

  // 4. Neighbouring state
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

  // 5. Language
  {
    const distractors = pickUniqueValues(
      all,
      (s) => (s.id !== target.id ? s.languages : undefined),
      target.languages,
      3,
      rng
    );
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

  // 6. Landmark
  if (target.landmark) {
    const distractors = pickRandomDistractors(
      all,
      (s) =>
        s.id === target.id ||
        !s.landmark ||
        s.landmark === target.landmark,
      3,
      rng
    ).map((s) => s.landmark!);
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

  // 7. Water body / coast
  {
    const distractors = pickUniqueValues(
      all,
      (s) => (s.id !== target.id ? s.waterBody : undefined),
      target.waterBody,
      3,
      rng
    );
    q.push({
      id: `${target.id}-water`,
      kind: "ocean",
      categoryLabel: "Coast & rivers",
      prompt: `Which water body or geography describes ${target.name}?`,
      options: shuffleWithRng([target.waterBody, ...distractors], rng),
      correctAnswer: target.waterBody,
      explanation: `${target.name}: ${target.waterBody}.`,
    });
  }

  // 8. State animal symbol
  {
    const distractors = pickUniqueValues(
      all,
      (s) => (s.id !== target.id ? s.stateAnimalOrBird : undefined),
      target.stateAnimalOrBird,
      3,
      rng
    );
    q.push({
      id: `${target.id}-emblem`,
      kind: "emblem",
      categoryLabel: "State symbol",
      prompt: `Which animal is an official symbol of ${target.name}?`,
      options: shuffleWithRng([target.stateAnimalOrBird, ...distractors], rng),
      correctAnswer: target.stateAnimalOrBird,
      explanation: `${target.stateAnimalOrBird} is associated with ${target.name}.`,
    });
  }

  // 9. Border count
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

  // 10. Population
  if (target.population) {
    const distractors = pickRandomDistractors(
      all,
      (s) =>
        s.id === target.id ||
        !s.population ||
        s.population === target.population,
      3,
      rng
    ).map((s) => s.population!);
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

  // 11. Approximate area
  if (target.areaKm2) {
    const answer = formatArea(target.areaKm2);
    const distractors = pickRandomDistractors(
      all,
      (s) => s.id === target.id || !s.areaKm2,
      3,
      rng
    ).map((s) => formatArea(s.areaKm2!));
    q.push({
      id: `${target.id}-area`,
      kind: "area",
      categoryLabel: "Land area",
      prompt: `Roughly how large is ${target.name} by land area?`,
      options: shuffleWithRng([answer, ...distractors], rng),
      correctAnswer: answer,
      explanation: `${target.name} spans about ${answer}.`,
    });
  }

  // 12. Ranking (when present)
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

  // 13. Greeting (when present)
  if (target.helloWord) {
    const withHello = all.filter(
      (s) =>
        s.helloWord &&
        s.id !== target.id &&
        s.helloWord.word !== target.helloWord!.word
    );
    if (withHello.length >= 3) {
      const distractors = shuffleWithRng(withHello, rng)
        .slice(0, 3)
        .map((s) => s.helloWord!.word);
      q.push({
        id: `${target.id}-hello`,
        kind: "hello",
        categoryLabel: "Say hello",
        prompt: `Which greeting is commonly heard in ${target.name}?`,
        options: shuffleWithRng([target.helloWord.word, ...distractors], rng),
        correctAnswer: target.helloWord.word,
        explanation: `"${target.helloWord.word}" is used in ${target.helloWord.language}.`,
      });
    }
  }

  return shuffleWithRng(q, rng);
}

export function createRound(
  mode: GameMode,
  target: AnyPlace,
  seed: number = Date.now()
): ActiveRound {
  const rng = createSeededRng(seed);
  const fullPool =
    target.mode === "global"
      ? buildCountryBonusPoolFull(target, rng)
      : buildStateBonusPoolFull(target, rng);

  const shuffledPool = shuffleWithRng(fullPool, rng);

  // Give Antipodes a friendly chance (~45%) to appear in Global rounds when not already picked
  let bonusQuestions = shuffledPool.slice(0, BONUS_QUESTION_COUNT);
  if (
    target.mode === "global" &&
    rng() < 0.45 &&
    !bonusQuestions.some((q) => q.kind === "antipode")
  ) {
    const antiQ = shuffledPool.find((q) => q.kind === "antipode");
    if (antiQ) {
      bonusQuestions = shuffleWithRng(
        [...bonusQuestions.slice(0, BONUS_QUESTION_COUNT - 1), antiQ],
        rng
      );
    }
  }

  bonusQuestions = bonusQuestions.map(dedupeQuestionOptions);

  const tileRevealOrder = shuffleWithRng([0, 1, 2, 3, 4, 5], rng);

  return {
    roundId: `${mode}-${target.id}-${seed}`,
    mode,
    target,
    phase: "main",
    guesses: [],
    tileRevealOrder,
    revealedTiles: [], // 6 parts covered initially; 1 revealed randomly per wrong guess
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
    hintTopicsUsed: [],
  };
}

function dedupeQuestionOptions(bq: BonusQuestion): BonusQuestion {
  if (bq.kind === "world_map_click" || bq.kind === "country_shape") {
    return bq;
  }
  const seen = new Set<string>();
  const uniqueOptions: string[] = [];
  for (const opt of bq.options) {
    const key = opt.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueOptions.push(opt);
    }
  }
  return { ...bq, options: uniqueOptions };
}

/**
 * Replaces any upcoming (not-yet-answered) bonus questions whose `kind` was
 * revealed by a hint, pulling fresh unspoiled questions from the target's full pool.
 */
export function replaceSpoiledBonusQuestions(
  round: ActiveRound,
  spoiledKinds: BonusQuestion["kind"][]
): BonusQuestion[] {
  const spoiledSet = new Set(spoiledKinds);
  const rng = createSeededRng(round.startedAt + 97);
  const fullPool = (
    round.target.mode === "global"
      ? buildCountryBonusPoolFull(round.target, rng)
      : buildStateBonusPoolFull(round.target, rng)
  ).map(dedupeQuestionOptions);

  const lockedCount =
    round.phase === "main"
      ? 0
      : round.bonusIndex + (round.currentQuestionAnswered ? 1 : 0);

  const existingIds = new Set(
    round.bonusQuestions.slice(0, lockedCount).map((q) => q.id)
  );
  const nextQuestions = [...round.bonusQuestions];

  // Track IDs we plan to keep so replacements stay unique
  for (let i = lockedCount; i < nextQuestions.length; i++) {
    if (!spoiledSet.has(nextQuestions[i].kind)) {
      existingIds.add(nextQuestions[i].id);
    }
  }

  for (let i = lockedCount; i < nextQuestions.length; i++) {
    const current = nextQuestions[i];
    if (!spoiledSet.has(current.kind)) continue;

    const replacement = fullPool.find(
      (cand) => !spoiledSet.has(cand.kind) && !existingIds.has(cand.id)
    );
    if (replacement) {
      nextQuestions[i] = replacement;
      existingIds.add(replacement.id);
    }
  }

  return nextQuestions;
}
