import type { Rarity } from "@/game/types";
import type { PackDef } from "@/lib/packs";

const RARITIES: readonly Rarity[] = ["Common", "Rare", "Epic", "Legend"];

export class PackPoolUnavailableError extends Error {
  constructor(readonly packId: string, readonly rarity: Rarity) {
    super("Pack rarity pool unavailable");
    this.name = "PackPoolUnavailableError";
  }
}

/** Fail closed instead of charging for fewer cards or changing declared odds. */
export function assertPackRarityPools(
  pack: Pick<PackDef, "id" | "dropRates" | "guaranteedRarity">,
  pools: Record<Rarity, readonly unknown[]>,
): void {
  for (const rarity of RARITIES) {
    if ((pack.dropRates[rarity] > 0 || pack.guaranteedRarity === rarity) && !pools[rarity].length) {
      throw new PackPoolUnavailableError(pack.id, rarity);
    }
  }
}
