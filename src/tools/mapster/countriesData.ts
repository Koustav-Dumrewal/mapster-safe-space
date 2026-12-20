import worldCountries from "world-countries";
import type { CountryPlace } from "./types";

/**
 * Rich hand-curated trivia overrides for featured countries.
 * All other countries in the world are automatically loaded from `world-countries`
 * with accurate flags, capitals, coordinates, currencies, languages, neighbours,
 * subregions, calling codes, TLDs, area, and landlocked/coastal status.
 */
const CURATED_OVERRIDES: Record<string, Partial<CountryPlace>> = {
  jp: {
    landmark: "Mount Fuji",
    population: "~124 million",
    ocean: "Pacific Ocean",
    rankingQuestion: {
      prompt: "Which spot does Japan hold in the world for total number of earthquakes recorded?",
      options: ["1st", "2nd", "5th", "10th"],
      answer: "1st",
      explanation: "Japan sits on the Pacific Ring of Fire and records more earthquakes than any other country.",
    },
    helloWord: { word: "Konnichiwa", language: "Japanese" },
    famousPerson: { name: "Hayao Miyazaki", role: "legendary anime film director" },
    twoTruthsLie: {
      truths: ["Japan has more than 14,000 islands.", "Its bullet trains are called Shinkansen."],
      lie: "Japan shares a land border with South Korea.",
      explanation: "Japan is an island nation separated from South Korea by the Korea Strait.",
    },
    emblem: "Imperial Chrysanthemum",
    antipode: {
      answer: "Off the coast of Brazil / Uruguay",
      options: ["Off the coast of Brazil / Uruguay", "Central Australia", "Northern Canada", "Sahara Desert"],
      explanation: "Japan's opposite point lies in the South Atlantic Ocean near Brazil and Uruguay.",
    },
    knownFor: "cherry blossoms, Shinkansen trains, and Mount Fuji",
  },
  in: {
    landmark: "Taj Mahal",
    population: "~1.44 billion",
    ocean: "Indian Ocean",
    rankingQuestion: {
      prompt: "India is the ___ largest country in the world by land area.",
      options: ["3rd", "5th", "7th", "9th"],
      answer: "7th",
      explanation: "India ranks 7th by land area, right after Australia and ahead of Argentina.",
    },
    helloWord: { word: "Namaste", language: "Hindi / Sanskrit" },
    famousPerson: { name: "Dr. A. P. J. Abdul Kalam", role: "scientist and former President" },
    twoTruthsLie: {
      truths: ["India is the world's most populous country.", "Chess originated in ancient India."],
      lie: "The Tropic of Capricorn passes through central India.",
      explanation: "The Tropic of Cancer (not Capricorn) passes through eight Indian states.",
    },
    emblem: "Lion Capital of Ashoka",
    knownFor: "the Taj Mahal, diverse languages, and rich spice heritage",
  },
  fr: {
    landmark: "Eiffel Tower",
    population: "~68 million",
    ocean: "Atlantic Ocean",
    rankingQuestion: {
      prompt: "France is the ___ most-visited country in the world for international tourists.",
      options: ["1st", "3rd", "5th", "8th"],
      answer: "1st",
      explanation: "France welcomes more international visitors each year than any other country.",
    },
    helloWord: { word: "Bonjour", language: "French" },
    famousPerson: { name: "Marie Curie", role: "pioneering physicist and chemist" },
    twoTruthsLie: {
      truths: ["France spans the most time zones of any country.", "The Louvre is the world's largest art museum."],
      lie: "France borders Portugal on its southwest edge.",
      explanation: "Spain separates France from Portugal.",
    },
    emblem: "Gallic Rooster",
    knownFor: "the Eiffel Tower, croissants, and world-famous art museums",
  },
  br: {
    landmark: "Christ the Redeemer",
    population: "~216 million",
    ocean: "Atlantic Ocean",
    rankingQuestion: {
      prompt: "Brazil is the ___ largest country in the world by land area.",
      options: ["2nd", "4th", "5th", "8th"],
      answer: "5th",
      explanation: "Brazil is the 5th largest country in the world and the largest in South America.",
    },
    helloWord: { word: "Olá", language: "Portuguese" },
    famousPerson: { name: "Pelé", role: "football legend" },
    twoTruthsLie: {
      truths: ["Brazil is the only Portuguese-speaking country in South America.", "Most of the Amazon Rainforest lies in Brazil."],
      lie: "Brazil borders Chile on the Andes mountains.",
      explanation: "Brazil borders almost every South American country except Chile and Ecuador.",
    },
    emblem: "Southern Cross Coat of Arms",
    knownFor: "the Amazon Rainforest, football, and Rio Carnival",
  },
  eg: {
    landmark: "Great Pyramid of Giza",
    population: "~112 million",
    ocean: "Mediterranean Sea & Red Sea",
    helloWord: { word: "Marhaba", language: "Arabic" },
    famousPerson: { name: "Cleopatra VII", role: "ancient queen of Egypt" },
    emblem: "Eagle of Saladin",
    knownFor: "ancient pyramids, the Nile River, and hieroglyphics",
  },
  au: {
    landmark: "Sydney Opera House",
    population: "~26 million",
    ocean: "Indian Ocean & Pacific Ocean",
    helloWord: { word: "G'day", language: "Australian English" },
    famousPerson: { name: "Steve Irwin", role: "wildlife conservationist" },
    emblem: "Kangaroo and Emu",
    knownFor: "kangaroos, the Great Barrier Reef, and the Outback",
  },
  ca: {
    landmark: "Niagara Falls",
    population: "~40 million",
    ocean: "Atlantic, Pacific & Arctic Oceans",
    helloWord: { word: "Hello / Bonjour", language: "English & French" },
    emblem: "Maple Leaf",
    knownFor: "maple syrup, Niagara Falls, and vast forests",
  },
  it: {
    landmark: "Colosseum",
    population: "~59 million",
    ocean: "Mediterranean Sea",
    helloWord: { word: "Ciao", language: "Italian" },
    famousPerson: { name: "Leonardo da Vinci", role: "Renaissance artist and inventor" },
    emblem: "Star of Italy",
    knownFor: "pizza, the Colosseum, and Renaissance art",
  },
  de: {
    landmark: "Brandenburg Gate",
    population: "~84 million",
    ocean: "North Sea & Baltic Sea",
    helloWord: { word: "Hallo", language: "German" },
    famousPerson: { name: "Albert Einstein", role: "theoretical physicist" },
    emblem: "Federal Eagle",
    knownFor: "castles, engineering, and classical composers",
  },
  nz: {
    landmark: "Milford Sound",
    population: "~5.2 million",
    ocean: "Pacific Ocean & Tasman Sea",
    helloWord: { word: "Kia ora", language: "Māori" },
    emblem: "Silver Fern",
    antipode: {
      answer: "Spain and Portugal",
      options: ["Spain and Portugal", "Eastern Canada", "Central India", "Southern Africa"],
      explanation: "New Zealand is famously almost directly opposite Spain and Portugal on the globe!",
    },
    knownFor: "kiwi birds, dramatic fjords, and Māori culture",
  },
  np: {
    landmark: "Mount Everest",
    population: "~30 million",
    helloWord: { word: "Namaste", language: "Nepali" },
    knownFor: "Mount Everest, its double-triangle flag, and the Himalayas",
  },
  ar: {
    landmark: "Iguazu Falls",
    population: "~46 million",
    ocean: "Atlantic Ocean",
    helloWord: { word: "Hola", language: "Spanish" },
    famousPerson: { name: "Lionel Messi", role: "World Cup-winning footballer" },
    emblem: "Sun of May",
    antipode: {
      answer: "Eastern China",
      options: ["Eastern China", "Western Europe", "Central Africa", "Alaska"],
      explanation: "Argentina and China form one of the largest land-to-land antipode pairs on Earth!",
    },
    knownFor: "Patagonia, tango music, and football legends",
  },
  gb: {
    landmark: "Big Ben",
    population: "~68 million",
    ocean: "Atlantic Ocean & North Sea",
    helloWord: { word: "Hello", language: "English" },
    emblem: "Lion and Unicorn",
    knownFor: "Big Ben, the River Thames, and historic universities",
  },
};

type RawCountry = {
  cca2: string;
  cca3: string;
  ccn3?: string;
  name: { common: string };
  capital?: string[];
  latlng?: [number, number];
  region?: string;
  subregion?: string;
  borders?: string[];
  currencies?: Record<string, { name?: string; symbol?: string }>;
  languages?: Record<string, string>;
  landlocked?: boolean;
  area?: number;
  idd?: { root?: string; suffixes?: string[] };
  tld?: string[];
  unMember?: boolean;
};

const RAW = worldCountries as unknown as RawCountry[];

const NAME_BY_CCA3 = new Map<string, string>();
for (const c of RAW) {
  if (c.cca3 && c.name?.common) {
    NAME_BY_CCA3.set(c.cca3, c.name.common);
  }
}

export const COUNTRIES: CountryPlace[] = RAW.filter(
  (c) =>
    Boolean(c.cca2) &&
    Boolean(c.name?.common) &&
    Array.isArray(c.latlng) &&
    c.latlng.length === 2 &&
    c.cca2.toLowerCase() !== "aq" // skip Antarctica (no sovereign flag)
).map((c): CountryPlace => {
  const iso2 = c.cca2.toLowerCase();
  const override = CURATED_OVERRIDES[iso2] ?? {};

  const currencyEntries = c.currencies ? Object.entries(c.currencies) : [];
  const currencyLabel =
    currencyEntries.length > 0
      ? `${currencyEntries[0][1].name ?? currencyEntries[0][0]} (${currencyEntries[0][0]})`
      : "No single official currency";

  const langList = c.languages ? Object.values(c.languages).slice(0, 3) : [];
  const languagesLabel =
    langList.length > 0 ? langList.join(", ") : "Varies locally";

  const neighbours = (c.borders ?? [])
    .map((code) => NAME_BY_CCA3.get(code))
    .filter((n): n is string => Boolean(n));

  const callingCode =
    c.idd?.root && c.idd?.suffixes?.length
      ? `${c.idd.root}${c.idd.suffixes.length === 1 ? c.idd.suffixes[0] : ""}`
      : undefined;

  const continent = c.region || "World";
  const capital = c.capital && c.capital.length > 0 ? c.capital[0] : "No official capital";

  return {
    id: iso2,
    mode: "global",
    iso2,
    isoNumeric: (c.ccn3 || "").padStart(3, "0"),
    name: c.name.common,
    continent,
    subregion: c.subregion || continent,
    lat: c.latlng![0],
    lng: c.latlng![1],
    capital,
    neighbours:
      neighbours.length > 0 ? neighbours : ["No land borders (island/territory)"],
    currency: currencyLabel,
    languages: languagesLabel,
    borderCount: neighbours.length,
    landlocked: Boolean(c.landlocked),
    areaKm2: typeof c.area === "number" ? Math.round(c.area) : undefined,
    callingCode,
    tld: c.tld && c.tld.length > 0 ? c.tld[0] : undefined,
    unMember: Boolean(c.unMember),
    knownFor:
      override.knownFor ||
      `${c.subregion || continent} geography, ${languagesLabel} culture, and ${capital}`,
    ...override,
  };
});
