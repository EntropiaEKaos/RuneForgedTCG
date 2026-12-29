import assert from 'node:assert/strict';
import {createCommanderTraining,trainingRoom,trainingHumanCommand,trainingBotStep} from './commander-training';
import {getCard} from '@/game/cards';
import {DANCE_MACABRE_CARDS,DANCE_RACES} from '@/game/cards/dance-macabre';
Object.defineProperty(globalThis,'window',{value:{},configurable:true});
async function main(){
 const start=await createCommanderTraining(42),same=await createCommanderTraining(42);
 assert.deepEqual(start.envelope,same.envelope,'deterministic seed');
 const room=trainingRoom(start); assert.equal(room.seats.length,4); assert.equal(room.viewerSeat,0); assert.equal(room.combat.priorityDeadlineAt,0);
 assert.equal(room.seats.filter(s=>s.playerId<0).length,4); assert.equal(room.combat.seats[0].hand?.length,5); assert.ok(room.combat.seats.slice(1).every(s=>!s.hand));
 assert.ok(start.envelope.zones.p1.hand.some(c=>{const d=getCard(c.defId);return d.type==='Unit'&&d.cost<=1;}),'starter has an affordable unit');
 assert.equal(trainingBotStep(start),start,'never act for human');
 const before=JSON.stringify(start);let s=trainingHumanCommand(start,'pass_priority');assert.equal(JSON.stringify(start),before);assert.equal(s.envelope.protocol.revision,1);
 assert.throws(()=>trainingHumanCommand(s,'pass_priority'),/prioridade/i);
 const visited=new Set<string>();let humanPlays=0,botPlays=0,botAttacks=0,botBlocks=0;
 for(let i=0;i<360;i++){
  const m=s.envelope.match;visited.add(m.phase);
  if(m.status==='completed'||s.halted)break;
  const old:number=s.envelope.protocol.revision;
  if(m.resolution.priority.holder==='p1'){
   const affordable=s.envelope.zones.p1.hand.find(c=>{const d=getCard(c.defId);return d.type==='Unit'&&d.cost<=m.seats.p1.mana;});
   if(m.turn.activeSeat==='p1'&&(m.phase==='main_1'||m.phase==='main_2')&&!m.resolution.stack.items.length&&affordable){s=trainingHumanCommand(s,'play_card',{instanceId:affordable.instanceId});humanPlays++;}
   else s=trainingHumanCommand(s,'pass_priority');
  }else{ s=trainingBotStep(s);if(s.lastAction.includes('jogou'))botPlays++;if(s.lastAction.includes('atacou'))botAttacks++;if(s.lastAction.includes('bloqueou'))botBlocks++; }
  assert.equal(s.envelope.protocol.revision,old+1,`each legal action increments revision; ${s.lastAction}`);
 }
 assert.ok(!s.halted,s.lastAction);assert.ok(humanPlays>0);assert.ok(botPlays>0);assert.ok(botAttacks>0);assert.ok(visited.has('beginning')&&visited.has('main_1')&&visited.has('combat')&&visited.has('main_2')&&visited.has('ending'));assert.ok(s.envelope.match.turn.round>=2);assert.equal(trainingRoom(s).state,'playing');
 console.log('COMMANDER TRAINING PASS',{humanPlays,botPlays,botAttacks,botBlocks,round:s.envelope.match.turn.round});
 // Complete a second deterministic practice match using only normal commands.
 let full=await createCommanderTraining(42),plays=0,attacks=0,blocks=0,casts=0;
 function tryHuman(type:Parameters<typeof trainingHumanCommand>[1],payload:Record<string,unknown>){
  try{full=trainingHumanCommand(full,type,payload);return true;}catch{return false;}
 }
 for(let i=0;i<2500;i++){
  const m=full.envelope.match;if(m.status==="completed"||full.halted)break;
  if(m.resolution.priority.holder!=="p1"){full=trainingBotStep(full);continue;}
  const mine=(m.battlefield?.objects??[]).filter(o=>o.controllerSeat==="p1"&&o.combat&&o.combat.health>0&&!o.stunned);
  if(m.phase==="combat"&&!m.resolution.stack.items.length){
   let acted=false;
   if(m.turn.activeSeat==="p1"){
    const rival=(["p2","p3","p4"] as const).find(seat=>!m.seats[seat].eliminated);
    for(const unit of mine.filter(x=>!x.attackedThisTurn&&(x.enteredTurn<m.turn.turn||x.keywords.includes("Haste")))){
     if(rival&&tryHuman("declare_attacker",{unitId:unit.id,defendingSeat:rival})){attacks++;acted=true;break;}
    }
   }else{
    for(const a of m.combat.attackers.filter(x=>x.defendingSeat==="p1"&&!m.combat.blockers.some(b=>b.attackerId===x.unitId))){
     for(const u of mine.filter(x=>!m.combat.blockers.some(b=>b.unitId===x.id))){
      if(tryHuman("declare_blocker",{unitId:u.id,attackerId:a.unitId})){blocks++;acted=true;break;}
     }
    }
   }
   if(acted)continue;
  }
  if((m.phase==="main_1"||m.phase==="main_2")&&m.turn.activeSeat==="p1"&&!m.resolution.stack.items.length){
   if(m.generals.p1.location==="general_zone"&&tryHuman("cast_general",{})){casts++;continue;}
   const unit=full.envelope.zones.p1.hand.find(c=>getCard(c.defId).type==="Unit"&&getCard(c.defId).cost<=m.seats.p1.mana);
   if(unit&&tryHuman("play_card",{instanceId:unit.instanceId})){plays++;continue;}
  }
  full=trainingHumanCommand(full,"pass_priority");
 }
 assert.equal(full.envelope.match.status,"completed","complete practice game must reach a winner");
 assert.ok(full.envelope.match.winner);assert.ok(!full.halted);assert.ok(plays>0&&attacks>0&&blocks>0&&casts>0);
 console.log("COMMANDER TRAINING COMPLETE MATCH PASS",{winner:full.envelope.match.winner,round:full.envelope.match.turn.round,revisions:full.envelope.protocol.revision,plays,attacks,blocks,casts});

 // Actual DMC practice uses four separate legal commander decks, no player
 // identity or collection mutations, and allows casting its legendary General.
 for(const race of DANCE_RACES){
  const general=DANCE_MACABRE_CARDS.find(c=>c.race===race&&c.type==="Unit"&&c.isLegend)!;
  let dmc=await createCommanderTraining(77,general.defId),plays=0,casts=0,bots=0;
  assert.equal(dmc.players[0].generalDefId,general.defId);
  assert(dmc.envelope.zones.p1.hand.some(c=>{const d=getCard(c.defId);return d.type==="Unit"&&d.cost<=1&&d.activatedAbilities?.length;}),race+" opening contains an activated 1-mana creature");
  assert(dmc.players.every(p=>p.playerId<0&&p.deckCards.length===60&&p.deckCards.every(id=>id.startsWith("dmc_"))));
  for(let i=0;i<720;i++){
   const m=dmc.envelope.match;if(m.status==="completed"||dmc.halted)break;
   if(m.resolution.priority.holder!=="p1"){dmc=trainingBotStep(dmc);if(dmc.lastAction.includes("jogou"))bots++;continue;}
   if(m.turn.activeSeat==="p1"&&(m.phase==="main_1"||m.phase==="main_2")&&!m.resolution.stack.items.length){
    if(m.generals.p1.location==="general_zone"&&m.seats.p1.mana>=general.cost){try{dmc=trainingHumanCommand(dmc,"cast_general",{});casts++;continue;}catch{/* legal test continues */}}
    const unit=dmc.envelope.zones.p1.hand.find(c=>getCard(c.defId).type==="Unit"&&getCard(c.defId).cost<=m.seats.p1.mana);
    if(unit){try{dmc=trainingHumanCommand(dmc,"play_card",{instanceId:unit.instanceId});plays++;continue;}catch{/* legal test continues */}}
   }
   dmc=trainingHumanCommand(dmc,"pass_priority");
  }
  assert(!dmc.halted,dmc.lastAction);assert(plays>0&&bots>0&&casts>0,race+" DMC must show actual human/bot plays and General cast");assert(dmc.envelope.match.turn.round>=2);
  console.log("DMC PRACTICE",race,{plays,bots,casts,round:dmc.envelope.match.turn.round});
 }

} void main().catch(e=>{console.error(e);process.exit(1)});
