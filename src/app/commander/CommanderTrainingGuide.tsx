"use client";

import { useState } from "react";

export type TrainingMilestone = "pass_priority"|"play_card"|"cast_general"|"declare_attacker"|"declare_blocker"|"activate_ability"|"reaction";

const phases = [
  {id:"beginning",name:"1 · Início",detail:"Seu turno começa com a mana renovada e o saque normal, exceto o primeiro turno do jogador inicial. Passe a prioridade para avançar."},
  {id:"main_1",name:"2 · Principal I",detail:"Use mana para conjurar unidades, permanentes, feitiços e seu General. Em seguida, passe a prioridade para ir ao combate."},
  {id:"combat",name:"3 · Combate",detail:"Clique em uma unidade elegível e depois no Nexus de um rival. Você pode distribuir unidades entre os três oponentes. Em defesa, escolha um bloqueador e o atacante que vem contra você."},
  {id:"main_2",name:"4 · Principal II",detail:"Depois do combate, você pode usar o que restou da mana para jogar outras cartas e habilidades."},
  {id:"ending",name:"5 · Encerramento",detail:"As ações finais e os efeitos de fim de turno são resolvidos; o próximo jogador vivo assume o turno."},
] as const;

const goals: {id:TrainingMilestone;label:string}[]=[
  {id:"pass_priority",label:"Passar prioridade"},
  {id:"play_card",label:"Jogar uma carta"},
  {id:"cast_general",label:"Conjurar General"},
  {id:"declare_attacker",label:"Atacar"},
  {id:"declare_blocker",label:"Bloquear"},
  {id:"reaction",label:"Responder à pilha"},
  {id:"activate_ability",label:"Ativar habilidade"},
];

export default function CommanderTrainingGuide({
  phase,activeSeat,prioritySeat,stackDepth,hasAttackers,hasBlockers,pendingTarget,availableCards,
  complete,winnerSeat,humanEliminated,botName,lastAction,milestones,enabled,onToggle,onRestart,onExit,onContinue,
}:{
  phase:string;activeSeat:number;prioritySeat:number;stackDepth:number;hasAttackers:boolean;hasBlockers:boolean;
  pendingTarget:boolean;availableCards:boolean;complete:boolean;winnerSeat:number|null;humanEliminated:boolean;
  botName:string;lastAction:string;milestones:readonly TrainingMilestone[];enabled:boolean;
  onToggle:()=>void;onRestart:()=>void;onExit:()=>void;onContinue?:()=>void;
}){
  const [details,setDetails]=useState(false);
  const current=phases.find(p=>p.id===phase)??phases[0];
  const myTurn=activeSeat===0, myPriority=prioritySeat===0;
  let title:string=current.name;
  let instruction:string=current.detail;
  if(complete){
    title=winnerSeat===0?"Vitória!":"Fim da partida";
    instruction=winnerSeat===0?"Você foi o último jogador vivo. Treine novamente quando quiser.":"O último jogador vivo venceu. Reinicie para tentar outra estratégia.";
  }else if(humanEliminated){
    title="Você foi eliminado";instruction="Você pode observar os bots até o final ou recomeçar a partida.";
  }else if(pendingTarget){
    title="Escolha o alvo";instruction="A carta ou habilidade precisa de um alvo. Use as opções legais indicadas na mesa ou no painel Alvo da carta.";
  }else if(!myPriority){
    title="Aguardando "+botName;instruction="A prioridade circula entre os jogadores vivos. Os bots tomam suas decisões automaticamente; você volta a agir quando chegar sua vez.";
  }else if(stackDepth>0){
    title="Janela de reação";instruction="A pilha resolve do topo para a base. Jogue uma reação permitida, escolha seu alvo quando necessário, ou passe. Quando todos passam, o item do topo resolve.";
  }else if(phase==="combat"&&myTurn){
    title="Declare seus ataques";instruction=hasAttackers?"Selecione uma unidade disponível e o Nexus de um rival. Repita com outras unidades, inclusive contra rivais diferentes; então passe.":"Não há unidade elegível. Unidades que chegaram neste turno esperam, salvo Haste. Passe para avançar.";
  }else if(phase==="combat"&&!myTurn){
    title="Defenda seu Nexus";instruction=hasBlockers?"Escolha seu bloqueador e um atacante dirigido a você. Nesta versão, cada atacante recebe apenas um bloqueador. Depois, passe.":"Se ninguém está atacando você ou você não tem bloqueador legal, passe a prioridade.";
  }else if((phase==="main_1"||phase==="main_2")&&myTurn){
    instruction=availableCards?"Clique em uma carta habilitada na mão. Observe custo, tipo e alvo; a ação entra na pilha. Quando quiser mudar de fase, clique em Passar prioridade.":"Você não tem carta jogável neste momento. Confira a mana e as opções do General; passe para continuar.";
  }else if(!myTurn){
    instruction="É o turno de outro jogador. Você recebeu prioridade para reagir, quando a regra permitir, ou passar para o próximo.";
  }
  return <section className="commander-training-guide" data-commander-training-guide data-tutorial-phase={phase}>
    <div className="commander-training-head">
      <div className="commander-training-copy">
        <span className="commander-training-tag">Academia do Nexus · treino privado</span>
        {enabled?<><strong>{title}</strong><p aria-live="polite">{instruction}</p></>:<p>Modo livre · pratique contra três bots sem pressão.</p>}
      </div>
      <div className="commander-training-actions">
        {enabled&&<button type="button" className="btn-ghost" aria-expanded={details} onClick={()=>setDetails(v=>!v)}>{details?"Fechar guia":"Guia de fases"}</button>}
        <button type="button" className="btn-ghost" onClick={onToggle}>{enabled?"Ocultar tutorial":"Exibir tutorial"}</button>
        {onContinue&&<button type="button" className="btn-ghost" onClick={onContinue}>Continuar bots</button>}
        <button type="button" className="btn-ghost" onClick={onRestart}>Reiniciar</button>
        <button type="button" className="btn-ghost" onClick={onExit}>Sair do treino</button>
      </div>
    </div>
    {lastAction&&<p className="commander-training-log" role="status"><span>Última ação</span> {lastAction}</p>}
    {enabled&&details&&<div className="commander-training-details">
      <div className="commander-training-phases">{phases.map(p=><article key={p.id} data-phase-current={p.id===phase} aria-current={p.id===phase?"step":undefined}><b>{p.name}</b><p>{p.detail}</p></article>)}</div>
      <div className="commander-training-rules">
        <article><b>Objetivo</b><p>Comece com 30 de Nexus, 5 cartas, deck de 60 e um General separado. O último sobrevivente vence.</p></article>
        <article><b>Mana e cartas</b><p>Leia o custo e o efeito da carta na tooltip. Unidades usam mana normal; alguns feitiços usam também mana de magia acumulada. O General tem custo e pode voltar à zona de comando.</p></article>
        <article><b>Prioridade e pilha</b><p>O jogador com prioridade age ou passa. Todos passam para resolver o topo da pilha ou avançar a fase. Uma reação válida pode responder a uma carta anterior.</p></article>
        <article><b>Combate dividido</b><p>Um atacante escolhe um único rival; várias unidades podem atacar jogadores diferentes. O defensor bloqueia apenas aquilo que o ataca; o dano sem bloqueio atinge o Nexus.</p></article>
      </div>
      <div className="commander-training-objectives"><b>Aprenda na prática · {goals.filter(g=>milestones.includes(g.id)).length}/{goals.length}</b><ul>{goals.map(g=><li key={g.id} data-done={milestones.includes(g.id)}>{milestones.includes(g.id)?"✓":"○"} {g.label}</li>)}</ul></div>
      <p className="text-xs text-slate-400">Treino local: cartas de prática, sem alterar sua coleção, saldo, ranking ou histórico multiplayer.</p>
    </div>}
  </section>;
}
