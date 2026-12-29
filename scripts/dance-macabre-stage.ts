import { mkdirSync, writeFileSync } from "node:fs";
import { DANCE_MACABRE_CARDS as cards,DANCE_MACABRE_COLLECTION as collection,DANCE_RACES } from "../src/game/cards/dance-macabre";
import { validateAuthorableCard } from "../src/game/card-authoring";
async function main(){
 const normalized=cards.map(c=>{const v=validateAuthorableCard(c);if(!v.ok)throw new Error(c.defId+": "+v.error);return v.card;});
 if(normalized.length!==360||new Set(normalized.map(c=>c.defId)).size!==360)throw new Error("Invalid collection count");
 const out=process.env.DMC_EXPORT_DIR??"artifacts/dance-macabre";mkdirSync(out,{recursive:true});
 const rows=normalized.map((c,i)=>({number:String(i+1).padStart(3,"0"),collection:collection.name,code:collection.code,symbol:collection.symbol,...c}));
 writeFileSync(out+"/Dance_Macabre_360.json",JSON.stringify({collection,cards:rows},null,2));
 const csv=(s:unknown)=>'"'+String(s??"").replaceAll('"','""')+'"';
 const fields=["number","name","type","rarity","region","regions","race","secondaryRaces","cost","power","health","isLegend","description","defId","collection","code","symbol"] as const;
 writeFileSync(out+"/Dance_Macabre_360.csv","\uFEFF"+fields.map(csv).join(";")+"\n"+rows.map(r=>fields.map(f=>csv(r[f])).join(";")).join("\n"));
 if(!process.argv.includes("--apply-draft")){console.log("Exported 360 cards. No database writes.");return;}
 throw new Error("Dance Macabre is now code-authored. Use Studio baseline sync for metadata; duplicate custom-card import is disabled.");
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
