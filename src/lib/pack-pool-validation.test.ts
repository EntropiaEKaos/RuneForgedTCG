import assert from "node:assert/strict";
import { PACK_DEFS } from "./packs";
import { assertPackRarityPools, PackPoolUnavailableError } from "./pack-pool-validation";

const pools = { Common: ["c"], Rare: ["r"], Epic: ["e"], Legend: ["l"] };
for (const pack of PACK_DEFS) {
  assert.doesNotThrow(() => assertPackRarityPools(pack, pools));
  assert.throws(() => assertPackRarityPools(pack, { ...pools, Legend: [] }),
    (error: unknown) => error instanceof PackPoolUnavailableError && error.packId === pack.id && error.rarity === "Legend");
  assert.throws(() => assertPackRarityPools(pack, { Common: [], Rare: [], Epic: [], Legend: [] }), PackPoolUnavailableError);
}
assert.doesNotThrow(() => assertPackRarityPools({ id: "common-only", dropRates: { Common: 1, Rare: 0, Epic: 0, Legend: 0 } }, { Common: ["c"], Rare: [], Epic: [], Legend: [] }));
assert.throws(() => assertPackRarityPools({ id: "guaranteed", dropRates: { Common: 1, Rare: 0, Epic: 0, Legend: 0 }, guaranteedRarity: "Rare" }, { Common: ["c"], Rare: [], Epic: [], Legend: [] }), PackPoolUnavailableError);
console.log("Pack pool validation: PASS");
