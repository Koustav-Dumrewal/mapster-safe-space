export type Cohort =
  | "Child"
  | "Teenager"
  | "Parent"
  | "YoungAdult"
  | "Adult"
  | "Family";

export type ToolEvent = {
  action: "view" | "complete" | "positive" | "negative";
  roundId?: string;
};

export type ToolProps = {
  cohort?: Cohort;
  soundEnabled?: boolean;
  reducedMotion?: boolean;
  onEvent?: (event: ToolEvent) => void;
  onExit?: () => void;
};

export type GameMode = "global" | "national";

export type DirectionCode = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";

export type GuessResult = {
  placeId: string;
  name: string;
  distanceKm: number;
  direction: DirectionCode;
  directionArrow: string;
  proximity: number; // 0 to 100
  isCorrect: boolean;
};

export type BonusQuestionKind =
  | "capital"
  | "neighbour"
  | "currency"
  | "language"
  | "landmark"
  | "population"
  | "world_map_click"
  | "ranking"
  | "ocean"
  | "hello"
  | "famous_person"
  | "two_truths_lie"
  | "country_shape"
  | "emblem"
  | "border_count"
  | "antipode"
  | "known_for"
  | "continent"
  | "subregion"
  | "landlocked"
  | "calling_code"
  | "tld"
  | "area"
  | "hemisphere"
  | "state_type"
  | "region";

export type BonusQuestion = {
  id: string;
  kind: BonusQuestionKind;
  prompt: string;
  options: string[]; // Empty for world_map_click
  correctAnswer: string;
  explanation: string;
  hint?: string;
  shapeOptionIds?: string[];
  categoryLabel: string;
};

export type PlaceBase = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  capital: string;
  neighbours: string[];
  languages: string;
  landmark?: string;
  population?: string;
  rankingQuestion?: {
    prompt: string;
    options: [string, string, string, string];
    answer: string;
    explanation: string;
  };
  helloWord?: {
    word: string;
    language: string;
  };
  famousPerson?: {
    name: string;
    role: string;
  };
  twoTruthsLie?: {
    truths: [string, string];
    lie: string;
    explanation: string;
  };
  emblem?: string;
  borderCount: number;
  knownFor: string;
  extraTrivia?: {
    prompt: string;
    options: [string, string, string, string];
    answer: string;
    explanation: string;
  };
};

export type CountryPlace = PlaceBase & {
  mode: "global";
  iso2: string; // lowercase for flag-icons e.g. "jp"
  isoNumeric: string; // 3-digit string matching world-atlas e.g. "392"
  continent: string;
  subregion?: string;
  currency: string;
  ocean?: string;
  landlocked?: boolean;
  areaKm2?: number;
  callingCode?: string;
  tld?: string;
  unMember?: boolean;
  antipode?: {
    answer: string;
    options: [string, string, string, string];
    explanation: string;
  };
};

export type IndianStatePlace = PlaceBase & {
  mode: "national";
  isUnionTerritory: boolean;
  region: string;
  waterBody: string;
  /** Matches feature.properties.ST_NM or name in the India GeoJSON */
  geojsonName: string;
  /** Optional fallback SVG path when needed */
  shapePath?: string;
  stateAnimalOrBird: string;
  code: string;
  areaKm2?: number;
};

export type AnyPlace = CountryPlace | IndianStatePlace;

export type RoundPhase = "main" | "bonus" | "summary";

export type StoredProgress = {
  version: 1;
  seenGlobalIds: string[];
  seenNationalIds: string[];
  totalRoundsPlayed: number;
  totalPointsEarned: number;
  bestStreak: number;
  currentStreak: number;
  perfectRounds: number;
};

export type BonusAnswerRecord = {
  questionId: string;
  categoryLabel: string;
  kind: BonusQuestionKind;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  pointsAwarded: number;
};

export type ActiveRound = {
  roundId: string;
  mode: GameMode;
  target: AnyPlace;
  phase: RoundPhase;
  guesses: GuessResult[];
  /** Random permutation of [0,1,2,3,4,5] determined at round start */
  tileRevealOrder: number[];
  /** Indices currently uncovered (grows by 1 with each wrong guess; all 6 on finish) */
  revealedTiles: number[];
  mainSolved: boolean;
  mainRevealed: boolean;
  mainPoints: number;
  bonusQuestions: BonusQuestion[];
  bonusIndex: number; // 0..6
  bonusRecords: BonusAnswerRecord[];
  bonusPoints: number;
  currentQuestionAnswered: boolean;
  lastSelectedAnswer: string | null;
  startedAt: number;
  completedEventSent: boolean;
  /** Question kinds whose answers have already been revealed via hints this round */
  hintTopicsUsed?: BonusQuestionKind[];
};
