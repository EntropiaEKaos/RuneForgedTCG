import { mkdirSync, writeFileSync } from "node:fs";
import { DANCE_MACABRE_CARDS as cards,DANCE_MACABRE_COLLECTION as collection,DANCE_RACES } from "../src/game/cards/dance-macabre";
import { validateAuthorableCard } from "../src/game/card-authoring";
import { NOME_RACA, EMOJI_RACA } from "../src/game/i18n";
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
 if(process.env.DMC_STAGE_CONFIRM!=="draft-only")throw new Error("Set DMC_STAGE_CONFIRM=draft-only for an explicitly selected test database.");
 const { db }=await import("../src/db");
 const { adminCollections,customCards,cardCatalogMeta,adminRaces,adminClasses,adminAuditLogs }=await import("../src/db/schema");
 const { eq }=await import("drizzle-orm");
 await db.transaction(async tx=>{
  const already=await tx.select({id:adminCollections.id}).from(adminCollections).where(eq(adminCollections.key,collection.key));
  if(already.length)throw new Error("Collection already exists; this import never overwrites content.");
  const [set]=await tx.insert(adminCollections).values({...collection,status:"draft",metadata:{accentColor:"#9d3148",plannedCardCount:360,plannedGenerals:54,source:"dance-macabre-draft"}}).returning();
  await tx.insert(adminRaces).values(DANCE_RACES.map(key=>({key,name:NOME_RACA[key],icon:EMOJI_RACA[key],description:"Dance Macabre · raça canônica",enabled:false}))).onConflictDoNothing({target:adminRaces.key});
  await tx.insert(adminClasses).values([{key:"general",name:"General",enabled:false},{key:"nightborn",name:"Povo da Noite",enabled:false}]).onConflictDoNothing({target:adminClasses.key});
  for(let i=0;i<normalized.length;i+=60){
   const batch=normalized.slice(i,i+60);
   await tx.insert(customCards).values(batch.map(c=>({defId:c.defId,name:c.name,region:c.region,type:c.type,cost:c.cost,data:c,enabled:false})));
   await tx.insert(cardCatalogMeta).values(batch.map(c=>({defId:c.defId,collectionId:set.id,tags:["dance-macabre","draft"],raceKeys:[...(c.race?[c.race]:[]),...(c.secondaryRaces??[])],classKeys:c.classes??[],releaseState:"draft",notes:"Importação editorial; requer QA e publicação pelo Studio."})));
  }
  await tx.insert(adminAuditLogs).values({action:"create_draft_collection",resource:"collections",resourceId:set.id,actor:"dance-macabre-import",details:{cards:360,enabled:false}});
 });
 console.log("Imported 360 disabled draft cards. No card was published.");
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
