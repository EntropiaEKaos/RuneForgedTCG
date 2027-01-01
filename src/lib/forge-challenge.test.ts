import assert from "node:assert/strict";
import { FORGE_CHALLENGE as challenge, forgeChallengeProgress } from "./forge-challenge";
import { createCommanderTraining, trainingRoom, trainingHumanCommand, trainingBotStep } from "./commander-training";
import { getCard } from "@/game/cards";
Object.defineProperty(globalThis,"window",{value:{},configurable:true});
async function run(){
 let s=await createCommanderTraining(challenge.seed,challenge.general);
 const same=await createCommanderTraining(challenge.seed,challenge.general);
 assert.deepEqual(s.envelope,same.envelope);
 let progress:ReturnType<typeof forgeChallengeProgress>=[];
 const apply=(type:Parameters<typeof trainingHumanCommand>[1],payload:Record<string,unknown>={})=>{
   try {const round=s.envelope.match.turn.round; s=trainingHumanCommand(s,type,payload);progress=forgeChallengeProgress(progress,type,round);return true;} catch {return false;}
 };
 for(let i=0;i<1800&&progress.length<3;i++){
  const m=s.envelope.match;if(m.status==="completed"||m.turn.round>challenge.deadlineRound||s.halted)break;
  if(m.resolution.priority.holder!=="p1"){s=trainingBotStep(s);continue;}
  if(m.phase==="combat"&&m.turn.activeSeat==="p1"&&!m.resolution.stack.items.length&&!progress.includes("declare_attacker")){
   const rival=(["p2","p3","p4"] as const).find(x=>!m.seats[x].eliminated);
   if(rival&&(m.battlefield?.objects??[]).filter(x=>x.controllerSeat==="p1").some(x=>apply("declare_attacker",{unitId:x.id,defendingSeat:rival})))continue;
  }
  if(m.turn.activeSeat==="p1"&&(m.phase==="main_1"||m.phase==="main_2")&&!m.resolution.stack.items.length){
   if(!progress.includes("activate_ability")){
    const option=trainingRoom(s).combat.abilities.find(x=>x.targetKind==="none");
    if(option&&apply("activate_ability",{sourceId:option.sourceId,abilityIndex:option.abilityIndex,timing:option.timing}))continue;
   }
   const unit=s.envelope.zones.p1.hand.find(x=>getCard(x.defId).type==="Unit"&&getCard(x.defId).cost<=m.seats.p1.mana);
   if(unit&&apply("play_card",{instanceId:unit.instanceId}))continue;
  }
  assert(apply("pass_priority"));
 }
 assert.equal(progress.length,3, "all three goals reachable via real engine before round limit");
 assert.equal(forgeChallengeProgress(progress,"activate_ability",8).length,3);
 assert.deepEqual(forgeChallengeProgress([],"play_card",9),[]);
 assert.deepEqual(forgeChallengeProgress([],"concede",1),[]);
 console.log("Prova do Eclipse: deterministic legal play + attack + activation achieved in round",s.envelope.match.turn.round);
}
void run().catch(e=>{console.error(e);process.exit(1)});
