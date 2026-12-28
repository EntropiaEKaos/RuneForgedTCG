import { FOUR_PLAYER_SEATS, type FourPlayerSeat } from "./four-player-general";

/** No variant field means the existing four-player free-for-all rules. */
export type FourPlayerVariantConfig =
  | { mode: "duel" }
  | { mode: "archenemy"; archenemySeat: FourPlayerSeat };

export function normalizeFourPlayerVariant(variant: FourPlayerVariantConfig | undefined): FourPlayerVariantConfig | undefined {
  if (variant === undefined) return undefined;
  if (variant.mode === "duel") return { mode: "duel" };
  if (variant.mode === "archenemy" && FOUR_PLAYER_SEATS.includes(variant.archenemySeat)) {
    return { mode: "archenemy", archenemySeat: variant.archenemySeat };
  }
  throw new Error("Invalid four-player team variant.");
}

export function fourPlayerAreAllies(variant: FourPlayerVariantConfig | undefined, a: FourPlayerSeat, b: FourPlayerSeat): boolean {
  if (a === b) return true;
  if (!variant) return false;
  if (variant.mode === "duel") return (a === "p1" || a === "p3") === (b === "p1" || b === "p3");
  return a !== variant.archenemySeat && b !== variant.archenemySeat;
}

/** Entire winning team, including teammates eliminated earlier. */
export function fourPlayerWinningTeam(
  variant: FourPlayerVariantConfig | undefined,
  living: readonly FourPlayerSeat[],
): FourPlayerSeat[] | undefined {
  if (living.length === 0 || !living.every((seat) => fourPlayerAreAllies(variant, living[0]!, seat))) return undefined;
  return FOUR_PLAYER_SEATS.filter((seat) => fourPlayerAreAllies(variant, living[0]!, seat));
}

export function fourPlayerVariantStartingLife(variant: FourPlayerVariantConfig | undefined, seat: FourPlayerSeat): number {
  return variant?.mode === "archenemy" && variant.archenemySeat === seat ? 45 : 30;
}

export function fourPlayerVariantManaBonus(variant: FourPlayerVariantConfig | undefined, seat: FourPlayerSeat): number {
  return variant?.mode === "archenemy" && variant.archenemySeat === seat ? 1 : 0;
}
