import type { CardDef, CardEffect, CardMechanic, Keyword, MechanicCondition, Race, Rarity, Region, TriggerWhen } from "../../types";
import type { ActivatedAbility, ActivatedAbilityCost } from "../../activated-ability-types";
import { HOUSE_NAMES, ALLIANCE_NAMES } from "./names";

export const DANCE_MACABRE_COLLECTION = {
  key: "dance-macabre", code: "DMC", name: "Dance Macabre",
  symbol: "/art/collections/dance-macabre-symbol.svg",
  description: "Quando o eclipse rubro desperta os mortos, quatro povos unem suas forças em uma valsa de sangue, lua, almas e ossos.",
} as const;
export const DANCE_RACES = ["Vampire","Werewolf","Ghost","Zombie"] as const;
type People = typeof DANCE_RACES[number];
const houses: Record<People,{name:string;plural:string;regions:[Region,Region];emoji:string;traits:[Keyword,Keyword,Keyword];signature:CardEffect;story:string}> = {
 Vampire:{name:"Vampiro",plural:"Vampiros",regions:["Voidborn","Emberhold"],emoji:"🦇",traits:["Lifesteal","Fearsome","QuickAttack"],signature:{kind:"healNexus",amount:2,target:"none"},story:"O Solar Rubro troca sangue e proteção por alianças seladas sob a lua."},
 Werewolf:{name:"Lobisomem",plural:"Lobisomens",regions:["Florestia","Ironwood"],emoji:"🐺",traits:["Challenger","Overwhelm","Regeneration"],signature:{kind:"buffSelf",amount:0,target:"self",buffPower:1,buffHealth:1},story:"A Matilha da Lua Partida protege quem aceita compartilhar a caça."},
 Ghost:{name:"Fantasma",plural:"Fantasmas",regions:["Tidecall","Tempestade"],emoji:"👻",traits:["Elusive","Barrier","Reach"],signature:{kind:"draw",amount:1,target:"none"},story:"O Coro do Véu recolhe lembranças e ensina os vivos a conjurar entre mundos."},
 Zombie:{name:"Zumbi",plural:"Zumbis",regions:["Ironwood","Voidborn"],emoji:"🪦",traits:["Tough","Fearsome","Regeneration"],signature:{kind:"selfMill",amount:1,target:"none"},story:"A Legião Insepulta ergue-se para cumprir pactos que a morte não conseguiu apagar."},
};
export const DANCE_ALLIANCES: readonly [People,People][] = [
 ["Vampire","Werewolf"],["Vampire","Ghost"],["Vampire","Zombie"],
 ["Werewolf","Ghost"],["Werewolf","Zombie"],["Ghost","Zombie"],
];
const effect=(kind:CardEffect["kind"],amount=0,target:CardEffect["target"]="none"):CardEffect=>({kind,amount,target});
const buff=(races:People[],p:number,h:number):CardEffect=>({kind:"buffRace",amount:0,target:"none",races,buffPower:p,buffHealth:h});
const self=(p:number,h:number):CardEffect=>({kind:"buffSelf",amount:0,target:"self",buffPower:p,buffHealth:h});
const chain=(a:CardEffect,b:CardEffect):CardEffect=>({...a,also:b});
const ally=(race:People,min=1):MechanicCondition=>({kind:"allyRace",race,min});
const cast=(amount:number):MechanicCondition=>({kind:"spellsCastAtLeast",amount});
const both=(...children:MechanicCondition[]):MechanicCondition=>({kind:"and",children});
const tribute: Record<People,CardEffect>={Vampire:effect("healNexus",2),Werewolf:buff(["Werewolf"],1,0),Ghost:effect("draw",1),Zombie:effect("selfMill",1)};
const words:Partial<Record<Keyword,string>>={Lifesteal:"Vampírico",Fearsome:"Assustador",QuickAttack:"Ataque Rápido",Challenger:"Desafiador",Overwhelm:"Atropelar",Regeneration:"Regeneração",Elusive:"Evasivo",Barrier:"Barreira",Reach:"Alcance",Tough:"Resistente",Haste:"Ímpeto"};
const triggerText:Partial<Record<TriggerWhen,string>>={onSummon:"Ao ser invocada",onStrike:"Ao golpear",onNexusStrike:"Ao atingir o Nexus",onRoundStart:"No início da rodada",onAttack:"Ao atacar",onBlock:"Ao bloquear",onAllyDeath:"Quando uma unidade aliada morre",onDeath:"Ao morrer"};
const signed=(n:number)=>n>=0?"+"+n:String(n);
function conditionText(c:MechanicCondition):string{
 if(c.kind==="allyRace")return `controlar ${c.min}+ ${houses[c.race as People].plural}`;
 if(c.kind==="spellsCastAtLeast")return `tiver conjurado ${c.amount}+ feitiços na partida`;
 if(c.kind==="and")return c.children.map(conditionText).join(" e ");
 if(c.kind==="selfDamaged")return "esta unidade estiver ferida";
 return "a condição for satisfeita";
}
function effectText(e:CardEffect):string{
 const n=e.amount;let s:string;
 switch(e.kind){
 case "buffRace":s=`${(e.races??[e.race!]).map(r=>houses[r as People].plural).join(" e ")} aliados recebem ${signed(e.buffPower??0)}/${signed(e.buffHealth??0)}`;break;
 case "buffSelf":s=`esta unidade recebe ${signed(e.buffPower??0)}/${signed(e.buffHealth??0)}`;break;
 case "buffUnit":s=`uma unidade aliada escolhida recebe ${signed(e.buffPower??0)}/${signed(e.buffHealth??0)}`;break;
 case "damageUnit":s=`cause ${n} de dano a uma unidade inimiga escolhida`;break;
 case "damageNexus":s=`cause ${n} de dano ao Nexus inimigo`;break;
 case "healNexus":s=`cure ${n} do seu Nexus`;break;
 case "healUnit":s=`cure ${n} de uma unidade aliada escolhida`;break;
 case "draw":s=`compre ${n} carta(s)`;break;
 case "selfMill":s=`envie ${n} carta(s) do topo do seu deck ao Cemitério`;break;
 case "stun":s="atordoe uma unidade inimiga escolhida";break;
 case "recall":s="devolva uma unidade inimiga escolhida à mão";break;
 case "grantBarrier":s=e.target==="self"?"esta unidade recebe Barreira":"conceda Barreira a uma unidade aliada escolhida";break;
 case "grantKeyword":s=`conceda ${words[e.keyword!]??e.keyword} a uma unidade aliada escolhida`;break;
 case "damagePermanent":s=`cause ${n} de dano a uma estrutura inimiga escolhida`;break;
 case "banishGraveyardCard":s="bana uma carta escolhida do Cemitério inimigo";break;
 case "returnGraveyardToHand":s="devolva uma carta escolhida do seu Cemitério à mão";break;
 case "reanimateUnit":s="reanime uma unidade escolhida do seu Cemitério";break;
 case "aoeEnemy":s=`cause ${n} de dano a todas as unidades inimigas`;break;
 default:throw new Error("Untranslated effect "+e.kind);
 }
 return s+(e.also?"; depois "+effectText(e.also):"");
}
const slug=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
const names=(s:string,n:number)=>{const list=s.split("|");if(list.length!==n)throw new Error(`Expected ${n} names, got ${list.length}`);return list;};
function identity(regions:Region[]):Pick<CardDef,"region"|"regions"|"regionalPerk">{
 const only=[...new Set(regions)];
 return only.length===1?{region:only[0]}:{region:only[0],regions:only as CardDef["regions"],regionalPerk:"convergence"};
}
function common(name:string,race:People,rarity:Rarity,cost:number,regions:Region[],description:string):Pick<CardDef,"defId"|"name"|"region"|"regions"|"regionalPerk"|"cost"|"rarity"|"emoji"|"description"|"flavor"|"collectible">{
 return {defId:"dmc_"+slug(name),name,...identity(regions),rarity,cost,emoji:houses[race].emoji,description,flavor:houses[race].story,collectible:true};
}
// Curated playtest activations only; use the existing 1v1/Commander action
// contract. Legacy triggers, IDs, rarity, stats and deck legality are preserved.
type Activation = { title:string; cost:ActivatedAbilityCost; effect:CardEffect };
const tap=(mana:number):ActivatedAbilityCost=>({mana,exhaustSelf:true});
const DANCE_ACTIVATIONS:Record<string,Activation>={
 // Four opt-in pacts, paid once per round. Shared identity, no global race rule.
 dmc_cobrador_de_sangue:{title:"Dízimo da Noite",cost:tap(3),effect:chain(effect("damageUnit",2,"enemyUnit"),effect("healNexus",1))},
 dmc_nerath_duque_do_eclipse:{title:"Dízimo da Noite",cost:tap(4),effect:chain(effect("damageUnit",2,"enemyUnit"),effect("healNexus",2))},
 dmc_guardiao_das_tocas:{title:"Marca da Alcateia",cost:tap(3),effect:chain(effect("damageUnit",1,"enemyUnit"),buff(["Werewolf"],1,0))},
 dmc_lunara_mae_da_lua_partida:{title:"Marca da Alcateia",cost:tap(4),effect:chain(effect("damageUnit",2,"enemyUnit"),buff(["Werewolf"],1,0))},
 dmc_guardiao_da_nevoa:{title:"Véu da Memória",cost:tap(3),effect:chain(effect("grantBarrier",0,"allyUnit"),effect("draw",1))},
 dmc_noctel_barqueiro_das_almas:{title:"Véu da Memória",cost:tap(4),effect:chain(effect("grantBarrier",0,"allyUnit"),effect("draw",1))},
 dmc_soldado_da_cripta:{title:"Testamento de Ossos",cost:{mana:2,sacrificeSelf:true},effect:chain(effect("selfMill",1),buff(["Zombie"],0,1))},
 dmc_zelka_senhora_das_costuras:{title:"Testamento de Ossos",cost:tap(3),effect:chain(effect("selfMill",1),buff(["Zombie"],0,1))},

 dmc_acolito_da_taca_rubra:{title:"Oferenda Rubra",cost:tap(2),effect:effect("healNexus",2)},
 dmc_espiao_do_solar_nevado:{title:"Segredo do Solar",cost:{mana:2,nexusHealth:2},effect:effect("draw",1)},
 dmc_filhote_da_lua_partida:{title:"Uivo da Matilha",cost:tap(2),effect:buff(["Werewolf"],1,0)},
 dmc_rastreadora_do_breu:{title:"Garra do Breu",cost:tap(2),effect:effect("damageUnit",2,"enemyUnit")},
 dmc_sussurro_do_corredor:{title:"Eco Perdido",cost:tap(2),effect:effect("draw",1)},
 dmc_lanterna_errante:{title:"Luz do Véu",cost:{mana:2},effect:effect("grantBarrier",0,"allyUnit")},
 dmc_caminhante_da_lama:{title:"Último Passo",cost:{mana:1,sacrificeSelf:true},effect:chain(effect("selfMill",1),effect("draw",1))},
 dmc_coveiro_sem_nome:{title:"Abrir a Cova",cost:tap(2),effect:effect("selfMill",2)},
 dmc_vespera_rainha_do_calice:{title:"Banquete Carmesim",cost:tap(3),effect:chain(effect("damageNexus",2),effect("healNexus",2))},
 dmc_gravok_alfa_das_sete_garras:{title:"Chamado do Alfa",cost:tap(3),effect:buff(["Werewolf","Vampire"],1,1)},
 dmc_auralis_rainha_do_veu:{title:"Memórias do Além",cost:tap(4),effect:effect("draw",2)},
 dmc_morthan_rei_do_ossario:{title:"Marcha do Ossário",cost:tap(3),effect:chain(buff(["Zombie"],1,1),effect("selfMill",1))},
 dmc_varkel_alfa_do_calice:{title:"Pacto da Presa Rubra",cost:tap(3),effect:buff(["Vampire","Werewolf"],1,1)},
 dmc_velmora_dama_do_veu_rubro:{title:"Sangue e Memória",cost:{mana:3,nexusHealth:2},effect:effect("draw",2)},
 dmc_malgor_regente_insepulto:{title:"Pacto Insepulto",cost:tap(3),effect:chain(buff(["Vampire","Zombie"],1,1),effect("healNexus",1))},
 dmc_orrak_alfa_das_almas:{title:"Guarda Espectral",cost:tap(3),effect:chain(effect("grantBarrier",0,"allyUnit"),buff(["Werewolf","Ghost"],1,0))},
 dmc_ragnar_alfa_insepulto:{title:"Garras do Ossário",cost:tap(4),effect:chain(effect("damageUnit",3,"enemyUnit"),buff(["Werewolf","Zombie"],1,0))},
 dmc_eldra_rainha_da_procissao:{title:"Coro do Sepulcro",cost:tap(3),effect:chain(effect("selfMill",2),effect("draw",1))},
};
function withActivation(card:CardDef):CardDef{
 const activation=DANCE_ACTIVATIONS[card.defId];if(!activation)return card;
 const {title,cost,effect:payload}=activation;
 const costs=[cost.mana?cost.mana+" Mana":null,cost.nexusHealth?cost.nexusHealth+" PV do Nexus":null,cost.exhaustSelf?"Exaurir":null,cost.sacrificeSelf?"Sacrificar esta unidade":null].filter(Boolean).join(", ");
 const rules=effectText(payload);
 const ability:ActivatedAbility={description:title+" — "+rules+".",cost,effect:payload,maxUsesPerRound:1};
 const reminder=" Ativada — "+costs+": "+rules+".";
 // Studio's printed-text contract caps descriptions at 300 characters. Keep
 // all previous trigger text intact; the full activated rules always appear
 // in the dedicated ability details and battlefield controls.
 const desc=card.description+reminder;
 const compact=card.description+" Ativada — "+title+"." ;
 return {...card,description:desc.length<=300?desc:compact.length<=300?compact:card.description+" Ativada.",activatedAbilities:[ability]};
}
function mechanic(key:string,trigger:TriggerWhen,condition:MechanicCondition,effect:CardEffect):CardMechanic{return {key,trigger,condition,effect};}
function unit(name:string,race:People,regions:Region[],i:number,legend:boolean,partner:People,dual=false,allianceSlot?:number):CardDef{
 // 27 regular slots follow a nine-role curve, then nine legendary generals.
 const k=i%9,tier=Math.floor(i/9),cost=legend?5+k%4:1+k%4+tier;
 const rarity:Rarity=legend?"Legend":allianceSlot!==undefined?(allianceSlot<4?"Common":allianceSlot<6?"Rare":"Epic"):(i<15?"Common":i<24?"Rare":"Epic");
 const p=Math.max(1,cost-(k%3===0?1:2)),h=Math.max(2,cost+(k%3===1?1:0));
 const m:CardMechanic[]=[];
 const traits:Keyword[]=[];
 const partnerBuff=buff([partner],k%2===0?1:0,k%2===0?0:1);
 const together=buff([race,partner],1,legend?1:0);
 switch(k){
 case 0: traits.push(houses[race].traits[0]);m.push(mechanic("night_pact","onSummon",ally(partner),partnerBuff));break;
 case 1: m.push(mechanic("spell_echo","onSummon",cast(2+tier),tribute[race]));break;
 case 2: traits.push(houses[race].traits[1]);m.push(mechanic("night_guard","onBlock",ally(partner),self(0,1)));break;
 case 3: m.push(mechanic("mourning","onAllyDeath",ally(partner),effect("healNexus",1)));break;
 case 4: m.push(mechanic("covenant","onSummon",ally(partner,1),together));break;
 case 5: traits.push(houses[race].traits[2]);m.push(mechanic("pursuit","onNexusStrike",cast(2+tier),effect("damageNexus",1)));break;
 case 6: m.push(mechanic("midnight","onRoundStart",both(ally(partner),cast(3+tier)),partnerBuff));break;
 case 7: m.push(mechanic("last_dance","onDeath",ally(partner),effect(race==="Ghost"?"draw":race==="Zombie"?"selfMill":"healNexus",1)));break;
 case 8: traits.push(houses[race].traits[0]);m.push(mechanic("twilight","onAttack",ally(partner),self(1,0)));break;
 }
 if(legend){
   // A general must reward a partner before granting its strongest synergy.
   const condition=both(ally(partner,dual?2:1),cast(2+k%3));
   m.push(mechanic("grand_valse",k===3||k===6?"onSummon":k===1||k===5?"onNexusStrike":"onRoundStart",condition,k%3===0?together:k%3===1?chain(tribute[race],partnerBuff):self(1,1)));
 }
 // A dual-tribe creature cannot meet its own cross-tribe prerequisite.
 if(dual)for(const entry of m){const adjust=(c:MechanicCondition):MechanicCondition=>c.kind==="allyRace"&&c.race===partner?{...c,min:Math.max(2,c.min)}:c.kind==="and"?{...c,children:c.children.map(adjust)}:c;entry.condition=adjust(entry.condition!);}
 const desc=[...traits.map(x=>words[x]??x),...m.map(x=>`${triggerText[x.trigger]}, se ${conditionText(x.condition!)}, ${effectText(x.effect)}`)].join(". ")+ ".";
 const result:CardDef={...common(name,race,rarity,cost,regions,desc),type:"Unit",race,classes:[legend?"general":"nightborn"],power:p+(legend?1:0),health:h+(legend?1:0),keywords:traits,mechanics:m,...(legend?{isLegend:true}:{}),...(dual?{secondaryRaces:[partner]}:{})};
 return withActivation(result);
}
function spell(name:string,race:People,regions:Region[],i:number,partner:People,pair=false):CardDef{
 const b=buff(pair?[race,partner]:[partner],1,i%3===0?1:0);
 const pool:{cost:number;e:CardEffect;speed?:CardDef["speed"]}[]=[
 {cost:1,e:effect(race==="Zombie"?"selfMill":"healNexus",2)},
 {cost:2,e:effect("damageUnit",2,"enemyUnit"),speed:"Fast"},
 {cost:3,e:b},
 {cost:2,e:effect("grantBarrier",0,"allyUnit"),speed:"Burst"},
 {cost:3,e:chain(tribute[race],effect("healNexus",1))},
 {cost:4,e:chain(effect("damageUnit",3,"enemyUnit"),buff([partner],0,1))},
 {cost:3,e:effect("recall",0,"enemyUnit"),speed:"Fast"},
 {cost:2,e:{kind:"buffUnit",amount:0,target:"allyUnit",buffPower:1,buffHealth:2}},
 {cost:3,e:chain(effect("healUnit",3,"allyUnit"),buff([partner],1,0))},
 {cost:3,e:chain(effect("selfMill",1),effect("draw",1))},
 {cost:4,e:chain(effect("stun",0,"enemyUnit"),buff([partner],1,0))},
 {cost:4,e:effect("damagePermanent",4,"enemyPermanent")},
 {cost:5,e:chain(buff([race,partner],1,1),tribute[race])},
 {cost:2,e:effect("returnGraveyardToHand",0,"allyGraveyardCard")},
 {cost:6,e:effect("reanimateUnit",0,"allyGraveyardUnit")},
 {cost:2,e:effect("banishGraveyardCard",0,"enemyGraveyardCard")},
 {cost:6,e:chain(effect("aoeEnemy",2),buff([race,partner],1,0))},
 {cost:7,e:chain(buff([race,partner],2,1),effect("healNexus",3))},
 ];
 // Alliance spells are all cooperative and deliberately draw from different
 // interaction windows. Each uses one target at most; secondary effects are global.
 const allies= [
 {cost:3,e:chain(buff([race,partner],1,0),tribute[race])},
 {cost:4,e:chain(effect("damageUnit",3,"enemyUnit"),buff([race,partner],0,1))},
 {cost:3,e:chain(effect("selfMill",1),effect("draw",1))},
 {cost:4,e:chain(effect("grantBarrier",0,"allyUnit"),buff([race,partner],0,1))},
 {cost:5,e:chain(buff([race,partner],1,1),tribute[partner])},
 {cost:6,e:chain(effect("reanimateUnit",0,"allyGraveyardUnit"),effect("healNexus",2))},
 {cost:7,e:chain(buff([race,partner],2,1),effect("draw",1))},
 ];
 const slot=pair?allies[i]:pool[i];
 const rarity:Rarity=i<(pair?3:10)?"Common":i<(pair?6:15)?"Rare":"Epic";
 const speed="speed" in slot && (slot.speed==="Fast"||slot.speed==="Burst")?slot.speed:undefined;
 return {...common(name,race,rarity,slot.cost,regions,effectText(slot.e)+"."),
 type:"Spell",spell:slot.e,...(speed?{speed}:{}),strategicRole:i%3===0?"engine":"utility"};
}
function houseRelic(name:string,race:People,partner:People,regions:Region[],i:number):CardDef{
 if(i===5)return {...common(name,race,"Epic",3,regions,`A unidade equipada recebe +1/+1 e ${words[houses[race].traits[0]]}.`),type:"Equipment",equipment:{buffPower:1,buffHealth:1,keywords:[houses[race].traits[0]]}};
 const e=buff(i<2?[partner]:[race,partner],i%2===0?1:0,i%2===0?0:1);
 const aura={buffPower:e.buffPower!,buffHealth:e.buffHealth!,races:e.races!};
 return {...common(name,race,i<2?"Rare":"Epic",i<2?3:4,regions,"Enquanto permanecer em campo, "+effectText(e)+" (aura contínua)."),type:i<3?"Artifact":"Enchantment",maxHealth:3+i%2,aura};
}
function allianceRelic(name:string,race:People,partner:People,regions:Region[],i:number):CardDef{
 const e=buff([race,partner],i===0?1:0,i===0?0:1);
 return {...common(name,race,"Epic",4,regions,"Enquanto estiver em campo, "+effectText(e)+" (aura contínua)."),type:i===0?"Artifact":"Enchantment",maxHealth:4,aura:{buffPower:e.buffPower!,buffHealth:e.buffHealth!,races:e.races!}};
}
function sentinel(name:string,race:People,partner:People,regions:Region[]):CardDef{
 const powers=[{cost:1,e:tribute[race]},{cost:-2,e:buff([race,partner],1,1)},{cost:-5,e:chain(buff([race,partner],2,1),tribute[partner])}];
 return {...common(name,race,"Legend",6,regions,"Sentinela de duas linhagens. Três habilidades de lealdade voltadas à união das raças."),type:"Sentinela",sentinela:{startingLoyalty:4,abilities:powers.map(({cost,e})=>({cost,description:effectText(e)+".",effect:e}))}};
}
function makeCollection():CardDef[]{
 const out:CardDef[]=[];
 for(const race of DANCE_RACES){
 const others=DANCE_RACES.filter(x=>x!==race),h=houses[race],n=HOUSE_NAMES[race];
 names(n.units,36).forEach((name,i)=>out.push(unit(name,race,[h.regions[i%2]],i,i>=27,others[i%3])));
 names(n.spells,18).forEach((name,i)=>out.push(spell(name,race,[h.regions[i%2]],i,others[i%3])));
 names(n.relics,6).forEach((name,i)=>out.push(houseRelic(name,race,others[i%3],[h.regions[i%2]],i)));
 }
 DANCE_ALLIANCES.forEach(([a,b],j)=>{
 const n=names(ALLIANCE_NAMES[j],20),regions=[houses[a].regions[0],houses[b].regions[0]];
 for(let i=0;i<10;i++){const race=i%2===0?a:b,partner=race===a?b:a;out.push(unit(n[i],race,regions,i>=7?27+i-7:i+9,i>=7,partner,i===2||i===6||i===9,i));}
 for(let i=0;i<7;i++)out.push(spell(n[10+i],a,regions,i,b,true));
 out.push(allianceRelic(n[17],a,b,regions,0),allianceRelic(n[18],a,b,regions,1),sentinel(n[19],a,b,regions));
 });
 return out;
}
/** Playtest expansion. Separate identity; no inclusion in immutable Vanilla or Ranked decks. */
export const DANCE_MACABRE_CARDS=makeCollection();
export const DANCE_MACABRE_BY_ID=Object.fromEntries(DANCE_MACABRE_CARDS.map(card=>[card.defId,card]));
