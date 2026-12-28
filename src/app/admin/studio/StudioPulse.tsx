"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Pulse = { generatedAt: string; players: { total: number }; activity: { dau: number }; gameplay: { pvpFinished24h: number; queueNow: number }; economy: { transactions24h: number } };
const number = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value.toLocaleString("pt-BR") : "—";
export function StudioPulse({ role }: { role?: string | null }) {
  const [data,setData] = useState<Pulse|null>(null);
  const [state,setState] = useState<"loading"|"ready"|"error">("loading");
  const [request,setRequest] = useState(0);
  useEffect(()=>{
    if(role!=="admin") return;
    const controller = new AbortController();
    fetch("/api/admin/metrics/overview", {credentials:"include",cache:"no-store",signal:controller.signal})
      .then(async response=>{const result = await response.json(); if(!response.ok||!result.ok) throw new Error("Metrics unavailable"); if(!controller.signal.aborted){setData(result);setState("ready");}})
      .catch(()=>{if(!controller.signal.aborted){setData(null);setState("error");}});
    return ()=>controller.abort();
  },[role,request]);
  if(role!=="admin") return null;
  const cells = [{ label:"Jogadores cadastrados",value:data?.players?.total },{ label:"Ativos em 24h",value:data?.activity?.dau },{ label:"PvP concluídos em 24h",value:data?.gameplay?.pvpFinished24h },{ label:"Fila matchmaking",value:data?.gameplay?.queueNow },{ label:"Transações em 24h",value:data?.economy?.transactions24h }];
  return <section className="studio-pulse" aria-label="Indicadores operacionais"><div className="studio-pulse-heading"><div><span className="studio-kicker">Indicadores reais · somente leitura</span><h2>Pulso do FORGED</h2></div><div className="studio-pulse-actions"><span className={`studio-pill ${state==="ready"?"live":state==="error"?"warn":""}`} role="status">{state==="ready"?"● Dados carregados":state==="loading"?"Consultando…":"Dados indisponíveis"}</span><button className="btn-ghost text-xs" onClick={()=>{setState("loading");setData(null);setRequest(x=>x+1);}} disabled={state==="loading"}>↻ Atualizar</button><Link className="btn-ghost text-xs" href="/admin/studio/command-center">Relatório completo →</Link></div></div><div className="studio-pulse-grid">{cells.map(cell=><article className="studio-metric" key={cell.label}><span className="studio-metric-label">{cell.label}</span><strong className="studio-metric-value" aria-label={cell.label}>{number(cell.value)}</strong></article>)}</div>{state==="error"&&<p className="studio-pulse-note" role="alert">A fonte de métricas não respondeu. Nenhuma estimativa foi apresentada.</p>}{state==="ready"&&data?.generatedAt&&<p className="studio-pulse-note">Atualizado em {new Date(data.generatedAt).toLocaleString("pt-BR")}</p>}</section>;
}
