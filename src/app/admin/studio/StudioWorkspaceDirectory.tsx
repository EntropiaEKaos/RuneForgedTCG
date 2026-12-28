"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { hasStudioUiCapability, type StudioUiCapability } from "@/lib/admin-studio-access";
import { studioWorkspaces } from "./StudioChrome";

const groups = [
  { title: "Jogo e operações", caption: "Partidas, jogadores, economia e ambiente", icon: "⚔", paths: ["command-center", "control", "runtime", "ops", "brawl-contract"] },
  { title: "Cartas e identidade", caption: "Catálogo, molduras, arte e mecânicas existentes", icon: "◆", paths: ["cards", "frames", "art", "mechanics", "dependencies"] },
  { title: "Publicação e qualidade", caption: "Validação, experimentos e pipeline versionado", icon: "✦", paths: ["production", "4", "5", "lab", "lab/history"] },
  { title: "Portal e comunidade", caption: "Notícias, narrativa, eventos e conteúdo público", icon: "▤", paths: ["site", "lore"] },
  { title: "Comércio e segurança", caption: "Pagamentos, mercado, identidade e trilha administrativa", icon: "◈", paths: ["marketplace", "payments", "identity", "operators", "audit"] },
] as const;

const shortLabels: Record<string,string> = {
  "command-center":"Analítica e métricas",control:"Controle total do jogo",runtime:"Operações de partidas",ops:"Eventos e promoções","brawl-contract":"Verificador Brawl",
  cards:"Editor de cartas",frames:"Molduras e ornamentos",art:"Biblioteca de arte",mechanics:"Mecânicas existentes",dependencies:"Grafo de dependências",
  production:"Publicação e QA", "4":"Operações de conteúdo", "5":"Laboratório de balanceamento",lab:"Laboratório de cartas","lab/history":"Histórico de testes",
  site:"CMS do portal",lore:"Crônicas e narrativa",marketplace:"Mercado entre jogadores",payments:"Pagamentos",identity:"Identidade e autenticação",operators:"Operadores e permissões",audit:"Auditoria administrativa",
};
const paths = studioWorkspaces.filter(command => !command.href.includes("?")).map(command => ({ ...command, id: command.href.replace(/^\/admin\/studio\/?/, "") }));

export function StudioWorkspaceDirectory({ role, compact = false }: { role?: string | null; compact?: boolean }) {
  const [query,setQuery] = useState("");
  const visible = useMemo(() => paths.filter(path => hasStudioUiCapability(role, path.capability as StudioUiCapability) && path.id !== ""), [role]);
  const filtered = visible.filter(path => `${shortLabels[path.id] || path.label} ${path.label} ${path.desc}`.toLocaleLowerCase("pt-BR").includes(query.trim().toLocaleLowerCase("pt-BR")));
  if (compact) return <div className="studio-workspace-rail">{groups.map(group=>{
    const items=filtered.filter(path=>group.paths.some(id=>id===path.id));
    return items.length>0&&<section key={group.title}><div className="studio-nav-label">{group.title}</div><div className="studio-nav-list">{items.map(path=><Link key={path.href} href={path.href} className="studio-nav-item studio-nav-link"><span aria-hidden="true">{group.icon}</span>{shortLabels[path.id] || path.label}</Link>)}</div></section>;
  })}</div>;
  return <section className="studio-workspace-directory" aria-labelledby="workspace-title">
    <div className="studio-directory-heading"><div><p className="studio-kicker">Seu escopo de administração</p><h2 id="workspace-title">Centrais de controle</h2><p>{visible.length} módulos disponíveis para sua função. As permissões são verificadas no servidor.</p></div>
      <label className="studio-directory-search"><span>Buscar módulo</span><input className="studio-input" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Cartas, auditoria, partidas…" /></label></div>
    {groups.map(group=>{const items=filtered.filter(path=>group.paths.some(id=>id===path.id));return items.length>0&&<section key={group.title} className="studio-directory-group"><div className="studio-directory-group-header"><span aria-hidden="true">{group.icon}</span><div><h3>{group.title}</h3><p>{group.caption}</p></div><span className="studio-module-count">{items.length} módulos</span></div><div className="studio-directory-grid">{items.map(path=><Link href={path.href} key={path.href} className="studio-workspace-card"><div><h4>{shortLabels[path.id]||path.label}</h4><small>{path.label}</small></div><span aria-hidden="true">→</span></Link>)}</div></section>})}
    {!filtered.length&&<p className="studio-empty" role="status">Nenhum módulo disponível corresponde à pesquisa.</p>}
  </section>;
}
