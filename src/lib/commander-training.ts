import { DANCE_MACABRE_CARDS, DANCE_MACABRE_BY_ID, DANCE_RACES } from '@/game/cards/dance-macabre';
import { baseCardsOnly, getCard } from '@/game/cards';
import { FOUR_PLAYER_SEATS, type FourPlayerSeat } from '@/game/four-player-general';
import { isFourPlayerSpellChainSupported } from '@/game/four-player-spell-contract';
import type { CardDef } from '@/game/types';
import { COMMANDER_ALPHA_RULES, validateCommanderDeck, type CommanderSeatIndex } from '@/lib/commander-rules';
import { createCommanderCombatEnvelope, processCommanderCombatCommand, projectCommanderCombatState, commanderSeatIndex, type CommanderCombatEnvelope, type CommanderCombatSeatInput, type CommanderCombatCommandInput } from '@/lib/commander-combat';

type CommandType = CommanderCombatCommandInput['type'];
type Candidate = { type:CommandType; payload?:Record<string,unknown>; description:string };
export type CommanderTraining = { envelope:CommanderCombatEnvelope; players:CommanderCombatSeatInput[]; seed:number; lastAction:string; botStreak:number; halted:boolean };
const BOT_LIMIT=512;
const names=['Você','Bot · Sentinela','Bot · Estrategista','Bot · Guardião'];
const starterGeneral='tide_champion';
function trainingDeck(){
  const defs=baseCardsOnly().filter(c=>c.collectible!==false && c.defId!==starterGeneral);
  const spells=['tide_erosion','tide_frostbite','tide_deny','tide_shield','tide_dispel'].filter(id=>defs.some(c=>c.defId===id&&isFourPlayerSpellChainSupported(c.spell)));
  const units=defs.filter(c=>c.type==='Unit'&&!c.isChampion&&!c.isLegend).sort((a,b)=>Number(b.region==='Tidecall')-Number(a.region==='Tidecall')||a.cost-b.cost||a.defId.localeCompare(b.defId));
  const ids=[...new Set([...spells,...units.map(c=>c.defId)])].slice(0,20);
  const cards=ids.flatMap(id=>[id,id,id]);
  const validity=validateCommanderDeck(cards,starterGeneral);
  if(!validity.ok)throw Error(validity.errors.join(' '));
  return cards;
}
/** Free in-memory playtest deck: no library ownership or economy effects. */
export function danceMacabreTrainingDeck(generalId:string):string[]{
 const general=DANCE_MACABRE_BY_ID[generalId];
 if(!general||general.type!=='Unit'||!general.isLegend)throw Error('General Dance Macabre inválido.');
 const preferred=general.race!;
 const pool=DANCE_MACABRE_CARDS.filter(c=>c.defId!==generalId&&!c.isLegend&&c.collectible!==false);
 const choose=(list:CardDef[],n:number)=>list.sort((a,b)=>a.cost-b.cost||a.defId.localeCompare(b.defId)).slice(0,n);
 const nativePool=pool.filter(c=>c.type==='Unit'&&c.race===preferred);
 const active=choose(nativePool.filter(c=>c.activatedAbilities?.length),2);
 const pact=nativePool.find(c=>c.activatedAbilities?.some(a=>["Dízimo da Noite","Marca da Alcateia","Véu da Memória","Testamento de Ossos"].some(name=>a.description.startsWith(name))));
 if(pact&&!active.some(c=>c.defId===pact.defId))active.push(pact);
 const native=[...active,...choose(nativePool.filter(c=>!active.some(a=>a.defId===c.defId)),8-active.length)];
 const allied=choose(pool.filter(c=>c.type==='Unit'&&c.race!==preferred&&c.region===general.region),4);
 const spells=choose(pool.filter(c=>c.type==='Spell'&&c.region===general.region),6);
 const relics=choose(pool.filter(c=>(c.type==='Artifact'||c.type==='Enchantment')&&c.region===general.region),2);
 const first=[...native,...allied,...spells,...relics];
 const ids=[...new Set([...first.map(c=>c.defId),...pool.filter(c=>c.region===general.region).map(c=>c.defId)])].slice(0,20);
 const deck=ids.flatMap(id=>[id,id,id]);
 const valid=validateCommanderDeck(deck,generalId);if(!valid.ok)throw Error(valid.errors.join(' '));
 return deck;
}
export async function createCommanderTraining(seed:number,danceGeneral?:string):Promise<CommanderTraining>{
  const botGenerals=DANCE_RACES.map(r=>DANCE_MACABRE_CARDS.find(c=>c.type==='Unit'&&c.isLegend&&c.race===r)!.defId);
  const players=FOUR_PLAYER_SEATS.map((_,i)=>{
   const generalDefId=danceGeneral?(i===0?danceGeneral:botGenerals[i]):starterGeneral;
   return {seat:i as CommanderSeatIndex,playerId:-(i+1),playerName:names[i],deckCards:danceGeneral?danceMacabreTrainingDeck(generalDefId):trainingDeck(),generalDefId};
  });
  const normalized=seed>>>0;
  let envelope=await createCommanderCombatEnvelope(`training-${normalized}`,0,normalized,players);
  for(let i=0;i<64;i++){
    const hand=envelope.zones.p1.hand.map(c=>getCard(c.defId));
    if(hand.some(c=>c.type==='Unit'&&c.cost<=1&&(!danceGeneral||c.activatedAbilities?.length))&&hand.some(c=>c.type==='Spell'))break;
    if(i<63)envelope=await createCommanderCombatEnvelope(`training-${normalized}`,0,(normalized+i+1)>>>0,players);
  }
  return {envelope,players,seed:normalized,lastAction:'Treinamento iniciado. Sua primeira prioridade está aberta.',botStreak:0,halted:false};
}
export function trainingRoom(state:CommanderTraining){
  const combat=projectCommanderCombatState(state.envelope,0);
  return {code:'TREINO',state:'playing',version:combat.revision,viewerSeat:0 as const,activeSeat:combat.activeSeat,round:combat.round,hostPlayerId:-1,rules:COMMANDER_ALPHA_RULES,gameState:null,engineKind:state.envelope.kind,seats:state.players.map(p=>({seat:p.seat,playerId:p.playerId,playerName:p.playerName,generalDefId:p.generalDefId,ready:true,isHost:p.seat===0,cardCount:p.deckCards.length})),combat:{...combat,mode:"normal" as const,stack:combat.stack.map(item=>({...item,actionKind:item.actionKind??null})),priorityDeadlineAt:0}};
}
function execute(state:CommanderTraining,index:CommanderSeatIndex,candidate:Candidate){
  const envelope=processCommanderCombatCommand(structuredClone(state.envelope),state.players[index].playerId,index,{commandId:`training:${state.seed}:${state.envelope.protocol.revision}:${index}`,expectedRevision:state.envelope.protocol.revision,type:candidate.type,payload:candidate.payload});
  return {...state,envelope,halted:false,lastAction:`${names[index]}: ${candidate.description}`,botStreak:index===0?0:state.botStreak+1};
}
export function trainingHumanCommand(state:CommanderTraining,type:CommandType,payload:Record<string,unknown>={}):CommanderTraining{
  if(state.envelope.match.status==='completed'||state.envelope.match.seats.p1.eliminated)throw Error('A sua participação no treino terminou.');
  if(type!=='concede'&&state.envelope.match.resolution.priority.holder!=='p1')throw Error('Aguarde sua prioridade.');
  const labels:Partial<Record<CommandType,string>>={pass_priority:'Passou a prioridade',cast_general:'Conjurou o General',play_card:'Jogou uma carta',activate_ability:'Ativou uma habilidade',declare_attacker:'Declarou um ataque',declare_blocker:'Declarou um bloqueio',end_turn:'Encerrou o turno',concede:'Concedeu o treino'};
  return execute(state,0,{type,payload,description:labels[type]||type});
}
function botCandidates(state:CommanderTraining,actor:FourPlayerSeat):Candidate[]{
  const {match,zones}=state.envelope;
  const me=match.seats[actor], idx=commanderSeatIndex(actor), stack=match.resolution.stack.items;
  const objects=match.battlefield?.objects||[];
  const mine=objects.filter(o=>o.controllerSeat===actor&&o.combat&&o.combat.health>0&&!o.stunned);
  const enemies=FOUR_PLAYER_SEATS.filter(s=>s!==actor&&!match.seats[s].eliminated);
  const ownHand=zones[actor].hand.map(c=>({card:c,def:getCard(c.defId)})).sort((a,b)=>a.def.cost-b.def.cost||a.card.instanceId.localeCompare(b.card.instanceId));
  const actions:Candidate[]=[];
  const add=(type:CommandType,payload:Record<string,unknown>|undefined,description:string)=>actions.push({type,payload,description});
  const playable=(d:CardDef)=>d.cost<=me.mana+(d.type==='Spell'?me.spellMana:0);
  if(stack.length){
    const top=stack[stack.length-1];
    if(top.controller!==actor)for(const {card,def} of ownHand){
      if(def.type==='Spell'&&def.spell?.kind==='negateSpell'&&playable(def))add('play_card',{instanceId:card.instanceId,stackTargetId:top.id},`respondeu com ${def.name}`);
    }
  } else if(match.turn.activeSeat===actor&&(match.phase==='main_1'||match.phase==='main_2')){
    for(const {card,def} of ownHand)if(def.type==='Unit'&&playable(def))add('play_card',{instanceId:card.instanceId},`jogou ${def.name}`);
    if(match.generals[actor].location==='general_zone')add('cast_general',{},'conjurou o General');
    for(const {card,def} of ownHand){
      if(def.type!=='Spell'||!def.spell||!isFourPlayerSpellChainSupported(def.spell)||!playable(def))continue;
      const effect=def.spell;
      if(['damageNexus','mill','poison'].includes(effect.kind)){for(const rival of enemies)add('play_card',{instanceId:card.instanceId,target:{kind:'player',seat:rival}},`jogou ${def.name} contra ${names[commanderSeatIndex(rival)]}`);}
      else if(['enemyUnit','allyUnit','anyUnit','anyBoard'].includes(effect.target)){
        for(const target of objects.filter(o=>effect.target==='enemyUnit'?o.controllerSeat!==actor:effect.target==='allyUnit'?o.controllerSeat===actor:true).slice(0,8))add('play_card',{instanceId:card.instanceId,target:{kind:'battlefield',objectId:target.id}},`jogou ${def.name}`);
      } else if(effect.target==='none'||effect.target==='self')add('play_card',{instanceId:card.instanceId},`jogou ${def.name}`);
    }
  } else if(match.phase==='combat'&&stack.length===0){
    const assigned=new Set(match.combat.attackers.map(a=>a.unitId));
    const blocked=new Set(match.combat.blockers.map(b=>b.attackerId));
    const blockers=new Set(match.combat.blockers.map(b=>b.unitId));
    if(match.turn.activeSeat===actor&&enemies.length){
      const order=idx===1&&enemies.includes('p1')?['p1' as FourPlayerSeat,...enemies.filter(s=>s!=='p1')]:enemies;
      const target=order[(match.combat.attackers.length+(idx===1?0:match.turn.round))%order.length];
      for(const unit of mine.filter(o=>!assigned.has(o.id)&&!o.attackedThisTurn&&(o.enteredTurn<match.turn.turn||o.keywords.includes('Haste'))))add('declare_attacker',{unitId:unit.id,defendingSeat:commanderSeatIndex(target)},`atacou ${names[commanderSeatIndex(target)]} com ${getCard(unit.defId).name}`);
    } else {
      const incoming=match.combat.attackers.filter(a=>a.defendingSeat===actor&&!blocked.has(a.unitId));
      for(const attack of incoming)for(const unit of mine.filter(o=>!blockers.has(o.id)))add('declare_blocker',{unitId:unit.id,attackerId:attack.unitId},`bloqueou com ${getCard(unit.defId).name}`);
    }
  }
  add('pass_priority',{},'passou a prioridade');
  return actions;
}
export function trainingBotStep(state:CommanderTraining):CommanderTraining{
  if(state.halted||state.envelope.match.status==='completed')return state;
  const actor=state.envelope.match.resolution.priority.holder;
  if(actor==='p1')return state;
  if(state.botStreak>=BOT_LIMIT)return {...state,halted:true,lastAction:'Treino pausado por segurança após muitas ações consecutivas. Reinicie para continuar.'};
  const index=commanderSeatIndex(actor);
  for(const candidate of botCandidates(state,actor)){
    try{return execute(state,index,candidate);}catch{ /* rejected candidates never commit or consume cards/mana */ }
  }
  return {...state,halted:true,lastAction:'Treino pausado: o motor recusou o avanço automático. Reinicie o treino.'};
}
