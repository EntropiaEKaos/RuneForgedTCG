import assert from "node:assert/strict";
import { DANCE_MACABRE_CARDS as cards, DANCE_RACES } from "./cards/dance-macabre";
import { getCard } from "./cards";
import { validateAuthorableCard } from "./card-authoring";
import { validateAuthorableCardWithActivatedAbilities } from "./activated-ability-authoring";
import { activateAbility, canBeginActivateAbility, createCustomGame, makeUnit } from "./engine";
import { applyGameAction } from "./reducer";
import { validateGameActionSemantics } from "./action-validator";
import { fourPlayerActivatedAbilityOptions, stageFourPlayerActivatedAbility } from "./four-player-activated-abilities";
import { putFourPlayerBattlefieldObject } from "./four-player-battlefield";
import { createFourPlayerCardZones } from "./four-player-card-zones";
import { createFourPlayerCombatBodySnapshot } from "./four-player-combat-body";
import { createFourPlayerMatchState, type FourPlayerMatchState } from "./four-player-match";
import { passFourPlayerFlow, submitFourPlayerAction } from "./four-player-flow";
import { pumpFourPlayerServer } from "./four-player-server-pump";
import { isFourPlayerSpellChainSupported } from "./four-player-spell-contract";
import { danceMacabreTrainingDeck } from "@/lib/commander-training";
import type { CardDef, CardEffect, GameState, PlayerId } from "./types";
import type { FourPlayerSeat } from "./four-player-general";

const selected=cards.filter(c=>c.activatedAbilities?.length);
assert.equal(selected.length,26);
assert.equal(selected.filter(c=>c.isLegend).length,14);
const deck={id:"dmc-activated-qa",name:"Dance Macabre QA",cards:Array(32).fill("ember_whelp")};
const peers=DANCE_RACES.map(r=>cards.find(c=>c.type==="Unit"&&c.race===r&&!c.isLegend&&!c.keywords?.length)!);
const enemy=cards.find(c=>c.type==="Unit"&&(c.health??0)>4&&!c.keywords?.length)!;
function unit(s:GameState,def:CardDef,owner:PlayerId){
 const u=makeUnit(s,def.defId,owner);u.summonedThisTurn=false; s.players[owner].bench.push(u);return u;
}
function flatten(e:CardEffect):CardEffect[]{return [e,...(e.also?flatten(e.also):[])];}
function amount(effects:CardEffect[],kind:CardEffect["kind"]){return effects.filter(e=>e.kind===kind).reduce((n,e)=>n+e.amount,0);}

for(const card of selected){
 const ability=card.activatedAbilities![0]!,effect=ability.effect!,cost=ability.cost!;
 const effects=flatten(effect),draw=amount(effects,"draw"),mill=amount(effects,"selfMill"),heal=amount(effects,"healNexus"),damage=amount(effects,"damageNexus");
 assert.equal(ability.maxUsesPerRound,1,card.name);
 assert.ok(card.description.includes("Ativada"),card.name);
 const authoring=validateAuthorableCard(card);assert.ok(authoring.ok,card.name);
 assert.equal(authoring.card.description,card.description);
 assert.deepEqual(authoring.card.activatedAbilities,card.activatedAbilities,card.name);
 assert.ok(validateAuthorableCardWithActivatedAbilities({...card}).ok,card.name);
 assert.ok(isFourPlayerSpellChainSupported(effect),card.name);
 assert.ok((cost.mana??0)>0);

 // Authoritative 1v1 reducer. The fixture has all four allied races plus an
 // enemy of matching race so a global tribal bonus cannot leak to opponents.
 let state=createCustomGame("QA",deck,deck,{skipMulligan:true,playerGoesFirst:true,seed:42});
 state.players.player.mana=10;state.players.player.maxMana=10;state.players.player.nexusHealth=10;
 const source=unit(state,card,"player");
 const allies=peers.map(c=>unit(state,c,"player"));
 const target=unit(state,enemy,"ai");
 const enemyHealth=target.health;
 const friend=allies[2];
 const targetId=effect.target==="enemyUnit"?target.instanceId:effect.target==="allyUnit"?friend.instanceId:undefined;
 const handBefore=state.players.player.hand.length,deckBefore=state.players.player.deck.length;
 const enemyLife=state.players.ai.nexusHealth;
 const powers=allies.map(u=>u.power),healths=allies.map(u=>u.maxHealth);
 const targetPower=target.power;
 assert.equal(canBeginActivateAbility(state,"player",source.instanceId,0),true,card.name);
 const action={type:"sentinela" as const,player:"player" as const,sentinelaId:source.instanceId,abilityIndex:0,...(targetId?{target:targetId}:{})};
 assert.ok(validateGameActionSemantics(state,action,"player").ok,card.name);
 const insufficient=structuredClone(state);insufficient.players.player.mana=0;
 assert.deepEqual(activateAbility(insufficient,"player",source.instanceId,0,targetId),insufficient,card.name);
 const next=applyGameAction(state,action,false).next;
 assert.equal(next.players.player.mana,10-(cost.mana??0),card.name);
 assert.equal(next.players.player.nexusHealth,10-(cost.nexusHealth??0)+heal,card.name);
 assert.equal(next.players.ai.nexusHealth,enemyLife-damage,card.name);
 assert.equal(next.players.player.hand.length,handBefore+draw,card.name);
 assert.equal(next.players.player.deck.length,deckBefore-draw-mill,card.name);
 const updated=next.players.player.bench.find(u=>u.instanceId===source.instanceId);
 if(cost.sacrificeSelf)assert.equal(updated,undefined,card.name);
 if(cost.exhaustSelf)assert.equal(updated?.hasAttackedThisTurn,true,card.name);
 const enemyAfter=next.players.ai.bench.find(u=>u.instanceId===target.instanceId)!;
 assert.equal(enemyAfter.health,enemyHealth-amount(effects,"damageUnit"),card.name);
 assert.equal(enemyAfter.power,targetPower,card.name);
 for(let i=0;i<allies.length;i++){
  const u=next.players.player.bench.find(u=>u.instanceId===allies[i].instanceId)!;
  const buffs=effects.filter(e=>e.kind==="buffRace"&&e.races?.includes(peers[i].race!));
  assert.equal(u.power,powers[i]+buffs.reduce((n,e)=>n+(e.buffPower??0),0),card.name);
  assert.equal(u.maxHealth,healths[i]+buffs.reduce((n,e)=>n+(e.buffHealth??0),0),card.name);
 }
 if(effects.some(e=>e.kind==="grantBarrier")) assert.equal(next.players.player.bench.find(u=>u.instanceId===friend.instanceId)?.barrier,true,card.name);
 assert.equal(canBeginActivateAbility(next,"player",source.instanceId,0),false,card.name);

 // 4P main-phase authoritative activation and actual circular priority/pump.
 const zones=createFourPlayerCardZones({p1:deck.cards,p2:deck.cards,p3:deck.cards,p4:deck.cards},4);
 let match:FourPlayerMatchState={...createFourPlayerMatchState("p1",undefined,10),phase:"main_1"};
 match={...match,seats:{...match.seats,p1:{...match.seats.p1,life:10}}};
 const put=(def:CardDef,id:string,seat:FourPlayerSeat,kind:"unit"|"general"="unit")=>{
  const combat=createFourPlayerCombatBodySnapshot(def)!;

  match={...match,battlefield:putFourPlayerBattlefieldObject(match.battlefield!,{id,defId:def.defId,kind,ownerSeat:seat,controllerSeat:seat,enteredTurn:0,keywords:def.keywords??[],combat})};
 };
 put(card,"source","p1",card.isLegend?"general":"unit");peers.forEach((p,i)=>put(p,"ally"+i,"p1"));put(enemy,"enemy","p2");
 const object=(m:FourPlayerMatchState,id:string)=>m.battlefield!.objects.find(o=>o.id===id);
 const targetRef=effect.kind==="damageNexus"?{kind:"player" as const,seat:"p2" as const}:effect.target==="enemyUnit"?{kind:"battlefield" as const,objectId:"enemy"}:effect.target==="allyUnit"?{kind:"battlefield" as const,objectId:"ally2"}:undefined;
 assert.ok(fourPlayerActivatedAbilityOptions(match,zones,"p1").some(o=>o.sourceId==="source"&&o.abilityIndex===0),card.name);
 assert.throws(()=>stageFourPlayerActivatedAbility(match,zones,"p2","source","main",0,"wrong-seat",targetRef),/control|priority/i);
 const staged=stageFourPlayerActivatedAbility(match,zones,"p1","source","main",0,"activation-"+card.defId,targetRef);
 assert.equal(staged.stackItem.kind,"ability_activation");
 assert.equal(staged.match.seats.p1.mana,match.seats.p1.mana-(cost.mana??0));
 assert.equal(staged.match.seats.p1.life,10-(cost.nexusHealth??0));
 if(cost.sacrificeSelf)assert.equal(object(staged.match,"source"),undefined);
 if(cost.exhaustSelf)assert.equal(object(staged.match,"source")?.attackedThisTurn,true);
 let onStack={...staged.match,resolution:submitFourPlayerAction(staged.match.resolution,staged.stackItem)};
 for(let i=0;i<4;i++)onStack={...onStack,resolution:passFourPlayerFlow(onStack.resolution)};
 const pump=pumpFourPlayerServer(onStack);
 const after=pump.match;
 assert.equal(pump.resolved[0]?.kind,"ability_activation",card.name);
 assert.equal(after.seats.p1.life,10-(cost.nexusHealth??0)+heal,card.name);
 assert.equal(after.seats.p2.life,match.seats.p2.life-damage,card.name);
 assert.equal(pump.drawRequests?.p1??0,draw,card.name);
 assert.equal((pump.zoneActions??[]).filter(a=>a.kind==="mill"&&a.seat==="p1").reduce((n,a)=>n+("amount" in a?a.amount:0),0),mill,card.name);
 assert.equal(object(after,"enemy")?.combat?.health,enemyHealth-amount(effects,"damageUnit"),card.name);
 assert.equal(object(after,"enemy")?.combat?.power,object(match,"enemy")?.combat?.power,card.name);
 for(let i=0;i<peers.length;i++){
  const before=object(match,"ally"+i)?.combat!,now=object(after,"ally"+i)?.combat!;
  const buffs=effects.filter(e=>e.kind==="buffRace"&&e.races?.includes(peers[i].race!));
  assert.equal(now.power,before.power+buffs.reduce((n,e)=>n+(e.buffPower??0),0),card.name);
  assert.equal(now.maxHealth,before.maxHealth+buffs.reduce((n,e)=>n+(e.buffHealth??0),0),card.name);
 }
 if(effects.some(e=>e.kind==="grantBarrier"))assert.equal(object(after,"ally2")?.combat?.barrier,true,card.name);
 assert.equal(fourPlayerActivatedAbilityOptions(after,staged.zones,"p1").some(o=>o.sourceId==="source"),false,card.name);
 if(card.isLegend){const training=danceMacabreTrainingDeck(card.defId); assert.ok(training.some(id=>getCard(id).activatedAbilities?.length),card.name);}
 console.log("PASS 1v1 + Commander:",card.name);
}
console.log("DANCE MACABRE: 26 activated creatures, 14 generals, 52 runtime activations.");
