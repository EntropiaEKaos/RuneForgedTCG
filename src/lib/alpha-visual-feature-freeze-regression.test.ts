import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

/**
 * Alpha Visual Feature Freeze.
 *
 * These values are Git blob SHAs. Any deliberate structural visual change must
 * update the relevant blob intentionally, explain the break-glass reason, and
 * rerun the full CI/browser evidence before promotion. Editorial card art is
 * intentionally outside this contract.
 *
 * Historical break-glass milestones include the Recovery Key notice, collectible
 * cosmetics, Visual 4.x responsive/UX layers, Visual 5.0-5.8 premium layers, and
 * Brand Identity 1.0 regional heraldry. Their certified structural blobs remain
 * protected below.
 *
 * Brand Identity 1.1 break-glass 2026-09-14: layout.tsx is intentionally
 * recertified only to load brand-identity-1-1-product.css after Brand Identity
 * 1.0. The new layer supplies the candidate FORGED: THE CONVERGENCE product
 * mark/wordmark, home/header/footer identity and candidate card-back override.
 *
 * FORGED Client 1.0 break-glass 2026-09-15: layout.tsx is intentionally
 * recertified to mount client-shell-1-0.css after the certified product identity
 * layer. This changes only meta/application chrome: persistent client topbar,
 * desktop rail and responsive bottom dock. BattleView.tsx, CardView.tsx,
 * ArenaIdentity.tsx, engine/rules/APIs/persistence and Ranked authority remain
 * frozen. Full CI, notebook/mobile browser certificates and the complete Alpha
 * Visual Journey are mandatory before this client-shell candidate is promoted.
 *
 * Battlefield 2.0 + Smart Stacks release candidate break-glass 2026-10-19:
 * BattleView.tsx integrates hybrid bench stacks and stack status presentation.
 * This updates only the reviewed frozen blob reference; production promotion still
 * requires full CI, desktop/mobile browser certification and regression evidence.
 *
 * Battlefield HUD Safety + Turn Timer break-glass 2026-10-06: BattleView.tsx is
 * intentionally recertified to expose the 60-second turn countdown in the
 * battlefield header. Tooltip collision avoidance, hand/graveyard stacking and
 * timer state live outside the frozen structural presentation contract. Full CI,
 * notebook/mobile browser certificates and Alpha Visual Journey remain mandatory
 * before promotion.
 *
 * Frames & Rarity Runtime break-glass 2026-09-18: CardView.tsx is intentionally
 * recertified to consume the already-certified cardRarityPresentationContract.
 * This exposes rarity id/rank/FX semantics and shared ornament classes on the
 * live card while leaving CardDef rarity, gameplay stats/rules, ownership, pack
 * probability and economy authority unchanged. Full CI/browser evidence is
 * mandatory before promotion.
 *
 * Smart Stacks 1v1 break-glass 2026-10-06: BattleView.tsx deliberately integrates
 * presentation-only hybrid grouping on creature and compatible permanent benches. Individual
 * instance IDs, card handlers, targeting and authoritative game rules remain
 * unchanged. Re-run complete CI, browser E2E and visual evidence before merge.
 *
 * Battlefield Premium 1.6 break-glass 2026-09-17: layout.tsx is intentionally
 * recertified only to mount forged-battlefield-premium-1-6.css immediately after
 * the certified Visual 4.4 battlefield UX layer. This is a presentation-only CSS
 * layer; BattleView.tsx, CardView.tsx, ArenaIdentity.tsx, engine/rules/APIs/state
 * authority and the frozen Visual 3.x structural layers remain unchanged. Full
 * CI/browser artifacts and representative battlefield visual inspection are
 * mandatory before this candidate can be promoted.
 */
// Transient overlay break-glass 2026-10-25: visual feedback no longer shifts board layout.
// Combat event narration break-glass 2026-10-25: BattleView reads only engine-confirmed
// log entries to display combat outcomes; no changes to gameplay, stack or authority.
// Full CI and browser visual evidence are required before merge.
// Reaction target picker break-glass 2026-10-23: BattleView forwards the
// selected legal target from the in-window reaction picker into finishReaction.
// This is a deliberate usability correction for targeted counterplay; rules and
// authoritative stack resolution remain unchanged. Re-run complete CI and
// desktop/mobile visual browser evidence before promotion.
// Reaction-window click-to-use integration: BattleView forwards the existing hand-click handler.
// Re-certified blob intentionally updated; full CI and browser evidence remain required before merge.
// Battlefield 3.0 experimental break-glass 2026-10-26: BattleView mounts a
// pointer-transparent decorative Phaser basalt war table. React retains all
// card input, game state and targeting authority. Re-certify with full CI,
// notebook screenshots and mobile regression before any merge.
// Card Design 2.0 break-glass 2026-10-25: CardView adds an opt-in full-art
// presentation that removes secondary text from the face, retaining stats and
// state indicators. CardTip retains its always-visible ⚡ activated-ability trigger.
// No gameplay changes. Full CI and real browser screenshot evidence required.
// Card Atelier 6.0 break-glass 2026-12-28: CardView only; hero/type/rarity frames,
// fallback heraldry and visible metadata. Rules, hitboxes and card region authority untouched.
// Promotion remains gated on CI and real browser evidence.
// Convergence Grandhall and Card Atelier break-glass 2026-12-28: reviewed
// layout, BattleView and CardView blobs updated for presentation skin,
// authored board geometry and accessible semantic card frames only.
// Existing engine, API, state and rule semantics remain unchanged.
// Convergence Frames 7.0 break-glass 2026-12-28: CardView mounts original
// vector ornaments and presentation-only family labels. Existing dimensions,
// cosmetics, card identity, targeting handlers and rules are preserved. Full CI,
// desktop and mobile browser evidence remain mandatory before promotion.
// Landscape boundary break-glass 2026-12-28: move the existing portrait gate
// from BattleView to the shared game route boundary; mount state and rules unchanged.
// Both gameplay modes receive safe orientation fallback and browser E2E gates.
const FROZEN_VISUAL_BLOBS: Record<string, string> = {
  "src/app/layout.tsx": "c7517c26443c694969ce8163209e4a4497c04421",
  "src/app/play/BattleView.tsx": "65295268c24a5df817d83ee7e3984518f6abc406",
  "src/components/CardView.tsx": "ef0eedabc78d81f89ddf1e9454ef75fb46458ea8",
  "src/components/game/ArenaIdentity.tsx": "6cf2a95b90f6fa49ed3ebd6b90938e07f1368cbb",
  "src/app/styles/visual-3-0-battlefield-cinematic.css": "3bf86d3b3729265db77b7ec8c92f58ae8a6bb04b",
  "src/app/styles/visual-3-1-card-presentation.css": "d5e6cafb58ce0aa759d249d2332b7753294042bd",
  "src/app/styles/visual-3-2-meta-world.css": "7c521b595c2614ad6914c8648815fe9c1c34a102",
};

function gitBlobSha(path: string): string {
  const bytes = readFileSync(path);
  const header = Buffer.from(`blob ${bytes.byteLength}\0`, "utf8");
  return createHash("sha1").update(header).update(bytes).digest("hex");
}

for (const [path, certifiedSha] of Object.entries(FROZEN_VISUAL_BLOBS)) {
  assert.equal(
    gitBlobSha(path),
    certifiedSha,
    `${path} changed after Alpha Visual Feature Freeze. Treat this as a freeze break: document why, rerun full CI/browser artifacts and update the certified blob intentionally.`,
  );
}

const layout = readFileSync("src/app/layout.tsx", "utf8");
const orderedLayers = [
  'import "./styles/visual-3-0-battlefield-cinematic.css";',
  'import "./styles/visual-3-1-card-presentation.css";',
  'import "./styles/visual-3-2-meta-world.css";',
];
let previous = -1;
for (const layer of orderedLayers) {
  const index = layout.indexOf(layer);
  assert.ok(index > previous, `certified visual layer order changed or disappeared: ${layer}`);
  previous = index;
}

const responsiveLayer = 'import "./styles/visual-4-0-responsive-battlefield.css";';
const battlefieldUxLayer = 'import "./styles/visual-4-4-battlefield-ux.css";';
const battlefieldPremiumLayer = 'import "./styles/forged-battlefield-premium-1-6.css";';
const cinematicIdentityLayer = 'import "./styles/visual-5-0-cinematic-identity.css";';
const metagamePremiumLayer = 'import "./styles/visual-5-1-metagame-premium.css";';
const playerJourneyLayer = 'import "./styles/visual-5-2-player-journey.css";';
const pvpLobbyLayer = 'import "./styles/visual-5-3-pvp-lobby.css";';
const rankedCompetitiveLayer = 'import "./styles/visual-5-4-ranked-competitive.css";';
const draftPremiumLayer = 'import "./styles/visual-5-5-draft-premium.css";';
const cosmeticPrestigeLayer = 'import "./styles/visual-5-6-cosmetic-prestige.css";';
const packOpeningLayer = 'import "./styles/visual-5-7-pack-opening.css";';
const deckBuilderLayer = 'import "./styles/visual-5-8-deck-builder.css";';
const brandIdentityLayer = 'import "./styles/brand-identity-1-0.css";';
const productIdentityLayer = 'import "./styles/brand-identity-1-1-product.css";';
const clientShellLayer = 'import "./styles/client-shell-1-0.css";';

const requiredLayers = [
  responsiveLayer,
  battlefieldUxLayer,
  battlefieldPremiumLayer,
  cinematicIdentityLayer,
  metagamePremiumLayer,
  playerJourneyLayer,
  pvpLobbyLayer,
  rankedCompetitiveLayer,
  draftPremiumLayer,
  cosmeticPrestigeLayer,
  packOpeningLayer,
  deckBuilderLayer,
  brandIdentityLayer,
  productIdentityLayer,
  clientShellLayer,
];
for (const layer of requiredLayers) {
  assert.ok(layout.includes(layer), `certified visual layer must stay mounted: ${layer}`);
}

const orderedPresentationLayers = [
  responsiveLayer,
  battlefieldUxLayer,
  battlefieldPremiumLayer,
  cinematicIdentityLayer,
  metagamePremiumLayer,
  playerJourneyLayer,
  pvpLobbyLayer,
  rankedCompetitiveLayer,
  draftPremiumLayer,
  cosmeticPrestigeLayer,
  packOpeningLayer,
  deckBuilderLayer,
  brandIdentityLayer,
  productIdentityLayer,
  clientShellLayer,
];
previous = -1;
for (const layer of orderedPresentationLayers) {
  const index = layout.indexOf(layer);
  assert.ok(index > previous, `presentation layer order changed: ${layer}`);
  previous = index;
}

assert.equal(
  /visual-3-[3-9][^\n]*\.css/.test(layout),
  false,
  "Alpha Visual Feature Freeze forbids another structural Visual 3.x pass before release; ship editorial art or use the documented break-glass process instead",
);

console.log("FORGED ALPHA VISUAL FEATURE FREEZE: 7 certified structural blobs PASS — Frames & Rarity Runtime break-glass recorded");
