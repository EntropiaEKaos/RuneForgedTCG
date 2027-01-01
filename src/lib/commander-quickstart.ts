import { COMMANDER_ALPHA_RULES as rules } from "./commander-rules";

export type OwnedCommanderCard = {
  defId: string; name: string; region: string; owned: number;
  cost?: number; type?: string; isChampion?: boolean; isLegend?: boolean; collectible?: boolean;
};
export type CommanderQuickstart =
  | { ok: true; deck: string[]; general: string }
  | { ok: false; available: number; missing: number; reason: "general" | "copies" | "region" };

export function buildOwnedCommanderDeck(collection: readonly OwnedCommanderCard[], preferredGeneral?: string): CommanderQuickstart {
  const rows = new Map<string, OwnedCommanderCard>();
  for (const card of collection) {
    if (!card.defId || card.collectible === false || !Number.isSafeInteger(card.owned) || card.owned <= 0) continue;
    // API emits one row per definition. Duplicate rows never inflate inventory.
    const previous = rows.get(card.defId);
    if (!previous || card.owned < previous.owned) rows.set(card.defId, card);
  }
  const cards = [...rows.values()];
  const generalOptions = cards.filter(c => c.isChampion || c.isLegend)
    .sort((a,b) => Number(b.defId === preferredGeneral) - Number(a.defId === preferredGeneral) || a.defId.localeCompare(b.defId));
  const capacity = (items: OwnedCommanderCard[]) => items.reduce((sum,c) => sum + Math.min(rules.maxCopiesPerCard,c.owned),0);
  if (!generalOptions.length) return {ok:false, available:capacity(cards), missing:Math.max(0,rules.deckSize-capacity(cards)),reason:"general"};
  let best = 0;
  let regionPossible = false;
  for (const general of generalOptions) {
    const pool = cards.filter(c => c.defId !== general.defId);
    best = Math.max(best, capacity(pool));
    if (!pool.some(c => c.region === general.region)) continue;
    regionPossible = true;
    if (capacity(pool) < rules.deckSize) continue;
    // Prioritize a regional foundation; diversify with one copy of each definition
    // before filling additional copies. Cost order makes opening hands less top-heavy.
    const sorted = pool.sort((a,b) => Number(b.region===general.region)-Number(a.region===general.region)
      || (a.cost??99)-(b.cost??99) || a.defId.localeCompare(b.defId));
    const deck: string[] = [];
    for (let copy=1;copy<=rules.maxCopiesPerCard;copy++) {
      for (const c of sorted) {
        if (c.owned >= copy) deck.push(c.defId);
        if (deck.length===rules.deckSize) return {ok:true,deck,general:general.defId};
      }
    }
  }
  return {ok:false,available:best,missing:Math.max(0,rules.deckSize-best),reason:regionPossible?"copies":"region"};
}
