import type { Row } from "./SuperAdminModel";

export const PLAYER_BALANCE_KEYS = ["gold", "dust", "xp"] as const;
const editable = ["name","avatar","cardBack","title","bio","banner","status","badges","moderatorNote","gold","dust","xp","mmr","peakMmr","rankedWins","rankedLosses"] as const;
const numeric = new Set<string>([...PLAYER_BALANCE_KEYS,"mmr","peakMmr","rankedWins","rankedLosses"]);

/** Only send changed fields. In particular, a profile edit must not rewrite balances or derived levels. */
export function playerAdminPatch(original: Row, edited: Row): { patch: Row; economy: boolean } {
  const patch:Row = {};
  for(const key of editable) {
    const raw=edited[key];
    if(raw===undefined) continue;
    let value=raw;
    if(numeric.has(key)) {
      if(typeof raw==="string"&&!raw.trim()) throw new Error(`${key}: informe um valor inteiro não negativo.`);
      value=Number(raw);
      if(!Number.isSafeInteger(value)||Number(value)<0) throw new Error(`${key}: informe um valor inteiro não negativo.`);
      if(Number(original[key])===value) continue;
    } else if(JSON.stringify(original[key])===JSON.stringify(value)) continue;
    patch[key]=value;
  }
  const economy=PLAYER_BALANCE_KEYS.some(key=>key in patch);
  if(economy) {
    const reason=typeof edited.economyReason==="string"?edited.economyReason.trim():"";
    if(!reason||reason.length>200) throw new Error("Informe o motivo da alteração de saldo (até 200 caracteres).");
    patch.economyReason=reason;
  }
  return {patch,economy};
}
