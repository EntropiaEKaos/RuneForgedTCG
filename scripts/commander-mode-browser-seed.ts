// Test fixture only; refuses production/network DB.
import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
async function seed(){
 const url=new URL(process.env.DATABASE_URL??"postgres://invalid.invalid");
 assert.equal(process.env.COMMANDER_UI_TEST,"1");
 assert.ok(["127.0.0.1","localhost","[::1]"].includes(url.hostname)&&url.pathname==="/runeforge_alpha","Use isolated alpha fixture only");
 const {db,pool}=await import("@/db");
 try{
  const {players,playerCards,playerSessions}=await import("@/db/schema");
  const {preparePlayerSession}=await import("@/lib/player-session");
  const {baseCardsOnly}=await import("@/game/cards");
  const {validateCommanderDeck}=await import("@/lib/commander-rules");
  const all=baseCardsOnly().filter(c=>c.collectible!==false);
  const general=all.find(c=>c.defId==="tide_champion")!;
  const distinct=all.filter(c=>c.defId!==general.defId&&c.type==="Unit"&&c.region===general.region).sort((a,b)=>a.cost-b.cost).slice(0,20);
  const deckCards=distinct.flatMap(c=>[c.defId,c.defId,c.defId]);
  const loadout={deckCards,generalDefId:general.defId};
  assert.equal(validateCommanderDeck(deckCards,general.defId).ok,true);
  const run=Date.now().toString(36);
  const users=await Promise.all(Array.from({length:8},async(_,i)=>{
   const [p]=await db.insert(players).values({name:`QA Commander ${run} ${i+1}`}).returning({id:players.id,name:players.name});
   await db.insert(playerCards).values([...distinct.map(c=>({playerId:p.id,defId:c.defId,count:3})),{playerId:p.id,defId:general.defId,count:1}]);
   const ss=preparePlayerSession(p.id,p.name);
   await db.insert(playerSessions).values({playerId:p.id,sessionId:ss.sessionId,expiresAt:ss.expiresAt});
   return {id:p.id,name:p.name,token:ss.token};
  }));
  const path=process.env.COMMANDER_UI_FIXTURE_PATH;assert.ok(path);
  await writeFile(path,JSON.stringify({users,loadout}),{mode:0o600});
  console.log("Eight isolated Commander UI identities prepared (no token output).");
 }finally{await pool.end();}
} void seed().catch(e=>{console.error(e);process.exitCode=1;});
