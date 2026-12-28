"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { StudioBreadcrumb, StudioCommandPalette } from "../StudioChrome";

type AuditRow = {id:number; action:string; resource:string; resourceId:number|null; actor:string; createdAt:string};
export default function AuditClient() {
  const [rows,setRows]=useState<AuditRow[]>([]), [status,setStatus]=useState<"loading"|"ready"|"error">("loading"),[query,setQuery]=useState(""),[request,setRequest]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/admin/studio/audit?limit=150",{credentials:"include",cache:"no-store",signal:controller.signal})
      .then(async response=>{const data=await response.json();if(!response.ok||!data.ok)throw new Error("Unavailable");if(!controller.signal.aborted){setRows(Array.isArray(data.rows)?data.rows:[]);setStatus("ready");}})
      .catch(()=>{if(!controller.signal.aborted){setRows([]);setStatus("error");}});
    return()=>controller.abort();
  },[request]);
  const visible=useMemo(()=>rows.filter(row=>`${row.action} ${row.resource} ${row.actor} ${row.resourceId??""}`.toLowerCase().includes(query.trim().toLowerCase())),[rows,query]);
  return <div className="studio-shell"><header className="studio-topbar"><div className="studio-topbar-inner flex flex-wrap items-center justify-between gap-3"><div><p className="studio-kicker">FORGED // Segurança e governança</p><h1 className="studio-title">Auditoria administrativa</h1></div><div className="studio-header-actions"><StudioCommandPalette role="admin"/><Link href="/admin/studio" className="btn-ghost text-xs">Central</Link></div></div></header><main className="studio-audit-main"><StudioBreadcrumb section="Segurança" current="Auditoria"/><section className="studio-hero"><p className="studio-kicker">Somente leitura</p><h2>Trilha de alterações</h2><p>Consulte os 150 registros mais recentes. A tela não altera nem apaga registros, e não exibe payloads, credenciais ou configurações sensíveis.</p></section><div className="studio-directory-heading"><label className="studio-directory-search"><span>Buscar registro</span><input className="studio-input" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ação, operador ou recurso…"/></label><button className="btn-ghost text-xs" disabled={status==="loading"} onClick={()=>{setRows([]);setStatus("loading");setRequest(n=>n+1);}}>↻ Atualizar</button></div>{status==="loading"?<div className="studio-empty" role="status">Carregando auditoria…</div>:status==="error"?<div className="studio-empty" role="alert">Auditoria indisponível. Atualize para tentar novamente.</div>:<><p className="text-xs text-slate-400 mb-3">{visible.length} de {rows.length} registros recentes</p><div className="overflow-x-auto"><table className="studio-table"><thead><tr><th>Data e hora</th><th>Operador</th><th>Ação</th><th>Recurso</th><th>ID</th></tr></thead><tbody>{visible.map(row=><tr key={row.id}><td>{new Date(row.createdAt).toLocaleString("pt-BR")}</td><td>{row.actor||"—"}</td><td>{row.action}</td><td>{row.resource}</td><td>{row.resourceId??"—"}</td></tr>)}</tbody></table>{!visible.length&&<p className="studio-empty">Nenhum registro encontrado.</p>}</div></>}</main></div>;
}
