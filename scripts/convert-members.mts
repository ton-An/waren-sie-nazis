#!/usr/bin/env node

/// <reference types="node" />

import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { createInterface } from "node:readline";
import { DatabaseSync, type StatementSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

type PartialDate = {
  year: number;
  month: number | null;
  day: number | null;
};

export type Member = {
  id: string;
  firstNames: string | null;
  lastName: string | null;
  membershipNumber: string | null;
  birthDateFrom: string | null;
  birthDateTo: string | null;
  birthPlace: string | null;
  joinDateFrom: string | null;
  joinDateTo: string | null;
  residence: string | null;
  occupation: string | null;
  ortsgruppe: string | null;
  gau: string | null;
  cardImageUrl: string;
};

type DigitalObject = {
  objectId?: string;
  objectUrl?: string;
  objectType?: string;
  extractedText?: string;
};

type CliOptions = {
  inputs: string[];
  output: string;
  overwrite: boolean;
  limitFiles: number | null;
  limitRecords: number | null;
  limitImages: number | null;
};

const MONTHS: Record<string, number> = {
  januar: 1,
  january: 1,
  jan: 1,
  februar: 2,
  february: 2,
  feb: 2,
  maerz: 3,
  marz: 3,
  märz: 3,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  mai: 5,
  may: 5,
  juni: 6,
  june: 6,
  jun: 6,
  juli: 7,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  oktober: 10,
  october: 10,
  okt: 10,
  oct: 10,
  november: 11,
  nov: 11,
  dezember: 12,
  december: 12,
  dez: 12,
  dec: 12,
};

const GAU_ALIASES: Record<string, string[]> = {
  "Baden": ["baden", "baden elsass"],
  "Bayerische Ostmark": ["bayerische ostmark", "bayreuth"],
  "Berlin": ["berlin", "gross berlin"],
  "Danzig-Westpreußen": ["danzig", "danzig westpreussen"],
  "Düsseldorf": ["dusseldorf"],
  "Essen": ["essen"],
  "Franken": ["franken"],
  "Halle-Merseburg": ["halle merseburg"],
  "Hamburg": ["hamburg", "homburg", "samburg", "bambura"],
  "Hessen-Nassau": ["hessen nassau"],
  "Kärnten": ["karnten"],
  "Köln-Aachen": ["koln aachen"],
  "Kurhessen": ["kurhessen"],
  "Mark Brandenburg": ["kurmark", "mark brandenburg", "brandenburg"],
  "Magdeburg-Anhalt": ["magdeburg anhalt", "magbebg unh"],
  "Mainfranken": ["mainfranken", "unterfranken"],
  "Mecklenburg": ["mecklenburg", "mecklenburg lubeck", "mecklbg", "mecklbg p", "medienburg"],
  "Moselland": ["koblenz trier", "moselland"],
  "München-Oberbayern": ["munchen oberbayern"],
  "Niederdonau": ["niederdonau"],
  "Niederschlesien": ["niederschlesien", "nd schles"],
  "Oberdonau": ["oberdonau"],
  "Oberschlesien": ["oberschlesien"],
  "Ost-Hannover": [
    "ost hannover",
    "hannover ost",
    "osthann",
    "dst nannover",
    "oft gannover",
    "lannover oft",
    "caliatiover",
  ],
  "Ostpreußen": ["ostpreussen"],
  "Pommern": ["pommern"],
  "Sachsen": ["sachsen"],
  "Salzburg": ["salzburg"],
  "Schlesien": ["schlesien"],
  "Schleswig-Holstein": [
    "schleswig holstein",
    "schlw h",
    "schlw holst",
    "schl holst",
    "schl hcl",
    "schlesw h",
    "schle hol",
    "gehlesm sholft",
    "thells healst",
  ],
  "Schwaben": ["schwaben"],
  "Steiermark": ["steiermark"],
  "Sudetenland": ["sudetenland", "sudetengau"],
  "Südhannover-Braunschweig": ["sudhannover braunschweig", "sud hannover braunschweig"],
  "Thüringen": ["thuringen"],
  "Tirol-Vorarlberg": ["tirol vorarlberg"],
  "Wartheland": ["wartheland", "warthegau"],
  "Weser-Ems": [
    "weser ems",
    "wefer ems",
    "wes ims",
    "wes ems",
    "wejer ems",
  ],
  "Westfalen-Nord": ["westfalen nord", "westf nd"],
  "Westfalen-Süd": ["westfalen sud"],
  "Westmark": ["westmark", "saarpfalz"],
  "Wien": ["wien"],
  "Württemberg-Hohenzollern": ["wurttemberg hohenzollern"],
};

const LABEL_START = /^(?:hinweis|name|diame|first\s+name|date\s+of\s+birth|place\s+of\s+birth|see\s+under|mitglieds?|mitgl\.?|nr\.?|rr\.?|vor\W*und\s*zuname|zu\W*und\s*vorname|geb(?:oren|\.-?)|beb\.-?|g\.?\s*d\.?|geburtsdatum|geburtszeit|geburtsort|wohnung|bohnung|mohnung|wohnort|beruf|stand|ortsgr\.?|drtsgr\.?|[oö]rtsgruppe|d\.-?gr\.?|gau|eingetreten|eingetr\.?|aufn\.?|uufn\.?|unfn|aufnahme\s+beantragt|[bwv]i?e?derauf|genehm|genebm|monatsmeldg|monatomelog|wonatsmeldg|mt\.?|bl\.?|lt\.?|vom|bom|bemerkungen?|bemerfungen?|austritt|qustritt|ausgetreten|ausgeschlossen|wiedereingetr|gel[oö]scht|gel[oö]fd|ausschlu|aufgehoben|ulufgehoben|gestrichen|geftrichen|zur[uü]ckgenommen|bur[uü]dgenommen|abgang|ubgang|wehrmacht|behrmadit|zugang|3ugang|gestorben|geftorben|beftorben|seftorben)\b/i;

const CARD_START = /^(?:\s*(?:(?:[IVX]{1,4}\.)\s*)?(?:Name|Diame)\s*:?.*$|\s*Mitglieds?[\s-]*(?:Nr|Rr)\.?\s*:?[ \t\r\n]*\d)/gim;

const CREATE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    normalized_name TEXT NOT NULL UNIQUE,
    latitude REAL,
    longitude REAL
  );

  CREATE TABLE IF NOT EXISTS gaue (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    normalized_name TEXT NOT NULL UNIQUE,
    latitude REAL,
    longitude REAL
  );

  CREATE TABLE IF NOT EXISTS ortsgruppen (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    normalized_name TEXT NOT NULL UNIQUE,
    latitude REAL,
    longitude REAL
  );

  CREATE TABLE IF NOT EXISTS members (
    id TEXT PRIMARY KEY,
    first_names TEXT,
    last_name TEXT,
    membership_number TEXT,
    birth_date_from TEXT,
    birth_date_to TEXT,
    birth_place_id TEXT REFERENCES places(id),
    join_date_from TEXT,
    join_date_to TEXT,
    residence TEXT,
    occupation TEXT,
    ortsgruppe_id TEXT REFERENCES ortsgruppen(id),
    gau_id TEXT REFERENCES gaue(id),
    card_image_url TEXT NOT NULL
  );

  CREATE UNIQUE INDEX IF NOT EXISTS members_membership_number_unique
  ON members(membership_number)
  WHERE membership_number IS NOT NULL;

  CREATE VIEW IF NOT EXISTS members_expanded AS
  SELECT
    members.*,
    birth_places.name AS birth_place,
    birth_places.latitude AS birth_place_latitude,
    birth_places.longitude AS birth_place_longitude,
    ortsgruppen.name AS ortsgruppe,
    ortsgruppen.latitude AS ortsgruppe_latitude,
    ortsgruppen.longitude AS ortsgruppe_longitude,
    gaue.name AS gau,
    gaue.latitude AS gau_latitude,
    gaue.longitude AS gau_longitude
  FROM members
  LEFT JOIN places AS birth_places ON birth_places.id = members.birth_place_id
  LEFT JOIN ortsgruppen ON ortsgruppen.id = members.ortsgruppe_id
  LEFT JOIN gaue ON gaue.id = members.gau_id;
`;

const INSERT_PLACE = `
  INSERT INTO places (id, name, normalized_name, latitude, longitude)
  VALUES (?, ?, ?, NULL, NULL)
  ON CONFLICT(normalized_name) DO NOTHING;
`;

const INSERT_ORTSGRUPPE = `
  INSERT INTO ortsgruppen (id, name, normalized_name, latitude, longitude)
  VALUES (?, ?, ?, NULL, NULL)
  ON CONFLICT(normalized_name) DO NOTHING;
`;

const INSERT_GAU = `
  INSERT INTO gaue (id, name, normalized_name, latitude, longitude)
  VALUES (?, ?, ?, NULL, NULL)
  ON CONFLICT(normalized_name) DO NOTHING;
`;

const INSERT_MEMBER = `
  INSERT INTO members (
    id,
    first_names,
    last_name,
    membership_number,
    birth_date_from,
    birth_date_to,
    birth_place_id,
    join_date_from,
    join_date_to,
    residence,
    occupation,
    ortsgruppe_id,
    gau_id,
    card_image_url
  ) VALUES (
    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
  )
  ON CONFLICT(id) DO UPDATE SET
    first_names = excluded.first_names,
    last_name = excluded.last_name,
    membership_number = excluded.membership_number,
    birth_date_from = excluded.birth_date_from,
    birth_date_to = excluded.birth_date_to,
    birth_place_id = excluded.birth_place_id,
    join_date_from = excluded.join_date_from,
    join_date_to = excluded.join_date_to,
    residence = excluded.residence,
    occupation = excluded.occupation,
    ortsgruppe_id = excluded.ortsgruppe_id,
    gau_id = excluded.gau_id,
    card_image_url = excluded.card_image_url
  ON CONFLICT(membership_number) WHERE membership_number IS NOT NULL DO UPDATE SET
    first_names = COALESCE(members.first_names, excluded.first_names),
    last_name = COALESCE(members.last_name, excluded.last_name),
    birth_date_from = COALESCE(members.birth_date_from, excluded.birth_date_from),
    birth_date_to = COALESCE(members.birth_date_to, excluded.birth_date_to),
    birth_place_id = COALESCE(members.birth_place_id, excluded.birth_place_id),
    join_date_from = COALESCE(members.join_date_from, excluded.join_date_from),
    join_date_to = COALESCE(members.join_date_to, excluded.join_date_to),
    residence = COALESCE(members.residence, excluded.residence),
    occupation = COALESCE(members.occupation, excluded.occupation),
    ortsgruppe_id = COALESCE(members.ortsgruppe_id, excluded.ortsgruppe_id),
    gau_id = COALESCE(members.gau_id, excluded.gau_id);
`;

function usage(): never {
  console.log(`
Convert NARA NSDAP reel JSONL into a local SQLite member database.

Usage:
  npm run convert-members -- --input <file-or-directory> [options]

Options:
  --input <path>          JSONL file or directory. May be repeated.
  --output <path>         SQLite output (default: data/nsdap-members.sqlite)
  --overwrite             Delete the existing output database first.
  --limit-files <n>       Only process the first n input files.
  --limit-records <n>     Stop after n top-level reel records.
  --limit-images <n>      Stop after inspecting n digital objects.
  --help                  Show this help.

Example:
  npm run convert-members -- \\
    --input ../nsdap-member-rolls-20mb-parts/part-0002.jsonl \\
    --output data/members-test.sqlite \\
    --overwrite \\
    --limit-images 500
`);
  process.exit(0);
}

function parsePositiveInteger(value: string, option: string): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${option} must be a positive integer`);
  }
  return parsed;
}

function parseArgs(argv: string[]): CliOptions {
  const inputs: string[] = [];
  let output = "data/nsdap-members.sqlite";
  let overwrite = false;
  let limitFiles: number | null = null;
  let limitRecords: number | null = null;
  let limitImages: number | null = null;

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = argv[index + 1];

    switch (argument) {
      case "--input":
        if (!value) throw new Error("--input requires a path");
        inputs.push(resolve(value));
        index += 1;
        break;
      case "--output":
        if (!value) throw new Error("--output requires a path");
        output = value;
        index += 1;
        break;
      case "--overwrite":
        overwrite = true;
        break;
      case "--limit-files":
        if (!value) throw new Error("--limit-files requires a number");
        limitFiles = parsePositiveInteger(value, argument);
        index += 1;
        break;
      case "--limit-records":
        if (!value) throw new Error("--limit-records requires a number");
        limitRecords = parsePositiveInteger(value, argument);
        index += 1;
        break;
      case "--limit-images":
        if (!value) throw new Error("--limit-images requires a number");
        limitImages = parsePositiveInteger(value, argument);
        index += 1;
        break;
      case "--help":
      case "-h":
        usage();
        break;
      default:
        throw new Error(`Unknown argument: ${argument}`);
    }
  }

  if (inputs.length === 0) {
    inputs.push(resolve("../nsdap-member-rolls-20mb-parts"));
  }

  return {
    inputs,
    output: resolve(output),
    overwrite,
    limitFiles,
    limitRecords,
    limitImages,
  };
}

function collectInputFiles(paths: string[]): string[] {
  const files = new Set<string>();

  for (const path of paths) {
    if (!existsSync(path)) {
      throw new Error(`Input does not exist: ${path}`);
    }

    const stats = statSync(path);
    if (stats.isFile()) {
      if (extname(path) !== ".jsonl") {
        throw new Error(`Input file must end in .jsonl: ${path}`);
      }
      files.add(path);
      continue;
    }

    if (!stats.isDirectory()) {
      throw new Error(`Input must be a JSONL file or directory: ${path}`);
    }

    for (const entry of readdirSync(path, { withFileTypes: true })) {
      if (entry.isFile() && extname(entry.name) === ".jsonl") {
        files.add(resolve(path, entry.name));
      }
    }
  }

  return [...files].sort((left, right) => left.localeCompare(right));
}

function cleanText(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s:;,.-]+|[\s:;,.-]+$/g, "")
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

function cleanLines(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^[IVX]{1,4}\.\s+(?=(?:Name|Diame)\b)/i, ""))
    .filter(Boolean);
}

function isLabel(line: string): boolean {
  return LABEL_START.test(line.trim());
}

function valueAfterLabel(
  lines: string[],
  labels: RegExp[],
  options: { allowNextLine?: boolean } = {},
): string | null {
  for (let index = 0; index < lines.length; index += 1) {
    for (const label of labels) {
      const match = lines[index].match(label);
      if (!match) continue;

      const inlineValue = cleanText(match[1]);
      if (inlineValue && !isLabel(inlineValue)) return inlineValue;

      if (options.allowNextLine !== false) {
        const next = cleanText(lines[index + 1]);
        if (next && !isLabel(next)) return next;
      }
    }
  }

  return null;
}

function usableFieldValue(value: string | null): string | null {
  if (!value || isLabel(value)) return null;
  if (/^(?:geborene|geborcne|gebore?ne|beborene|berechtigte|bereblidite|ledig\b.*|verheiratet\b.*|verw\.?\b.*|oder\s+beruf|ort|drt|gau|\d+)$/i.test(value)) {
    return null;
  }
  return cleanText(
    value
      .replace(/\s+(?:Ledig|Gebore?ne|Beborene|Bereblidite|Berechti(?:gte|te))\b.*$/i, "")
      .replace(/\s+Gau\b.*$/i, ""),
  );
}

function truncateAtLabel(value: string): string {
  return value.replace(
    /\s+(?:First\s+name|Date\s+of\s+birth|Place\s+of\s+birth|Geburtsdatum|Geb\.?-?(?:Datum|Dat|Ort|Drt)|Beb\.?-?(?:Datum|Dat|Ort|Drt)|Wohnung|Bohnung|Mohnung|Wohnort|Beruf|Ortsgr\.?|Drtsgr\.?|Gau|Nr\.?|Rr\.?)\s*:?.*$/i,
    "",
  );
}

function plausibleNameValue(value: string | null): string | null {
  const cleaned = cleanText(
    value
      ? truncateAtLabel(value)
        .replace(/\s*,\s*/g, " ")
        .replace(/^(?:wrb|Rfu|Kfm|Ldw|Landw|Arb|Ehefr|Geb|Qeb)\.?\s+/i, "")
        .replace(/\s+(?:Rfu|Kfm|Ldw|Landw|Arb|Ehefr|Geb|Qeb)\.?$/i, "")
        .replace(/\s+geb[.,]?\s+.*$/i, "")
        .replace(/(?<=\p{L})\d+$/u, "")
      : null,
  );
  if (!cleaned || /\d|:/.test(cleaned) || isLabel(cleaned)) return null;
  if (/^(?:und|vor|zuname)$/i.test(cleaned)) return null;
  if (/\b(?:parkallee|strasse|straße|geburtsdatum|dokument|document|center|siehe|unter)\b/i.test(cleaned)) return null;
  if (plausibleResidence(cleaned)) return null;
  const parts = cleaned.split(/\s+/);
  if (parts.length > 6 || parts.some((part) => !/^[\p{L}][\p{L}.'=-]*$/u.test(part))) return null;
  return cleaned;
}

function fieldAfterLabel(lines: string[], labels: RegExp[]): string | null {
  return usableFieldValue(valueAfterLabel(lines, labels));
}

function firstFieldAfterLabel(lines: string[], labels: RegExp[]): string | null {
  for (let index = 0; index < lines.length; index += 1) {
    for (const label of labels) {
      const match = lines[index].match(label);
      if (!match) continue;
      const inline = usableFieldValue(cleanText(match[1]));
      if (inline) return inline;
      return usableFieldValue(cleanText(lines[index + 1]));
    }
  }
  return null;
}

function gauKey(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss")
    .toLocaleLowerCase("de-DE")
    .replace(/[^a-z]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function canonicalizeGau(value: string | null): string | null {
  const cleaned = cleanText(value);
  if (!cleaned || /\d/.test(cleaned)) return null;
  if (/\b(?:austritt|stritt|gestrichen|beftrichen|mitglied|datum|aufnahme|wiederaufn|beantragt|bereblichte|wohn|ort|strasse|str\.)\b/i.test(cleaned)) {
    return null;
  }

  const key = gauKey(cleaned);
  if (key.length < 4 || key.length > 32) return null;
  for (const [canonicalName, aliases] of Object.entries(GAU_ALIASES)) {
    if (aliases.includes(key)) return canonicalName;
  }
  return null;
}

export function splitCards(text: string): string[] {
  const starts = [...text.matchAll(CARD_START)].map((match) => {
    const start = match.index ?? 0;
    const prefix = text.slice(0, start);
    let lineStart = 0;
    const priorLines = prefix.split("\n")
      .map((line) => {
        const entry = { start: lineStart, value: line.trim() };
        lineStart += line.length + 1;
        return entry;
      })
      .filter((line) => line.value);
    const recent = priorLines.slice(-6);

    if (/^\s*Mitglied/i.test(match[0])) {
      const previous = recent.at(-1);
      const following = cleanLines(text.slice(start + match[0].length)).slice(0, 3).join(" ");
      if (previous && /^Vor\W*und\s*Zuname/i.test(previous.value)) return previous.start;
      if (previous && plausibleNameValue(previous.value) && /Vor\W*und\s*Zuname/i.test(following)) {
        return previous.start;
      }
      if (/Vor\W*und\s*Zuname/i.test(following)) {
        const priorName = recent.slice(-3).findLast((line) => plausibleNameValue(line.value));
        if (priorName) return priorName.start;
      }
      return start;
    }

    if (!/^\s*(?:Name|Diame)\s*:?\s*$/i.test(match[0])) return start;

    const priorMembership = recent.findLast((line) => /^(?:Mitglieds?|Mitgl\.)[\s-]*(?:Nr|Rr)\b/i.test(line.value));
    if (priorMembership && recent.indexOf(priorMembership) >= recent.length - 2) {
      return priorMembership.start;
    }
    const residenceLabelIndex = recent.findLastIndex((line) => /^(?:Wohnung|Bohnung|Mohnung)\s*:?/i.test(line.value));
    if (residenceLabelIndex > 0) {
      const possibleCommaName = recent[residenceLabelIndex - 1];
      if (/^[\p{L}.'=-]+\s*,\s*[\p{L}.'=-]+/u.test(possibleCommaName.value)) {
        return possibleCommaName.start;
      }
      const possibleFullName = plausibleNameValue(possibleCommaName.value);
      if (possibleFullName && possibleFullName.split(/\s+/).length >= 2) {
        return possibleCommaName.start;
      }
    }
    const beforeName = recent.slice(-3);
    const nextLine = cleanLines(text.slice(start + match[0].length))[0] ?? "";
    if (
      beforeName.length === 3 &&
      /^(?:Wohnung|Bohnung|Mohnung)\s*:?/i.test(nextLine) &&
      beforeName.every((line) => !isLabel(line.value))
    ) return beforeName[0].start;
    const immediate = recent.slice(-2);
    if (
      immediate.length === 2 &&
      /^Hinweis\b/i.test(immediate[0].value) &&
      plausibleNameValue(immediate[1].value)
    ) return immediate[0].start;
    if (immediate.length === 2 && immediate.every((line) => plausibleNameValue(line.value))) {
      return immediate[0].start;
    }

    const residenceIndex = residenceLabelIndex;
    const beforeResidence = recent.slice(Math.max(0, residenceIndex - 2), residenceIndex);
    if (beforeResidence.length === 2 && beforeResidence.every((line) => plausibleNameValue(line.value))) {
      return beforeResidence[0].start;
    }
    return start;
  });
  if (starts.length === 0) return [];

  const uniqueStarts = [...new Set(starts)].sort((left, right) => left - right);
  return uniqueStarts
    .map((start, index) => text.slice(start, uniqueStarts[index + 1] ?? text.length).trim())
    .filter(Boolean);
}

function normalizeYear(rawYear: number, kind: "birth" | "join"): number | null {
  if (rawYear >= 1000) {
    if (kind === "birth" && rawYear >= 1800 && rawYear <= 1931) return rawYear;
    if (kind === "join" && rawYear >= 1919 && rawYear <= 1945) return rawYear;
    return null;
  }

  if (rawYear < 0 || rawYear > 99) return null;
  if (kind === "join") {
    const year = 1900 + rawYear;
    return year >= 1919 && year <= 1945 ? year : null;
  }
  const year = rawYear <= 45 ? 1900 + rawYear : 1800 + rawYear;
  return year >= 1800 && year <= 1931 ? year : null;
}

function validDate(year: number, month: number, day: number): boolean {
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

function parseDate(value: string | null, kind: "birth" | "join"): PartialDate | null {
  if (!value) return null;
  const normalized = value
    .toLocaleLowerCase("de-DE")
    .replace(/\b0kt\b/g, "okt")
    .replace(/(\d{1,2})\.111\.(\d{2,4})\b/g, "$1.11.$2")
    .replace(/(\d)[,'](?=\d)/g, "$1.")
    .replace(/[,;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const numeric = normalized.match(/\b(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{2,4})\b/);
  if (numeric) {
    const day = Number(numeric[1]);
    const month = Number(numeric[2]);
    const year = normalizeYear(Number(numeric[3]), kind);
    if (year && validDate(year, month, day)) return { year, month, day };
  }

  const wordMonth = normalized.match(/\b(\d{1,2})\.?\s+([a-zä]+)\s+(\d{2,4})\b/);
  if (wordMonth) {
    const day = Number(wordMonth[1]);
    const month = MONTHS[wordMonth[2]];
    const year = normalizeYear(Number(wordMonth[3]), kind);
    if (year && month && validDate(year, month, day)) return { year, month, day };
  }

  const monthYear = normalized.match(/\b(\d{1,2})\s*[.\/-]\s*(\d{2,4})\b/);
  if (monthYear) {
    const month = Number(monthYear[1]);
    const year = normalizeYear(Number(monthYear[2]), kind);
    if (year && month >= 1 && month <= 12) return { year, month, day: null };
  }

  const yearOnly = normalized.match(/\b(18\d{2}|19[0-4]\d)\b/);
  if (yearOnly) {
    const year = normalizeYear(Number(yearOnly[1]), kind);
    if (year) return { year, month: null, day: null };
  }

  return null;
}

function isoDate(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toISOString();
}

function dateBounds(date: PartialDate | null): [string | null, string | null] {
  if (!date) return [null, null];
  if (date.month === null) {
    return [isoDate(date.year, 1, 1), isoDate(date.year, 12, 31)];
  }
  if (date.day === null) {
    const lastDay = new Date(Date.UTC(date.year, date.month, 0)).getUTCDate();
    return [isoDate(date.year, date.month, 1), isoDate(date.year, date.month, lastDay)];
  }
  const exact = isoDate(date.year, date.month, date.day);
  return [exact, exact];
}

function parseName(lines: string[]): { firstNames: string | null; lastName: string | null } {
  let rawName: string | null = null;

  // NARA's English cross-reference cards use separate surname and first-name labels.
  for (let index = 0; index < lines.length; index += 1) {
    const surnameMatch = lines[index].match(/^(?:Name|Diame)\s*:?\s*(.+)$/i);
    if (!surnameMatch) continue;
    const surname = plausibleNameValue(cleanText(surnameMatch[1]));
    const firstNameMatch = lines.slice(index + 1, index + 4)
      .map((line) => line.match(/^First\s+name\s*:?\s*(.*)$/i))
      .find((match) => match !== null);
    const firstNames = plausibleNameValue(cleanText(firstNameMatch?.[1]));
    if (surname && firstNames) return { lastName: surname, firstNames };
  }

  for (let index = 0; index < lines.length; index += 1) {
    const nameLine = lines[index].match(/^(?:Name|Diame)\s*:?\s*(.*)$/i);
    if (!nameLine) continue;
    const inlineParts = cleanText(nameLine[1])?.split(/\s+/) ?? [];
    const repairedInline = inlineParts.length >= 4 &&
      inlineParts.slice(0, -1).every((part) => /^[\p{L}0-9]$/u.test(part)) &&
      /^\p{L}{2,}$/u.test(inlineParts.at(-1) ?? "")
      ? `${inlineParts.slice(0, -1).join("").replace(/1/g, "i")} ${inlineParts.at(-1)}`
      : cleanText(nameLine[1]);
    const inline = plausibleNameValue(repairedInline);
    if (inline) {
      const next = plausibleNameValue(cleanText(lines[index + 1]));
      if (inline.split(/\s+/).length === 1 && next && isLabel(lines[index + 2] ?? "")) {
        rawName = `${inline} ${next}`;
      } else {
        rawName = inline;
      }
      break;
    }

    if (index >= 2 && /^Hinweis\b/i.test(lines[index - 2])) {
      const indexName = plausibleNameValue(lines[index - 1]);
      if (indexName) {
        rawName = indexName;
        break;
      }
    }

    if (/^(?:Wohnung|Bohnung|Mohnung)\s*:?/i.test(lines[index + 1] ?? "")) {
      const afterResidenceLabel = lines.slice(index + 2, index + 4)
        .map((line) => plausibleNameValue(line))
        .filter((value): value is string => value !== null);
      if (afterResidenceLabel.length > 0) {
        rawName = afterResidenceLabel.join(" ");
        break;
      }
    }

    const commaName = lines.slice(Math.max(0, index - 4), index)
      .find((line) => /^[\p{L}.'=-]+\s*,\s*[\p{L}.'=-]+/u.test(line));
    if (commaName) {
      rawName = commaName.replace(/\s*,\s*/, " ");
      break;
    }

    const priorWindow = lines.slice(Math.max(0, index - 5), index);
    const priorResidenceIndex = priorWindow.findLastIndex((line) => /^(?:Wohnung|Bohnung|Mohnung)\s*:?/i.test(line));
    if (priorResidenceIndex > 0) {
      const priorName = plausibleNameValue(priorWindow[priorResidenceIndex - 1]);
      if (priorName && priorName.split(/\s+/).length >= 2) {
        rawName = priorName;
        break;
      }
    }

    const preceding = lines.slice(Math.max(0, index - 3), index);
    if (
      /^(?:Wohnung|Bohnung|Mohnung)\s*:?/i.test(lines[index + 1] ?? "") &&
      preceding.length === 3
    ) {
      let nameParts = preceding.filter((line) => !plausibleResidence(line));
      if (nameParts.length === 3) nameParts = nameParts.slice(0, 2);
      if (nameParts.length === 2 && nameParts.every((line) => plausibleNameValue(line))) {
        const [firstPart, secondPart] = nameParts;
        rawName = firstPart.split(/\s+/).length > 1 && secondPart.split(/\s+/).length === 1
          ? `${secondPart} ${firstPart}`
          : `${firstPart} ${secondPart}`;
        break;
      }
    }

    const earlierFullName = lines.slice(Math.max(0, index - 5), index)
      .map((line) => plausibleNameValue(line))
      .find((value) => value !== null && value.split(/\s+/).length >= 2);
    if (earlierFullName) {
      rawName = earlierFullName;
      break;
    }

    const immediateBefore = lines.slice(Math.max(0, index - 2), index)
      .map((line) => plausibleNameValue(line));
    if (immediateBefore.length === 2 && immediateBefore.every((value) => value !== null)) {
      rawName = immediateBefore.join(" ");
      break;
    }

    const residenceIndex = lines.slice(Math.max(0, index - 6), index)
      .findLastIndex((line) => /^(?:Wohnung|Bohnung|Mohnung)\s*:?/i.test(line));
    if (residenceIndex >= 2) {
      const windowStart = Math.max(0, index - 6);
      const beforeResidence = lines.slice(windowStart + residenceIndex - 2, windowStart + residenceIndex)
        .map((line) => plausibleNameValue(line));
      if (beforeResidence.length === 2 && beforeResidence.every((value) => value !== null)) {
        rawName = beforeResidence.join(" ");
        break;
      }
    }

    const nameParts: string[] = [];
    for (let offset = 1; offset <= 2; offset += 1) {
      const next = plausibleNameValue(cleanText(lines[index + offset]));
      if (!next) break;
      nameParts.push(next);
    }
    rawName = cleanText(nameParts.join(" "));
    break;
  }

  if (!rawName) {
    for (let index = 0; index < lines.length; index += 1) {
      const label = lines[index].match(/(?:Vor\W*und\s*Zuname|Zu\W*und\s*Vorname|und\s+Zuname|Zuname)\s*:?\s*(.*)$/i);
      if (!label) continue;
      const inline = plausibleNameValue(cleanText(label[1]));
      const next = plausibleNameValue(cleanText(lines[index + 1]));
      if (inline) {
        rawName = next && isLabel(lines[index + 2] ?? "") ? `${inline} ${next}` : inline;
        break;
      }
      const previous = lines.slice(Math.max(0, index - 4), index)
        .reverse()
        .map((line) => plausibleNameValue(line))
        .find((value) => value !== null) ?? null;
      if (previous || next) {
        rawName = previous && next ? `${previous} ${next}` : previous ?? next;
        break;
      }
    }
  }

  if (!rawName) {
    for (let index = 0; index < lines.length - 1; index += 1) {
      const nameBeforeLabel = lines[index].match(
        /^(?:Mitglieds?|Mitgl\.)[\s-]*(?:Nr|Rr)\.?\s*:?\s*\d[\d .]*\s+(.+)$/i,
      );
      if (!nameBeforeLabel) continue;
      if (!/^(?:Vor\W*und\s*Zuname|Zu\W*und\s*Vorname)\s*:?$/i.test(lines[index + 1])) continue;
      rawName = usableFieldValue(cleanText(nameBeforeLabel[1]));
      if (rawName) break;
    }
  }

  if (!rawName) {
    rawName = valueAfterLabel(
      lines,
      [
        /^(?:Mitglieds?|Mitgl\.)[\s-]*(?:Nr|Rr)\.?\s*:?\s*[\d .]+\s+Name\s*:?\s*(.*)$/i,
        /^(?:Mitglieds?|Mitgl\.)[\s-]*(?:Nr|Rr)\.?\s*:?\s*[\d .]+\s+(?:Vor\W*und\s*Zuname|Zu\W*und\s*Vorname)\s*:?\s*(.*)$/i,
        /^\d[\d .]+\s+(?:Vor\W*und\s*Zuname|Zu\W*und\s*Vorname)\s*:?\s*(.*)$/i,
        /^(?:Vor\W*und\s*Zuname|Zu\W*und\s*Vorname)\s*:?\s*(.*)$/i,
      ],
    );
  }

  if (!rawName) return { firstNames: null, lastName: null };

  rawName = plausibleNameValue(rawName);
  if (!rawName) return { firstNames: null, lastName: null };

  const parts = rawName.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return { firstNames: null, lastName: parts[0] };

  // The rolls are alphabetized by surname and the observed cards put it first,
  // even where the printed label says "Vor- und Zuname".
  return {
    lastName: parts[0],
    firstNames: parts.slice(1).join(" "),
  };
}

function parseMembershipNumber(text: string): string | null {
  const patterns = [
    /(?:^|\n)\s*(?:Nr|Rr)\.?\s*:?\s*\n\s*([0-9]{4,8})\b/im,
    /(?:Mitglieds?|Mitgl\.)[\s-]*(?:Nr|Rr)\.?\s*:?\s*([0-9]{4,8})(?=[.,]\d{1,2}[.,]\d{1,2})/i,
    /(?:Mitglieds?|Mitgl\.)[\s-]*(?:Nr|Rr)\.?\s*:?\s*([0-9][0-9 .]{2,11})/i,
    /(?:Nr|Rr)\.?\s*:?.*?(?:Datum|Dat)\s*:?\s*([0-9]{4,10})\s+\d{1,2}[.,]/i,
    /(?:^|\n)\s*(?:Nr|Rr)\.?\s*:?\s*([0-9][0-9 .]{3,11})\s+(?:Aufn|Uufn|Eingetr)/im,
    /(?:^|\n)\s*([0-9][0-9 .]{3,11})\s+(?:Aufn|Uufn)\.?\s*:/im,
    /(?:^|\n)\s*(?:Nr|Rr)\.?\s*:?\s*([0-9][0-9 .]{3,11})\b/im,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    if (/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(match[1].trim())) continue;
    const digits = match[1].replace(/\D/g, "");
    if (digits.length >= 4 && digits.length <= 8) return digits;
  }
  return null;
}

function extractDateText(lines: string[], kind: "birth" | "join"): string | null {
  const labels = kind === "birth"
    ? [
        /^(?:Geburtsdatum|Geb\.?-?(?:Datum|Dat)|Beb\.?-?(?:Datum|Dat)|G\.?\s*D\.?)\s*:?\s*(.*)$/i,
        /^Geboren\s+(.+?)(?:\s+(?:Ort|Drt)\b|$)/i,
        /^Date\s+of\s+birth\s*:?\s*(.*)$/i,
      ]
    : [
        /^(?:Eingetreten|Eingetr\.?)\s*:?\s*(.*)$/i,
        /^(?:Aufn\.?|Uufn\.?|Unfn\}?)\s*:?\s*(.*)$/i,
      ];

  if (kind === "birth") {
    for (let index = 0; index < lines.length; index += 1) {
      if (!/^(?:Geburtsdatum|Geb\.?-?(?:Datum|Dat)|Beb\.?-?(?:Datum|Dat)|G\.?\s*D\.?)\s*:?$/i.test(lines[index])) {
        continue;
      }
      const preceding = lines.slice(Math.max(0, index - 4), index).reverse()
        .find((line) => /\b\d{1,2}[.,/-]\d{1,3}[.,/-]\d{2,4}\b/.test(line));
      if (preceding) return preceding;
    }
  }

  const labeled = valueAfterLabel(lines, labels);
  if (labeled) return labeled;

  if (kind === "birth") {
    for (const line of lines) {
      const reordered = line.match(/(?:Datum|Dat)\s*:?\s*\d{4,10}\s+(\d{1,2}[.,\/-]\d{1,2}[.,\/-]\d{2,4})\b/i);
      if (reordered) return cleanText(reordered[1]);
    }
  }

  if (kind === "join") {
    for (const line of lines) {
      const inline = line.match(/(?:Aufn\.?|Uufn\.?|Unfn\}?)\s*:?\s*(.+)$/i);
      if (inline) return cleanText(inline[1]);
    }
  }

  return null;
}

function extractBirthPlace(lines: string[]): string | null {
  for (const line of lines) {
    const reordered = line.match(/^\d{1,2}[.,/-]\d{1,3}[.,/-]\d{2,4}[.,/-]?\s+([\p{L}].*)$/u);
    if (reordered) {
      const value = plausibleGeographicName(cleanText(reordered[1]));
      if (value && !/\d/.test(value)) return value;
    }
    const indexCard = line.match(/^Geburtsdatum\s*:?\s*\d{1,2}[.,/-]\d{1,2}[.,/-]\d{2,4}\s+(.+)$/i);
    if (indexCard) {
      const value = plausibleGeographicName(cleanText(indexCard[1]));
      if (value && !/\d/.test(value)) return value;
    }
    const english = line.match(/Place\s+of\s+birth\s*:?\s*(.*)$/i);
    if (english) {
      const value = plausibleGeographicName(cleanText(english[1]));
      if (value) return value;
    }
    const explicit = line.match(/(?:Geb\.?-?(?:Ort|Drt)|Geboren\s+.+?\s+(?:Ort|Drt))\s*:?\s*(.*)$/i);
    if (explicit) {
      const value = plausibleGeographicName(cleanText(explicit[1]));
      if (value && !/\d/.test(value)) return value;
    }
  }

  for (let index = 0; index < lines.length; index += 1) {
    if (!/^(?:Geb\.?-?(?:Ort|Drt)|Beb\.?-?(?:Ort|Drt))\s*:?$/i.test(lines[index])) continue;
    const value = plausibleGeographicName(cleanText(lines[index + 1]));
    if (value && !/\d/.test(value)) return value;
  }
  return null;
}

function plausibleGeographicName(value: string | null): string | null {
  const cleaned = cleanText(
    value?.replace(
      /\s+(?:Wohnung|Bohnung|Mohnung|Beruf|Ledig|verheiratet|verw\.?|Ortsgruppe|Ortsgr\.?|Drtsgr\.?|Gau|Bau|Gou|Cau|Eingetreten|Aufn\.?).*$/i,
      "",
    ),
  );
  if (!cleaned || cleaned.length > 80 || isLabel(cleaned) || !/\p{L}/u.test(cleaned)) return null;
  if ((cleaned.match(/\p{L}/gu)?.length ?? 0) < 2) return null;
  if (/(?:\d{1,2}[.,/]){1,2}\d{2,4}\b/.test(cleaned)) return null;
  if (/^(?:gau|gou|cau|bau)/i.test(cleaned)) return null;
  if (/^(?:uppe|gruppe|gau|gou|cau|bau|document|monats?|dionats|bereblichte|dereblichte|verehelichte|verehlichte|geborene|ocborene|ledig|verh\.?|verw\.?|landw|ldw|arb|kfm|oder|ort|drt|wohnung|re\.?\/|z\s+vor|und\s+zuname|birth\s*:)\b/i.test(cleaned)) {
    return null;
  }
  if (/\b(?:3dr|m\.\s*m\.|monatsmeldg|aufnahme|\bort\b|vor-?\s*und\s*zuname)\b/i.test(cleaned)) return null;
  if (/^(?:wefer|weser)[=\s-]*ems$/i.test(cleaned) || /^nd\.?\s*schles/i.test(cleaned)) return null;
  return cleaned;
}

function plausibleOccupation(value: string | null): string | null {
  const cleaned = cleanText(
    value?.replace(/\s+(?:Ledig|verheiratet|verw\.?).*$/i, ""),
  );
  if (!cleaned || cleaned.length > 60 || isLabel(cleaned) || !/\p{L}/u.test(cleaned)) return null;
  if (plausibleResidence(cleaned)) return null;
  if (/(?:\d{1,2}[.,/]){1,2}\d{2,4}\b/.test(cleaned)) return null;
  if (/^(?:geborene|geborcne|beborene|ocborene|bereblichte|berechtigte|verehlichte|verehelichte|ledig|verheiratet|verw\.?|oder(?:\s+beruf)?|wohnung|bohnung|behnung|mohnung|ort|drt|gau|ortsgr\.?|drtsgr\.?)\b/i.test(cleaned)) {
    return null;
  }
  return cleaned;
}

function extractOccupation(lines: string[]): string | null {
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(/^(?:Beruf|Stand\b)\s*:?\s*(.*)$/i);
    if (!match) continue;
    const after = plausibleOccupation(cleanText(match[1]));
    if (after) return cleanText(truncateAtLabel(after));

    if (!cleanText(match[1])) {
      const next = plausibleOccupation(cleanText(lines[index + 1]));
      if (next) return next;
    }

    const previousIsOrtsgruppeValue = /^(?:Ortsgruppe|[OÖ]rtsgr\.?|Drtsgr\.?|D\.-?Gr\.?)\s*:?/i.test(lines[index - 2] ?? "");
    const before = previousIsOrtsgruppeValue ? null : plausibleOccupation(cleanText(lines[index - 1]));
    if (before) return before;
  }

  for (const line of lines) {
    const beforeLabel = line.match(/^(.{2,80}?)\s+Beruf\s*:/i);
    const value = plausibleOccupation(cleanText(beforeLabel?.[1]));
    if (value) return value;
  }
  return null;
}

function extractOrtsgruppe(lines: string[]): string | null {
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(/^(?:Ortsgruppe|[OÖ]rtsgr\.?|Drtsgr\.?|D\.-?Gr\.?)\s*:?\s*(.*)$/i);
    if (!match) continue;
    const inline = plausibleGeographicName(cleanText(match[1]));
    if (inline) return inline;
    const next = plausibleGeographicName(cleanText(lines[index + 1]));
    if (next) return next;
    return null;
  }
  return null;
}

function plausibleResidence(value: string | null): string | null {
  const cleaned = cleanText(value?.replace(/\s+(?:Wohnung|Bohnung|Mohnung)\s*:?.*$/i, ""));
  if (!cleaned || cleaned.length > 100 || isLabel(cleaned) || !/\p{L}/u.test(cleaned)) return null;
  if (/(?:\d{1,2}[.,/]){2}\d{2,4}\b/i.test(cleaned)) return null;
  if (/\b(?:3ur|zur|aufn|aufnahme|wieder|dieder|bieder|ufnahme|beantragt|genehm|gehoben|eingetr|monats|meldg|gestorben|geftorben|bemerk|ausschl|gestrich|ortsgr|ogr\.?|gau|beruf|ledig|verheiratet|verw\.?|lt\.?\s*r[el]|it\.?\s*r[el])\b/i.test(cleaned)) {
    return null;
  }

  // Wohnung is the street/address on these cards. City-level geography comes
  // from Ortsgruppe and Gau, so do not store arbitrary neighboring words here.
  const hasHouseNumber = /\d/.test(cleaned) && (cleaned.match(/\p{L}/gu)?.length ?? 0) >= 4;
  const hasStreetWord = /(?:str(?:aße|asse)?\.?|\b(?:straße|weg|allee|platz|pl\.?|gasse|chaussee|damm|ufer|markt|ring|lands(?:tr)?\.?|stieg)\b)/i.test(cleaned);
  return hasHouseNumber || hasStreetWord ? cleaned : null;
}

function extractResidence(lines: string[]): string | null {
  for (let index = 0; index < lines.length - 1; index += 1) {
    if (!/^(?:Name|Diame)\s*:?\s*$/i.test(lines[index])) continue;
    if (!/^(?:Wohnung|Bohnung|Mohnung)\s*:?/i.test(lines[index + 1])) continue;
    const candidates = lines.slice(Math.max(0, index - 3), index);
    for (const candidate of candidates) {
      const residence = plausibleResidence(candidate);
      if (residence) return residence;
    }
    if (candidates.length === 3) {
      const positioned = cleanText(candidates[2]);
      if (positioned && !isLabel(positioned) && positioned.length >= 3) return positioned;
    }
  }

  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(/^(?:Wohnung|Bohnung|Mohnung)\s*:?\s*(.*)$/i);
    if (!match) continue;
    const inline = plausibleResidence(cleanText(match[1]));
    if (inline) return inline;
    const nextLine = plausibleResidence(cleanText(lines[index + 1]));
    if (nextLine) return nextLine;
  }
  return null;
}

function makeMemberId(objectId: string, cardIndex: number): string {
  return createHash("sha256").update(`${objectId}:${cardIndex}`).digest("hex").slice(0, 36);
}

function normalizedReferenceName(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("de-DE")
    .replace(/\s+/g, " ")
    .trim();
}

function referenceId(namespace: "place" | "ortsgruppe" | "gau", normalizedName: string): string {
  return createHash("sha256")
    .update(`${namespace}:${normalizedName}`)
    .digest("hex")
    .slice(0, 36);
}

function insertReference(
  statement: StatementSync,
  namespace: "place" | "ortsgruppe" | "gau",
  value: string | null,
): string | null {
  const name = cleanText(value);
  if (!name) return null;
  const normalizedName = normalizedReferenceName(name);
  const id = referenceId(namespace, normalizedName);
  statement.run(id, name, normalizedName);
  return id;
}

export function parseCard(card: string, objectId: string, cardIndex: number, imageUrl: string): Member | null {
  const lines = cleanLines(card);
  const { firstNames, lastName } = parseName(lines);
  const membershipNumber = parseMembershipNumber(card);

  if (!lastName && !membershipNumber) return null;

  const birthDate = parseDate(extractDateText(lines, "birth"), "birth");
  const joinDate = parseDate(extractDateText(lines, "join"), "join");
  let [birthDateFrom, birthDateTo] = dateBounds(birthDate);
  const [joinDateFrom, joinDateTo] = dateBounds(joinDate);
  if (birthDateFrom && joinDateTo && birthDateFrom > joinDateTo) {
    birthDateFrom = null;
    birthDateTo = null;
  }

  return {
    id: makeMemberId(objectId, cardIndex),
    firstNames,
    lastName,
    membershipNumber,
    birthDateFrom,
    birthDateTo,
    birthPlace: extractBirthPlace(lines),
    joinDateFrom,
    joinDateTo,
    residence: extractResidence(lines),
    occupation: extractOccupation(lines),
    ortsgruppe: extractOrtsgruppe(lines),
    gau: canonicalizeGau(firstFieldAfterLabel(lines, [/^(?:Gau|Bau)\s*:?\s*(.*)$/i])),
    cardImageUrl: imageUrl,
  };
}

function memberValues(
  member: Member,
  insertPlace: StatementSync,
  insertOrtsgruppe: StatementSync,
  insertGau: StatementSync,
): Array<string | null> {
  return [
    member.id,
    member.firstNames,
    member.lastName,
    member.membershipNumber,
    member.birthDateFrom,
    member.birthDateTo,
    insertReference(insertPlace, "place", member.birthPlace),
    member.joinDateFrom,
    member.joinDateTo,
    member.residence,
    member.occupation,
    insertReference(insertOrtsgruppe, "ortsgruppe", member.ortsgruppe),
    insertReference(insertGau, "gau", member.gau),
    member.cardImageUrl,
  ];
}

function ensureCompatibleSchema(database: DatabaseSync): void {
  const existing = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'members'")
    .get();
  if (!existing) return;

  const columns = database.prepare("PRAGMA table_info(members)").all() as Array<{ name: string }>;
  if (
    columns.some((column) => column.name === "birth_place") ||
    columns.some((column) => column.name === "residence_place_id")
  ) {
    throw new Error(
      "The existing database uses an older schema. Run again with --overwrite to recreate it.",
    );
  }
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  let files = collectInputFiles(options.inputs);
  if (options.limitFiles !== null) files = files.slice(0, options.limitFiles);
  if (files.length === 0) throw new Error("No JSONL input files found");

  mkdirSync(dirname(options.output), { recursive: true });
  if (options.overwrite && existsSync(options.output)) unlinkSync(options.output);

  const database = new DatabaseSync(options.output);
  database.exec("PRAGMA foreign_keys = ON");

  let recordsRead = 0;
  let imagesInspected = 0;
  let cardSegments = 0;
  let membersWritten = 0;
  let stop = false;
  let placeCount = 0;
  let ortsgruppeCount = 0;
  let gauCount = 0;

  try {
    ensureCompatibleSchema(database);
    database.exec(CREATE_SCHEMA);
    const insertMember = database.prepare(INSERT_MEMBER);
    const insertPlace = database.prepare(INSERT_PLACE);
    const insertOrtsgruppe = database.prepare(INSERT_ORTSGRUPPE);
    const insertGau = database.prepare(INSERT_GAU);

    for (const [fileIndex, file] of files.entries()) {
      if (stop) break;
      console.log(`[${fileIndex + 1}/${files.length}] ${file}`);
      const reader = createInterface({
        input: createReadStream(file, { encoding: "utf8" }),
        crlfDelay: Infinity,
      });

      for await (const line of reader) {
        if (!line.trim()) continue;
        if (options.limitRecords !== null && recordsRead >= options.limitRecords) {
          stop = true;
          reader.close();
          break;
        }

        recordsRead += 1;
        let payload: { record?: { digitalObjects?: DigitalObject[] } };
        try {
          payload = JSON.parse(line) as { record?: { digitalObjects?: DigitalObject[] } };
        } catch (error) {
          console.error(`Skipping invalid JSON in ${file}: ${error instanceof Error ? error.message : error}`);
          continue;
        }

        database.exec("BEGIN");
        try {
          for (const object of payload.record?.digitalObjects ?? []) {
            if (options.limitImages !== null && imagesInspected >= options.limitImages) {
              stop = true;
              break;
            }
            imagesInspected += 1;

            if (!object.extractedText || !object.objectUrl || !object.objectId) continue;
            if (object.objectType && !/image/i.test(object.objectType)) continue;

            const cards = splitCards(object.extractedText);
            cardSegments += cards.length;
            for (const [cardIndex, card] of cards.entries()) {
              const member = parseCard(card, object.objectId, cardIndex, object.objectUrl);
              if (!member) continue;
              insertMember.run(...memberValues(member, insertPlace, insertOrtsgruppe, insertGau));
              membersWritten += 1;
            }
          }
          database.exec("COMMIT");
        } catch (error) {
          database.exec("ROLLBACK");
          throw error;
        }

        if (recordsRead % 10 === 0) {
          console.log(
            `  records=${recordsRead} images=${imagesInspected} card_segments=${cardSegments} members=${membersWritten}`,
          );
        }

        if (stop) {
          reader.close();
          break;
        }
      }
    }

    membersWritten = Number(database.prepare("SELECT COUNT(*) AS count FROM members").get()!.count);
    placeCount = Number(database.prepare("SELECT COUNT(*) AS count FROM places").get()!.count);
    ortsgruppeCount = Number(database.prepare("SELECT COUNT(*) AS count FROM ortsgruppen").get()!.count);
    gauCount = Number(database.prepare("SELECT COUNT(*) AS count FROM gaue").get()!.count);
  } finally {
    database.close();
  }

  console.log(`\nCreated ${options.output}`);
  console.log(`Reel records read: ${recordsRead}`);
  console.log(`Digital objects inspected: ${imagesInspected}`);
  console.log(`Card segments detected: ${cardSegments}`);
  console.log(`Member rows written: ${membersWritten}`);
  console.log(`Distinct places: ${placeCount}`);
  console.log(`Distinct Ortsgruppen: ${ortsgruppeCount}`);
  console.log(`Distinct Gaue: ${gauCount}`);
  console.log("Coordinates are NULL; this local conversion performs no geocoding.");
}

const isMainModule = process.argv[1]
  ? import.meta.url === pathToFileURL(resolve(process.argv[1])).href
  : false;

if (isMainModule) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
