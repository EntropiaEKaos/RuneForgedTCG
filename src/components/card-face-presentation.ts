import type { CardDef } from "@/game/types";
import { certifiedSemanticCardType, semanticCardTypeLabel } from "@/game/semantic-card-types";

/** Typography/heraldry only: never changes CardDef or the playable type. */
const BASE = {
  Unit: { key: "unit", name: "Unidade", symbol: "⚔" },
  Spell: { key: "spell", name: "Feitiço", symbol: "✧" },
  Enchantment: { key: "enchantment", name: "Encantamento", symbol: "∞" },
  Artifact: { key: "artifact", name: "Artefato", symbol: "⬡" },
  Equipment: { key: "equipment", name: "Equipamento", symbol: "✥" },
  Sentinela: { key: "sentinela", name: "Sentinela", symbol: "♜" },
} as const;
const SEMANTIC = {
  structure: { key: "structure", name: "Estrutura", symbol: "▰" },
  ritual: { key: "ritual", name: "Ritual", symbol: "◉" },
  trap: { key: "trap", name: "Armadilha", symbol: "◇" },
} as const;

export function cardFaceIdentity(def: Pick<CardDef, "type" | "archetypeKey" | "archetypeName" | "isChampion">, champion = Boolean(def.isChampion)) {
  const semantic = certifiedSemanticCardType(def);
  if (semantic) return SEMANTIC[semantic.key];
  const base = BASE[def.type];
  const label = def.archetypeName ? semanticCardTypeLabel(def) : base.name;
  // Optional Studio archetype: recognize an explicitly assigned deity label
  // for presentation only. No new engine type, power or timing is inferred.
  const editorialKey = (def.archetypeKey ?? "").toLowerCase();
  const editorialLabel = label.toLowerCase();
  if (["deus", "god", "divindade", "divinity", "deity"].includes(editorialKey) ||
      ["deus", "god", "divindade", "divinity", "deity"].includes(editorialLabel)) {
    return { key: "deity", name: def.archetypeName || "Divindade", symbol: "✷" } as const;
  }
  if (champion && def.type === "Unit") return { key: "champion", name: "Campeão", symbol: "♛" } as const;
  // Custom archetype assigned by Studio remains just a label. No inferred rules.
  return { ...base, name: label };
}
