/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import { canonicalizeGau, parseCard, splitCards } from "./convert-members.mts";

test("extracts a name printed after membership number and name label", () => {
  const ocr = `
Mitglieds Nr. 3910414 Vor- und Zuname Liems June
Geboren 24.1.07. Ort Garstent
Wohnung
Beruf crystant Ledig, verheiratet, verw.
Ortsgr.
Gau
Eingetreten
1.3.37
`;

  const cards = splitCards(ocr);
  assert.equal(cards.length, 1);

  const member = parseCard(cards[0], "fixture-3910414", 0, "https://example.test/card.tif");
  assert.ok(member);
  assert.equal(member.membershipNumber, "3910414");
  assert.equal(member.lastName, "Liems");
  assert.equal(member.firstNames, "June");
  assert.equal(member.birthDateFrom, "1907-01-24T00:00:00.000Z");
  assert.equal(member.joinDateFrom, "1937-03-01T00:00:00.000Z");
});

test("extracts a name printed before a name label on the following line", () => {
  const ocr = `
Mitglieds Nr. 3910414 Jiems June
Vor- und Zuname
Geboren 24.1.07. Ort Garsteit
Wohnung
Beruf Ledig, verheiratet, verw.
Ortsgr.
Gau
Eingetreten
1.3.37
`;

  const cards = splitCards(ocr);
  const member = parseCard(cards[0], "fixture-3910414-tiff", 0, "https://example.test/card.tif");

  assert.ok(member);
  assert.equal(member.membershipNumber, "3910414");
  assert.equal(member.lastName, "Jiems");
  assert.equal(member.firstNames, "June");
});

test("canonicalizes recurring Gau OCR variants", () => {
  assert.equal(canonicalizeGau("Wefer=Ems"), "Weser-Ems");
  assert.equal(canonicalizeGau("Wejer Ems"), "Weser-Ems");
  assert.equal(canonicalizeGau("Osthann"), "Ost-Hannover");
  assert.equal(canonicalizeGau("Schlw.Holst"), "Schleswig-Holstein");
  assert.equal(canonicalizeGau("Westf. Nd"), "Westfalen-Nord");
});

test("rejects unrelated text captured after an empty Gau label", () => {
  assert.equal(canonicalizeGau("1.5.37"), null);
  assert.equal(canonicalizeGau("Wiederaufn. beantragt am"), null);
  assert.equal(canonicalizeGau("Siems Karl"), null);

  const card = `
Name: Siems Karl
Wohnung: Hamburg
Ortsgr.:
Gau:
Aufnahme beantragt am:
1.5.37
Gau:
Wiederaufn. beantragt am
`;
  const member = parseCard(card, "fixture-empty-gau", 0, "https://example.test/card.tif");
  assert.ok(member);
  assert.equal(member.gau, null);
});

test("does not append the following form field to an inline name", () => {
  const card = `
Name: Siems Hilly
Rr.: Beb. Cififm Datum: 5324585 25.11.04 Beruf: Bereblichte:
Drtsgr.: Fest Doinity
Uufn.: 1937
`;
  const member = parseCard(card, "fixture-inline-name", 0, "https://example.test/card.tif");
  assert.ok(member);
  assert.equal(member.lastName, "Siems");
  assert.equal(member.firstNames, "Hilly");
  assert.equal(member.membershipNumber, "5324585");
  assert.equal(member.birthDateFrom, "1904-11-25T00:00:00.000Z");
  assert.equal(member.occupation, null);
});

test("parses English cross-reference cards without storing their labels as names", () => {
  const card = `
Name: Siems
First name: Ottilie
Date of birth: 6.2.08 Place of birth: Plön /Holst.
See under: Badanra, Uttilie
`;
  const member = parseCard(card, "fixture-english-card", 0, "https://example.test/card.tif");
  assert.ok(member);
  assert.equal(member.lastName, "Siems");
  assert.equal(member.firstNames, "Ottilie");
  assert.equal(member.birthDateFrom, "1908-02-06T00:00:00.000Z");
  assert.equal(member.birthPlace, "Plön /Holst");
});

test("uses the text before a boilerplate occupation label", () => {
  const card = `
Name: Siems Klaus
Bohnung:
Lehrer
Beruf: Geborene:
Beb.-Datum: 25.4.02
Rr.: 5689753 Uufn. 1.5.37
`;
  const member = parseCard(card, "fixture-occupation", 0, "https://example.test/card.tif");
  assert.ok(member);
  assert.equal(member.firstNames, "Klaus");
  assert.equal(member.occupation, "Lehrer");
});

test("accepts comma OCR date separators and rejects postwar join years", () => {
  const commaDate = parseCard(
    "Name: Siems Karl\nGeb.-Datum: 14,4.03\nNr.: 12345 Aufn.: 1.5.37",
    "fixture-comma-date",
    0,
    "https://example.test/card.tif",
  );
  assert.ok(commaDate);
  assert.equal(commaDate.birthDateFrom, "1903-04-14T00:00:00.000Z");

  const postwar = parseCard(
    "Name: Siems Karl\nNr.: 12345 Aufn.: 1.5.74",
    "fixture-postwar",
    0,
    "https://example.test/card.tif",
  );
  assert.ok(postwar);
  assert.equal(postwar.joinDateFrom, null);
});

test("discards catalog metadata that follows an empty Name label", () => {
  const member = parseCard(
    "Name:\nMAR. 18, 1959\nGeburtsdatum:",
    "fixture-metadata",
    0,
    "https://example.test/card.tif",
  );
  assert.equal(member, null);
});

test("keeps names that OCR placed before an empty Name label", () => {
  const ocr = `
Siemsen
Christian
Wohnung:
K. Knooperweg 153
Name:
Kiel
Geb.-Dat.: 7.8.24
Nr.: 9674926
Siemsen
Dieter
Name:
R. Parkallee 19
Wohnung:
Reinbek
Geb.-Dat.: 28.7.27
Nr.: 9707828
`;
  const cards = splitCards(ocr);
  assert.equal(cards.length, 2);
  const first = parseCard(cards[0], "fixture-before-label", 0, "https://example.test/1.tif");
  const second = parseCard(cards[1], "fixture-before-label", 1, "https://example.test/2.tif");
  assert.ok(first);
  assert.ok(second);
  assert.equal(first.lastName, "Siemsen");
  assert.equal(first.firstNames, "Christian");
  assert.equal(second.lastName, "Siemsen");
  assert.equal(second.firstNames, "Dieter");
});

test("does not use footer labels from the previous card as a name", () => {
  const ocr = `
Name: Trensen albort
Geftorben:
Mohnung:
Bemerfungen:
Drtsgr.:
Gau:
Name:
Siemsen Alexander
Bohnung: Dresden
Geb.-Datum: 6.6.85
`;
  const cards = splitCards(ocr);
  assert.equal(cards.length, 2);
  const second = parseCard(cards[1], "fixture-footer-labels", 1, "https://example.test/2.tif");
  assert.ok(second);
  assert.equal(second.lastName, "Siemsen");
  assert.equal(second.firstNames, "Alexander");
});

test("parses a Hinweis cross-reference name before the Name label", () => {
  const cards = splitCards("HINWEIS\nPieness Berthold\nName:\nGeburtsdatum: 2.7.10 Rostock");
  assert.equal(cards.length, 1);
  const member = parseCard(cards[0], "fixture-hinweis", 0, "https://example.test/card.tif");
  assert.ok(member);
  assert.equal(member.lastName, "Pieness");
  assert.equal(member.firstNames, "Berthold");
});

test("stores Wohnung as member address text and rejects repeated-form pollution", () => {
  const valid = parseCard(
    "Name: Siems Karl\nWohnung: E. An der Bahn 14\nNr.: 12345 Aufn.: 1.5.37",
    "fixture-residence",
    0,
    "https://example.test/card.tif",
  );
  assert.ok(valid);
  assert.equal(valid.residence, "E. An der Bahn 14");

  const polluted = parseCard(
    "Name: Siems Klaus\nWohnung:\nWiederaufn. beantragt am:\nWohnung:\n25.70.37 M\nNr.: 12345",
    "fixture-residence-pollution",
    0,
    "https://example.test/card.tif",
  );
  assert.ok(polluted);
  assert.equal(polluted.residence, null);
});

test("does not split a modern card at its Mitgl.-Nr. field", () => {
  const ocr = `
Name: Sienund
Helaut
Wohnung: M. Bonnelsvitte
Geb.-Datum: 9.4.22
Mitgl.-Nr.: 7907509 Aufn.: 1. SEPT. 1940
Name: Siemund Herbert
Wohnung: Fontanestr.
Mitgl.-Nr.: 8185351 Aufn.: 1. Okt. 1940
`;
  const cards = splitCards(ocr);
  assert.equal(cards.length, 2);
  const first = parseCard(cards[0], "fixture-modern-number", 0, "https://example.test/1.tif");
  assert.ok(first);
  assert.equal(first.lastName, "Sienund");
  assert.equal(first.firstNames, "Helaut");
  assert.equal(first.membershipNumber, "7907509");
});

test("parses name and residence values placed before empty form labels", () => {
  const ocr = `
Slemsen
Karl-Heinz
Outerfelde Schloß
Name:
Wohnung:
Ortsgr: Krs. Teltow
Geb.-Dat.: 19.8.27
`;
  const cards = splitCards(ocr);
  assert.equal(cards.length, 1);
  const member = parseCard(cards[0], "fixture-three-values", 0, "https://example.test/card.tif");
  assert.ok(member);
  assert.equal(member.lastName, "Slemsen");
  assert.equal(member.firstNames, "Karl-Heinz");
  assert.equal(member.residence, "Outerfelde Schloß");
  assert.equal(member.ortsgruppe, "Krs. Teltow");
});

test("uses a comma-separated name found before a displaced Wohnung label", () => {
  const ocr = `
Armstorf Nr. 71
Siems, Karsten
Mohnung:
Name:
Whenseth
Gau: Osthann.
Bauer
Beruf: Beborene:
`;
  const member = parseCard(splitCards(ocr)[0], "fixture-comma-name", 0, "https://example.test/card.tif");
  assert.ok(member);
  assert.equal(member.lastName, "Siems");
  assert.equal(member.firstNames, "Karsten");
  assert.equal(member.occupation, "Bauer");
});

test("sanitizes shifted occupation, birthplace, and Ortsgruppe text", () => {
  const card = `
Mitglieds Nr. 3031192 Vor- und Zuname liemsen Currl
Geboren 24.5.87 Ort yount
Beruf Ffm, Ledig, verheiratet, verw.
Ortsgr.:
Gau:
Ortsgr. Hamburg
`;
  const member = parseCard(card, "fixture-shifted-fields", 0, "https://example.test/card.tif");
  assert.ok(member);
  assert.equal(member.birthPlace, "yount");
  assert.equal(member.occupation, "Ffm");
  assert.equal(member.ortsgruppe, null);
});

test("parses date and place from a German cross-reference line", () => {
  const member = parseCard(
    "HINWEIS\nPieness Berthold\nName:\nGeburtsdatum: 2.7.10 Rostock",
    "fixture-index-date",
    0,
    "https://example.test/card.tif",
  );
  assert.ok(member);
  assert.equal(member.birthDateFrom, "1910-07-02T00:00:00.000Z");
  assert.equal(member.birthPlace, "Rostock");
});

test("parses a Name label embedded after the membership number", () => {
  const member = parseCard(
    "Mitglieds Nr.: 39668 Name:\nSiems Willy\nBeruf\nZ 39\nOrtsgruppe E Hamburg Hudn.",
    "fixture-embedded-name",
    0,
    "https://example.test/card.tif",
  );
  assert.ok(member);
  assert.equal(member.lastName, "Siems");
  assert.equal(member.firstNames, "Willy");
  assert.equal(member.occupation, "Z 39");
  assert.equal(member.ortsgruppe, "E Hamburg Hudn");
});

test("does not parse an admission date as a membership number", () => {
  const member = parseCard(
    "Name: Siems, Karsten\nRr.:\n5765130\n1.5.37\nUufn.:\n",
    "fixture-number-before-date",
    0,
    "https://example.test/card.tif",
  );
  assert.ok(member);
  assert.equal(member.membershipNumber, "5765130");
});

test("recognizes a Roman-numeral-prefixed Name as a new card", () => {
  const ocr = `
Name: Ficuknecht from gil
Rr.: 5582521 Uufn. 1.5.37
II. Name: Sienkuecht Friedrich
Mitgl.-Nr.: 234907 Aufnahme: 1.4.30
`;
  const cards = splitCards(ocr);
  assert.equal(cards.length, 2);
  const first = parseCard(cards[0], "fixture-roman-card", 0, "https://example.test/1.tif");
  const second = parseCard(cards[1], "fixture-roman-card", 1, "https://example.test/2.tif");
  assert.ok(first);
  assert.ok(second);
  assert.equal(first.membershipNumber, "5582521");
  assert.equal(second.lastName, "Sienkuecht");
  assert.equal(second.firstNames, "Friedrich");
  assert.equal(second.membershipNumber, "234907");
});

test("recovers a name printed before a noisy Mitglieds label", () => {
  const cards = splitCards("Giems Multer\n5\nMitglieds Nr. 609250\nVor- und Zuname:\nGeboren 6.3.09");
  assert.equal(cards.length, 1);
  const member = parseCard(cards[0], "fixture-name-before-member", 0, "https://example.test/card.tif");
  assert.ok(member);
  assert.equal(member.lastName, "Giems");
  assert.equal(member.firstNames, "Multer");
});

test("repairs a surname split into individual OCR characters", () => {
  const member = parseCard(
    "Name: S 1 e s n Else\nRr.: 5445383 Uufn.: 1.5.37",
    "fixture-spaced-name",
    0,
    "https://example.test/card.tif",
  );
  assert.ok(member);
  assert.equal(member.lastName, "Siesn");
  assert.equal(member.firstNames, "Else");
});

test("prefers a date OCR placed before an empty birth-date label", () => {
  const member = parseCard(
    "Name: Siemsen Wilhelm\n15.2.97\nGeb.-Drt:\nEmden\nGeb.-Datum:\n1.3.40\nNr.: 7513553",
    "fixture-reordered-date",
    0,
    "https://example.test/card.tif",
  );
  assert.ok(member);
  assert.equal(member.birthDateFrom, "1897-02-15T00:00:00.000Z");
  assert.equal(member.birthPlace, "Emden");
});

test("rejects a birth year too late to represent an NSDAP member", () => {
  const member = parseCard(
    "Name: Siemnna reside\nGeb.-Datum: 23.12.32\nNr.: 4164632 Uufn.: 1.5.37",
    "fixture-impossible-birth-year",
    0,
    "https://example.test/card.tif",
  );
  assert.ok(member);
  assert.equal(member.birthDateFrom, null);
});
