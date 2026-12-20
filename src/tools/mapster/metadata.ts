import type { Cohort } from "./types";

export const MAPSTER_CATALOGUE_METADATA = {
  id: "mapster",
  title: "Mapster",
  shortLabel: "Mapster",
  description:
    "Guess world flags or Indian states and union territories with distance clues, then answer 7 geography trivia questions for 100 points.",
  icon: "🧭",
  href: "/mapster",
  family: "child_learning",
  mode: "learning",
  intensity: "medium",
  availability: "available",
  audience: [
    "Child",
    "Teenager",
    "Parent",
    "YoungAdult",
    "Adult",
    "Family",
  ] as Cohort[],
  tags: [
    "geography",
    "flags",
    "india",
    "world-map",
    "trivia",
    "puzzle",
    "learning",
  ],
  minAge: 8,
  requiresParent: false,
  childSafe: true,
  durationMinutes: 5,
  canAppearOn: ["home", "daily"],
  retention: {
    storesProgress: true,
    storageKey: "ss:mapster:v1",
  },
} as const;

export const MAPSTER_RECOMMENDATION_LABELS = {
  topic: "play",
  interests: ["nature", "language", "strategy", "learning"],
  purposes: ["learn", "practise", "discover"],
  proposedTaxonomyAdditions: ["geography", "flags", "world_trivia", "india_states"],
} as const;

export const MAPSTER_SEO = {
  title: "Mapster — Flag, State Boundary & Geography Trivia Game",
  description:
    "Play unlimited rounds of Mapster with no repeats. Identify world flags or Indian state and union territory boundaries, then complete 7 bonus trivia questions to hit 100 points.",
  proposedPath: "/mapster",
} as const;

export const MAPSTER_RELATED_SUGGESTIONS = [
  "World Capitals Quick Quiz",
  "Rivers & Mountains of India",
  "Compass & Distance Estimation",
] as const;
