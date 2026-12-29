import Image from "next/image";
import Link from "next/link";
import DailyLogin from "@/components/DailyLogin";
import PlayerHeadquarters from "@/components/PlayerHeadquarters";
import SiteNav from "@/components/SiteNav";
import { PRODUCT_BRAND } from "@/lib/product-brand";
import { listPublishedSiteContent } from "@/lib/site-content-public";

export const dynamic = "force-dynamic";

type PublishedCard = {
  slug: string;
  title: string;
  summary: string;
  eyebrow: string;
  category: string;
  ctaHref: string;
  ctaLabel: string;
  startsAt: string;
  endsAt: string;
};

function text(value: unknown) { return typeof value === "string" ? value : ""; }
function safeInternalHref(value: string) { return value.startsWith("/") && !value.startsWith("//") ? value : ""; }
function compact(item: Awaited<ReturnType<typeof listPublishedSiteContent>>[number]): PublishedCard {
  return {
    slug: item.slug,
    title: text(item.payload.title) || item.slug,
    summary: text(item.payload.summary) || text(item.payload.body),
    eyebrow: text(item.payload.eyebrow),
    category: text(item.payload.category),
    ctaHref: safeInternalHref(text(item.payload.ctaHref) || text(item.payload.href)),
    ctaLabel: text(item.payload.ctaLabel) || "ABRIR EVENTO",
    startsAt: text(item.payload.startsAt) || text(item.payload.startAt),
    endsAt: text(item.payload.endsAt) || text(item.payload.endAt),
  };
}
function period(card: PublishedCard) {
  const format = (value: string) => {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  };
  const start = format(card.startsAt);
  const end = format(card.endsAt);
  return start && end ? `${start} — ${end}` : start || end;
}

const QUICK = [
  { href: "/ranked", icon: "♜", label: "RANKED", sub: "Suba na classificação" },
  { href: "/collection", icon: "◈", label: "COLEÇÃO", sub: "Seu acervo" },
  { href: "/forge", icon: "◆", label: "DECKS", sub: "Monte sua estratégia" },
  { href: "/lore", icon: "⌘", label: "CRÔNICAS", sub: "Explore o universo" },
  { href: "/store", icon: "✦", label: "LOJA", sub: "Packs e cosméticos" },
  { href: "/friends", icon: "◎", label: "SOCIAL", sub: "Amigos e comunidade" },
];

export default async function HomePage() {
  const [loreResult, eventsResult] = await Promise.allSettled([
    listPublishedSiteContent("lore", "pt-BR"),
    listPublishedSiteContent("events", "pt-BR"),
  ]);
  const lore = loreResult.status === "fulfilled" ? loreResult.value : [];
  const events = eventsResult.status === "fulfilled" ? eventsResult.value : [];
  const latestLore = lore[0] ? compact(lore[0]) : null;
  const latestEvent = events[0] ? compact(events[0]) : null;

  return (
    <main className="rf-client-home-v2 relative min-h-[calc(100vh-var(--forged-client-topbar))] overflow-hidden bg-[#05080d] text-slate-100">
      <SiteNav />

      <Image src="/art/brand/runeforge-nexus-hero.webp" alt="" fill priority sizes="100vw" className="rf-home-v2-art pointer-events-none object-cover opacity-35" />
      <div className="rf-home-v2-shade pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(4,7,11,.96)_0%,rgba(4,7,11,.76)_43%,rgba(4,7,11,.90)_100%)]" />
      <div className="rf-home-ambient pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="rf-home-v2-frame relative mx-auto grid min-h-[calc(100vh-var(--forged-client-topbar))] max-w-[1600px] grid-rows-[1fr_auto] gap-5 px-5 py-5 sm:px-7 lg:px-9">
        <div className="rf-home-main-grid grid min-h-0 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <section className="rf-home-v2-hero relative flex min-h-[520px] flex-col justify-end overflow-hidden border border-amber-200/10 bg-black/15 p-6 sm:p-8 lg:p-10">
            <div className="absolute inset-x-0 top-0 flex items-center justify-between border-b border-white/6 bg-black/20 px-5 py-3 text-[8px] font-bold uppercase tracking-[.22em] text-slate-500">
              <span>FORGED · THE CONVERGENCE</span>
              <span className="flex items-center gap-2 text-emerald-300/70"><i className="h-1.5 w-1.5 rounded-full bg-emerald-300/80 shadow-[0_0_8px_rgba(110,231,183,.6)]" /> CENTRAL DO JOGADOR</span>
            </div>

            <div className="rf-home-v2-hero-copy max-w-4xl pb-3">
              <div className="rf-home-seal" aria-hidden="true"><span>✦</span><i /><span>THE CONVERGENCE</span><i /><span>✦</span></div>
              <p className="text-[9px] font-bold uppercase tracking-[.34em] text-amber-200/55">{PRODUCT_BRAND.fullName}</p>
              <h1 className="mt-4 max-w-3xl font-[var(--font-display)] text-4xl font-black leading-[1.05] tracking-[.035em] text-[#f4e7c7] sm:text-5xl lg:text-6xl">SUA FORJA.<br /><span className="text-amber-200/80">SEU LEGADO.</span></h1>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300/72">Reúna suas cartas, forje novas estratégias e conquiste seu lugar na Convergência.</p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/play" className="rf-home-v2-play group inline-flex min-w-[220px] items-center justify-between border border-amber-100/35 bg-[linear-gradient(180deg,rgba(198,157,77,.22),rgba(118,86,31,.18))] px-6 py-4 font-[var(--font-display)] text-sm font-black tracking-[.16em] text-[#fff0c5] shadow-[0_15px_36px_rgba(0,0,0,.25)] transition hover:-translate-y-0.5 hover:border-amber-100/55 hover:bg-amber-100/15"><span className="flex items-center gap-3"><i className="not-italic">⚔</i> JOGAR</span><b className="transition group-hover:translate-x-1">→</b></Link>
                <Link href="/ranked" className="border border-white/12 bg-black/25 px-5 py-4 text-[10px] font-bold uppercase tracking-[.18em] text-slate-300 transition hover:-translate-y-0.5 hover:border-white/20 hover:text-white">FILA RANKED</Link>
                <Link href="/profile" className="border border-white/10 bg-black/20 px-5 py-4 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400 transition hover:border-amber-100/20 hover:text-amber-100">MEU PERFIL</Link>
                <Link href="/collections/dance-macabre" className="border border-rose-300/40 bg-rose-950/55 px-5 py-4 text-[11px] font-bold uppercase tracking-[.12em] text-rose-100">🩸 DANCE MACABRE · 360 CARTAS</Link>
                <Link href="/modes" className="border border-amber-200/25 bg-black/30 px-5 py-4 text-[11px] font-bold uppercase tracking-[.12em] text-amber-100 transition hover:border-amber-100/60">TODOS OS MODOS →</Link>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-l border-amber-200/30 pl-4">
                <a data-forged-desktop-download href="https://github.com/EntropiaEKaos/RuneForgedTCG/releases/download/desktop-v1.0.0/FORGED-Setup-1.0.0-x64.exe" className="inline-flex min-h-11 items-center gap-2 border border-amber-200/35 bg-amber-200/10 px-4 py-3 text-xs font-black uppercase tracking-wide text-amber-100 transition hover:bg-amber-200/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200"><span aria-hidden="true">↓</span> Baixar FORGED para Windows</a>
                <div className="text-xs leading-5 text-slate-400"><p>Cliente Alpha 1.0.0 · Windows 10/11 (64 bits) · Online</p><a className="underline underline-offset-2 hover:text-amber-100" href="https://github.com/EntropiaEKaos/RuneForgedTCG/releases/tag/desktop-v1.0.0">Notas, código e SHA-256</a><span> · Instalador ainda sem assinatura digital.</span></div>
              </div>
            </div>
            <div className="rf-home-mode-strip" aria-label="Escolha seu campo de batalha">
              <Link href="/pvp" className="rf-home-mode" data-mode="duel"><span className="rf-home-mode-sigil" aria-hidden="true">⚔︎</span><span><strong>Duelo Casual</strong><small>1 contra 1 · Sala online</small></span><b aria-hidden="true">→</b></Link>
              <Link href="/commander" className="rf-home-mode" data-mode="commander"><span className="rf-home-mode-sigil" aria-hidden="true">♛</span><span><strong>Commander 4P</strong><small>Quatro jogadores · Uma arena</small></span><b aria-hidden="true">→</b></Link>
              <Link href="/forge" className="rf-home-mode" data-mode="forge"><span className="rf-home-mode-sigil" aria-hidden="true">◈</span><span><strong>Forja de Decks</strong><small>Construa sua estratégia</small></span><b aria-hidden="true">→</b></Link>
            </div>
          </section>

          <aside className="rf-home-v2-command grid min-h-0 content-start gap-4 overflow-y-auto pr-1">
            <PlayerHeadquarters />

            <section className="border border-white/8 bg-[#080d14]/90 p-4">
              <div className="mb-3 flex items-center justify-between"><span className="text-[8px] font-bold uppercase tracking-[.2em] text-slate-600">RECOMPENSA DIÁRIA</span><span className="text-[8px] uppercase tracking-[.14em] text-amber-200/45">PROGRESSÃO</span></div>
              <DailyLogin />
            </section>

            <section className="border border-white/8 bg-[#080d14]/90 p-4">
              <div className="flex items-center justify-between"><span className="text-[8px] font-bold uppercase tracking-[.2em] text-slate-600">CRÔNICAS</span><Link href="/lore" className="text-[8px] font-bold uppercase tracking-[.16em] text-amber-200/55">VER TODAS →</Link></div>
              {latestLore ? <Link href={`/lore/${encodeURIComponent(latestLore.slug)}`} className="mt-4 block border-l border-amber-200/22 pl-4 transition hover:border-amber-100/50">
                <span className="text-[8px] uppercase tracking-[.18em] text-amber-200/45">{latestLore.eyebrow || latestLore.category || "NOVO ARQUIVO"}</span>
                <h2 className="mt-2 font-[var(--font-display)] text-lg font-bold text-[#eadfc6]">{latestLore.title}</h2>
                <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-500">{latestLore.summary || "Nova entrada publicada no arquivo narrativo."}</p>
              </Link> : <p className="mt-4 text-xs leading-5 text-slate-600">{loreResult.status === "rejected" ? "Arquivo temporariamente indisponível." : "Novas crônicas chegarão ao arquivo da Convergência."}</p>}
            </section>

            <section className="border border-sky-200/10 bg-[linear-gradient(135deg,rgba(56,189,248,.04),rgba(8,13,20,.94))] p-4">
              <div className="flex items-center justify-between"><span className="text-[8px] font-bold uppercase tracking-[.2em] text-slate-600">EVENTO EM DESTAQUE</span><Link href="/modes" className="text-[8px] font-bold uppercase tracking-[.16em] text-sky-200/50">EVENTOS →</Link></div>
              {latestEvent ? <div className="mt-4">
                <div className="flex items-center justify-between gap-3"><span className="text-[8px] uppercase tracking-[.18em] text-sky-200/45">LIVE OPS</span>{period(latestEvent) && <span className="text-[8px] uppercase tracking-[.12em] text-slate-600">{period(latestEvent)}</span>}</div>
                <h2 className="mt-2 font-[var(--font-display)] text-base font-bold text-slate-200">{latestEvent.title}</h2>
                <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-500">{latestEvent.summary}</p>
                {latestEvent.ctaHref && <Link href={latestEvent.ctaHref} className="mt-4 inline-flex border border-sky-200/15 bg-sky-200/[.04] px-3 py-2 text-[8px] font-black uppercase tracking-[.14em] text-sky-100">{latestEvent.ctaLabel} →</Link>}
              </div> : <p className="mt-4 text-xs leading-5 text-slate-600">{eventsResult.status === "rejected" ? "Eventos temporariamente indisponíveis." : "Nenhum evento ativo no momento."}</p>}
            </section>
          </aside>
        </div>

        <section className="rf-home-v2-destinations grid gap-2 border-t border-white/8 pt-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {QUICK.map((item) => <Link key={item.href} href={item.href} className="rf-home-v2-destination group flex min-h-[78px] items-center gap-3 border border-white/8 bg-black/25 px-4 py-3 transition hover:-translate-y-0.5 hover:border-amber-200/18 hover:bg-white/[.035]"><i className="w-7 text-center text-lg not-italic text-amber-200/55 transition group-hover:text-amber-100">{item.icon}</i><span className="min-w-0"><b className="block text-[10px] font-bold tracking-[.14em] text-slate-200">{item.label}</b><small className="mt-1 block truncate text-[9px] text-slate-600">{item.sub}</small></span></Link>)}
        </section>
      </div>
    </main>
  );
}
