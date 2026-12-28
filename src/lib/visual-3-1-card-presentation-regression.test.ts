import { convergenceFrameFamily, CONVERGENCE_FRAME_FAMILIES } from "../components/card-frame-family";
import { cardFaceIdentity } from "../components/card-face-presentation";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const layout = readFileSync("src/app/layout.tsx", "utf8");
const cardView = readFileSync("src/components/CardView.tsx", "utf8");
const css = readFileSync("src/app/styles/visual-3-1-card-presentation.css", "utf8");
const semantic = readFileSync("src/game/semantic-card-types.ts", "utf8");

assert.ok(
  layout.includes('import "./styles/visual-3-1-card-presentation.css";'),
  "Visual 3.1 card presentation layer must be loaded after the certified visual stack",
);

// Art resilience: a primary/editorial URL must never remove the shipped regional art underneath it.
for (const contract of [
  "const primaryArtUrl = artAssignment?.url || def.art || configuredFallbackArt || null",
  "cssBackgroundUrl(primaryArtUrl)",
  "cssBackgroundUrl(style.art)",
  "data-card-art-source={artSource}",
]) {
  assert.ok(cardView.includes(contract), `CardView art resilience contract missing: ${contract}`);
}
assert.ok(
  cardView.includes('primaryArtUrl && primaryArtUrl !== style.art'),
  "primary art must be layered over regional fallback rather than replacing it",
);
assert.ok(
  cardView.includes('artSource !== "editorial" && artSource !== "definition"'),
  "cards without dedicated art must retain the visible fallback identity treatment",
);

// Semantic identity stays sourced from the authoritative semantic-card contract.
for (const contract of [
  "certifiedSemanticCardType(def)",
  "semanticCardTypeLabel(def)",
  "data-card-semantic-type={semanticType?.key || \"base\"}",
]) {
  assert.ok(cardView.includes(contract), `semantic presentation contract missing: ${contract}`);
}
for (const key of ["structure", "ritual", "trap"]) {
  assert.ok(semantic.includes(`key: "${key}"`), `authoritative semantic type ${key} must remain certified`);
  assert.ok(css.includes(`[data-card-semantic-type="${key}"]`), `Visual 3.1 must distinguish ${key}`);
}

// Meta surfaces and battlefield share the same CardView presentation without geometry changes.
for (const selector of [
  ".codex-card-grid .card-shell",
  ".collection-grid .card-shell",
  ".deck-card-grid .card-shell",
  ".studio-card-preview .card-shell",
  '.tcg-arena .card-shell[data-card-semantic-type="structure"]',
  '.tcg-arena .card-shell[data-card-semantic-type="ritual"]',
  '.tcg-arena .card-shell[data-card-semantic-type="trap"]',
]) {
  assert.ok(css.includes(selector), `Card Presentation 3.1 selector missing: ${selector}`);
}

assert.ok(css.includes('@media (max-width: 900px)'), "Visual 3.1 mobile fallback missing");
assert.ok(css.includes('prefers-reduced-motion: reduce'), "Visual 3.1 reduced-motion fallback missing");

// Presentation-only boundary: no authority, storage or network behavior belongs in this layer.
for (const forbidden of [
  "fetch(",
  "dispatch(",
  "castSpell(",
  "playUnit(",
  "localStorage",
  "sessionStorage",
  "width: 98px",
  "height: 140px",
]) {
  assert.equal(css.includes(forbidden), false, `Visual 3.1 presentation layer must not contain ${forbidden}`);
}

console.log("RUNE FORGE VISUAL 3.1 CARD ART / PRESENTATION: source contract PASS");

// Atelier is a paint-only presentation map: structural and editorial types
// stay intact, including custom Studio names without certified type semantics.
const atelier = readFileSync("src/app/styles/visual-6-0-card-atelier.css", "utf8");
const faces = [
  cardFaceIdentity({ type: "Unit" }), cardFaceIdentity({ type: "Spell" }),
  cardFaceIdentity({ type: "Enchantment" }), cardFaceIdentity({ type: "Artifact" }),
  cardFaceIdentity({ type: "Equipment" }), cardFaceIdentity({ type: "Sentinela" }),
  cardFaceIdentity({ type: "Artifact", archetypeKey: "structure" }),
  cardFaceIdentity({ type: "Spell", archetypeKey: "ritual" }),
  cardFaceIdentity({ type: "Spell", archetypeKey: "trap" }),
  cardFaceIdentity({ type: "Unit", isChampion: true }),
  cardFaceIdentity({ type: "Unit", archetypeName: "Divindade", archetypeKey: "divindade" }),
];
assert.equal(new Set(faces.map((face) => face.key)).size, 11);
for (const face of faces) {
  assert.ok(atelier.includes(`[data-card-atelier="${face.key}"]`), `Atelier frame missing: ${face.key}`);
  assert.ok(face.symbol && face.name);
}
const custom = { type: "Unit", archetypeName: "Divindade", archetypeKey: "divindade" } as const;
assert.equal(cardFaceIdentity(custom).key, "deity");
assert.equal(cardFaceIdentity(custom).name, "Divindade");
assert.deepEqual(custom, { type: "Unit", archetypeName: "Divindade", archetypeKey: "divindade" });
console.log("CARD ATELIER 6.0: eleven visual identities, Studio labels and unchanged structural type PASS");

// Convergence Frames 7.0 retains the eleven semantic faces, but maps their
// decorative language into eight matching frame families. Generals are a UI role.

const frameCss = readFileSync("src/app/styles/visual-7-0-convergence-frames.css", "utf8");
assert.deepEqual(faces.map(face => convergenceFrameFamily(face.key)), ["forge","arcane","enchantment","artifact","equipment","sentinela","artifact","arcane","arcane","general","divinity"]);
assert.equal(convergenceFrameFamily("unit","general"),"general");
assert.equal(convergenceFrameFamily("deity","general"),"divinity");
assert.equal(CONVERGENCE_FRAME_FAMILIES.length,8);
for (const family of CONVERGENCE_FRAME_FAMILIES) {
  const svg=readFileSync(`public/art/frames/${family}.svg`,"utf8");
  assert.match(svg,/viewBox="0 0 240 344"/);
  assert.ok(frameCss.includes(`/art/frames/${family}.svg`));
  const texture=readFileSync(`public/art/frames/${family}.webp`);
  assert.equal(texture.subarray(0,4).toString(),"RIFF");
  assert.equal(texture.subarray(8,12).toString(),"WEBP");
  assert.ok(texture.byteLength<100_000,"frame texture must stay lightweight");
  assert.ok(frameCss.includes(`/art/frames/${family}.webp`));
  assert.doesNotMatch(svg,/<(?:script|foreignObject|image)\b/i);
}
assert.match(frameCss, /\[data-tooltip-selection-preview="true"\]\s*\{pointer-events:none/);
assert.ok(frameCss.includes("prefers-reduced-motion"));
console.log("CONVERGENCE FRAMES 7.0: eight transparent frame textures with vector fallbacks and non-blocking selection PASS");
