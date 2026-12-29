import assert from "node:assert/strict";
import fs from "node:fs";
import { DANCE_MACABRE_CARDS as cards, DANCE_MACABRE_COLLECTION as collection, DANCE_RACES } from "./cards/dance-macabre";
import { validateAuthorableCard } from "./card-authoring";
import { isFourPlayerSpellChainSupported } from "./four-player-spell-contract";
import { withRegisteredCardSnapshot } from "./custom-registry";
import { baseCardsOnly, codeAuthoredCards, getCard } from "./cards";
import { createGame, makeUnit, fireTriggerFor, applyEffect } from "./engine";
import { DECKS } from "./decks";
import { getCardCollection } from "./card-collections";
import { danceMacabreTrainingDeck } from "@/lib/commander-training";
import { validateCommanderDeck } from "@/lib/commander-rules";
import { createFourPlayerCombatBodySnapshot } from "./four-player-combat-body";
import { createFourPlayerMatchState } from "./four-player-match";
import { putFourPlayerBattlefieldObject } from "./four-player-battlefield";
import { resolveFourPlayerEffect } from "./four-player-effect-resolution";
import { fourPlayerMechanicConditionMatches } from "./four-player-mechanic-conditions";
import type { CardDef, CardEffect } from "./types";
assert.equal(cards.length,360);
assert.equal(new Set(cards.map(c=>c.defId)).size,360);
assert.equal(new Set(cards.map(c=>c.name)).size,360);
assert.equal(cards.filter(c=>c.type==="Unit"&&c.isLegend).length,54);
assert.equal(cards.filter(c=>c.type==="Spell").length,114);
assert.equal(cards.filter(c=>c.type==="Unit").length,204);
assert.equal(cards.filter(c=>c.type==="Sentinela").length,6);
assert.equal(collection.code,"DMC");
assert(fs.existsSync("public"+collection.symbol));
const legacy=baseCardsOnly();
assert(!legacy.some(c=>c.defId.startsWith("dmc_")),"expansion must not alter Vanilla baseline");
assert.equal(codeAuthoredCards().length,legacy.length+360);
for(const c of cards){assert.equal(getCardCollection(c.defId)?.code,"DMC");assert.equal(getCard(c.defId).name,c.name);}
const oldIds=new Set(legacy.map(c=>c.defId));
for(const card of cards){
 assert(!oldIds.has(card.defId));
 const checked=validateAuthorableCard(card);
 assert(checked.ok,`${card.defId}: ${checked.ok?"":checked.error}`);
 assert.equal(checked.card.description,card.description,`${card.defId}: rules text must fit canonical authoring`);
 assert.equal(checked.card.race,card.race);
 assert.deepEqual(checked.card.mechanics?.map(m=>m.condition),card.mechanics?.map(m=>m.condition));
 const effects:CardEffect[]=[...(card.spell?[card.spell]:[]),...(card.mechanics??[]).map(m=>m.effect),...(card.sentinela?.abilities??[]).map(a=>a.effect)];
 assert(effects.every(isFourPlayerSpellChainSupported),card.defId);
 if(card.type==="Unit")assert(createFourPlayerCombatBodySnapshot(card)?.races.includes(card.race!));
}
for(const race of DANCE_RACES)assert(cards.some(c=>c.race===race&&c.isLegend));
const find=(p:(c:CardDef)=>boolean)=>{const hit=cards.find(p);assert(hit);return hit;};
withRegisteredCardSnapshot(cards,()=>{
 for(const general of cards.filter(c=>c.type==="Unit"&&c.isLegend)){
  assert.equal(getCard(general.defId).name,general.name);
  const deck=cards.filter(c=>c.defId!==general.defId&&c.region===general.region).slice(0,20).flatMap(c=>[c.defId,c.defId,c.defId]);
  assert.equal(deck.length,60);
  assert(validateCommanderDeck(deck,general.defId).ok,general.defId);
  const practice=danceMacabreTrainingDeck(general.defId);assert.equal(practice.length,60);assert(practice.every(id=>id.startsWith("dmc_")));assert(validateCommanderDeck(practice,general.defId).ok);
 }
 // Vampire's real on-summon condition only buffs a partner Werewolf on board.
 const source=cards[0];assert.equal(source.race,"Vampire");
 const partner=find(c=>c.type==="Unit"&&c.race==="Werewolf"&&!c.secondaryRaces);
 const enemy=find(c=>c.type==="Unit"&&c.race==="Zombie");
 const state=createGame("Dance Macabre QA",DECKS[0],DECKS[1],true,123);
 const vampire=makeUnit(state,source.defId,"player");
 const wolf=makeUnit(state,partner.defId,"player");
 const zombie=makeUnit(state,enemy.defId,"ai");
 state.players.player.bench=[vampire];state.players.ai.bench=[zombie];
 const before=wolf.power;
 fireTriggerFor(state,vampire,"onSummon");assert.equal(wolf.power,before);
 state.players.player.bench.push(wolf);
 fireTriggerFor(state,vampire,"onSummon");assert.equal(wolf.power,before+1);
 const cross=find(c=>c.type==="Spell"&&c.spell?.kind==="buffRace"&&c.spell.races?.includes("Vampire")===true&&c.spell.races?.includes("Werewolf")===true);
 const v=vampire.power,w=wolf.power,z=zombie.power;
 applyEffect(state,"player",cross.spell!);
 assert.equal(vampire.power,v+cross.spell!.buffPower!);assert.equal(wolf.power,w+cross.spell!.buffPower!);assert.equal(zombie.power,z);
 // Same native race condition in Commander; enemy race never satisfies it.
 const make=(c:CardDef,id:string,seat:"p1"|"p2")=>({id,defId:c.defId,kind:"unit" as const,ownerSeat:seat,controllerSeat:seat,enteredTurn:0,zone:"battlefield" as const,stunned:false,attackedThisTurn:false,keywords:[],combat:createFourPlayerCombatBodySnapshot(c)!});
 const src=make(source,"vamp","p1"),opponent=make(partner,"opponent","p2"),ally=make(partner,"ally","p1");
 const initial=createFourPlayerMatchState("p1");
 let match={...initial,battlefield:putFourPlayerBattlefieldObject(putFourPlayerBattlefieldObject(initial.battlefield!,src),opponent)};
 const condition=source.mechanics![0].condition!;
 assert.deepEqual(fourPlayerMechanicConditionMatches(match,src,condition),{supported:true,matches:false});
 match={...match,battlefield:putFourPlayerBattlefieldObject(match.battlefield!,ally)};
 assert.deepEqual(fourPlayerMechanicConditionMatches(match,src,condition),{supported:true,matches:true});
 const resolved=resolveFourPlayerEffect(match,"p1",cross.spell!).match;
 const power=(id:string)=>resolved.battlefield!.objects.find(o=>o.id===id)!.combat!.power;
 assert.equal(power("vamp"),src.combat.power+cross.spell!.buffPower!);
 assert.equal(power("ally"),ally.combat.power+cross.spell!.buffPower!);
 assert.equal(power("opponent"),opponent.combat.power);
});
console.log("DANCE MACABRE: 360 unique cards, 54 legal Generals, authoring and 1v1/4P race synergy verified; expansion playtest ready.");
