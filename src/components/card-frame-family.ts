/** Frame classification is purely visual; never changes a CardDef, rarity or rule. */
export const CONVERGENCE_FRAME_FAMILIES = ["forge","arcane","general","divinity","enchantment","artifact","equipment","sentinela"] as const;
export type ConvergenceFrameFamily = typeof CONVERGENCE_FRAME_FAMILIES[number];

export function convergenceFrameFamily(face: string, role?: "general"): ConvergenceFrameFamily {
  if (face === "deity") return "divinity";
  if (role === "general" || face === "champion") return "general";
  if (face === "spell" || face === "ritual" || face === "trap") return "arcane";
  if (face === "enchantment") return "enchantment";
  if (face === "artifact" || face === "structure") return "artifact";
  if (face === "equipment") return "equipment";
  if (face === "sentinela") return "sentinela";
  return "forge";
}
