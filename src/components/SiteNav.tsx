"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PRODUCT_BRAND } from "@/lib/product-brand";
import { trackClientEvent } from "@/lib/client-telemetry";

type ClientLink = {
  href: string;
  label: string;
  icon: string;
  routes: string[];
  accent?: boolean;
};

type ClientContext = {
  ok?: boolean;
  player?: { authenticated: boolean; name?: string | null; avatar?: string | null };
  admin?: { authenticated: boolean; role?: string | null; canStudio?: boolean };
};

const PRIMARY_LINKS: ClientLink[] = [
  { href: "/", label: "Início", icon: "◇", routes: ["/"] },
  { href: "/play", label: "Jogar", icon: "⚔", routes: ["/play", "/pvp", "/draft", "/simulate"], accent: true },
  { href: "/collection", label: "Coleção", icon: "◈", routes: ["/collection", "/collections", "/album", "/codex"] },
  { href: "/forge", label: "Decks", icon: "◆", routes: ["/forge"] },
  { href: "/ranked", label: "Ranked", icon: "♜", routes: ["/ranked", "/leaderboard"] },
  { href: "/lore", label: "Crônicas", icon: "⌘", routes: ["/lore"] },
  { href: "/modes", label: "Eventos", icon: "✦", routes: ["/modes"] },
  { href: "/market", label: "Mercado", icon: "⬡", routes: ["/market"] },
  { href: "/community", label: "Social", icon: "◎", routes: ["/community", "/friends"] },
];

const PROFILE_LINKS: ClientLink[] = [
  { href: "/profile", label: "Perfil", icon: "◉", routes: ["/profile"] },
  { href: "/profile/security", label: "Acesso & Segurança", icon: "◇", routes: ["/profile/security"] },
];

// Original line-art navigation glyphs; no external icon font or dependency.
const NAV_GLYPHS: Record<string, string[]> = {
  "/": ["M3 10 12 3l9 7v10H3z", "M9 20v-7h6v7"],
  "/play": ["m4 3 13 13", "m3 3 5 1-4 4z", "m14 16 4-4", "m17 17 4 4", "M20 3 7 16", "m21 3-5 1 4 4z", "m10 16-4-4", "m7 17-4 4"],
  "/collection": ["M7 3h13v16H7z", "M4 6H3v15h13v-1", "m13.5 7 3 4-3 4-3-4z"],
  "/forge": ["M4 8h16l-3 5H8z", "M10 13v4l-4 3h12l-4-3v-4", "M2 8h20"],
  "/ranked": ["M12 2 21 6v7c0 4-5 7-9 9-4-2-9-5-9-9V6z", "m8 12 4-4 4 4", "M12 8v8"],
  "/lore": ["M12 6C9 3 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7-1-10 2z", "M12 6v15", "M5 8h4", "M15 8h4"],
  "/modes": ["M12 2v20", "M2 12h20", "m12 5 7 7-7 7-7-7z"],
  "/market": ["m3 8 2-5h14l2 5", "M3 8v3c0 2 4 2 4 0 0 2 5 2 5 0 0 2 5 2 5 0 0 2 4 2 4 0V8z", "M5 13v8h14v-8", "M10 21v-6h4v6"],
  "/store": ["M5 7h14l2 14H3z", "M9 8V5a3 3 0 0 1 6 0v3", "m12 11 3 4-3 3-3-3z"],
  "/community": ["M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M1 21v-3a7 7 0 0 1 14 0v3z", "M16 4a4 4 0 0 1 0 7", "M17 14a6 6 0 0 1 6 6"],
  "/profile": ["M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z", "M3 22v-3a9 9 0 0 1 18 0v3z"],
  "/profile/security": ["M6 10V7a6 6 0 0 1 12 0v3", "M4 10h16v12H4z", "M12 14v4"],
  "/admin/studio": ["m12 2 3 3 4-1 1 4 2 4-2 4-1 4-4-1-3 3-3-3-4 1-1-4-2-4 2-4 1-4 4 1z", "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
};
function NavGlyph({ href }: { href: string }) {
  return <svg className="rf-client-glyph" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{(NAV_GLYPHS[href] ?? NAV_GLYPHS["/"]).map((d, index) => <path key={index} d={d} />)}</svg>;
}
// Deliberate allowlist: unknown surfaces, /play and simulation retain certified chrome.
const CINEMATIC_SURFACES = ["/", "/collection", "/collections", "/album", "/codex", "/forge", "/ranked", "/leaderboard", "/lore", "/modes", "/market", "/store", "/community", "/friends", "/profile"];

function routeMatches(pathname: string, route: string) {
  if (route === "/") return pathname === "/";
  return pathname === route || pathname.startsWith(`${route}/`);
}

function isActive(pathname: string, link: ClientLink) {
  if (link.href === "/profile" && routeMatches(pathname, "/profile/security")) return false;
  return link.routes.some((route) => routeMatches(pathname, route));
}

export default function SiteNav() {
  const pathname = usePathname() || "/";
  const cinematic = CINEMATIC_SURFACES.some((route) => routeMatches(pathname, route));
  const [context, setContext] = useState<ClientContext | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/client/context", { credentials: "include", cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (alive) setContext(data);
      })
      .catch(() => {
        if (alive) setContext(null);
      });
    return () => { alive = false; };
  }, [pathname]);

  useEffect(() => {
    trackClientEvent("client.route_viewed", { pathname });
  }, [pathname]);

  const activeLabel = useMemo(() => {
    return PRIMARY_LINKS.find((link) => isActive(pathname, link))?.label
      ?? PROFILE_LINKS.find((link) => isActive(pathname, link))?.label
      ?? (pathname === "/store" ? "Loja" : "FORGED");
  }, [pathname]);

  const canStudio = Boolean(context?.admin?.authenticated && context.admin.canStudio);
  const playerName = context?.player?.name?.trim() || "FORJADOR";
  const playerAvatar = context?.player?.avatar?.trim() || "◉";

  return (
    <header className="rf-client-shell" data-client-shell="true" data-cinematic-nav={cinematic ? "true" : "false"} data-active-surface={activeLabel.toLowerCase()}>
      <div className="rf-client-topbar">
        <Link href="/" className="rf-client-brand" aria-label={`${PRODUCT_BRAND.fullName} — início`}>
          <span className="rf-client-brand-sigil" aria-hidden="true"><i /></span>
          <span className="rf-client-brand-copy">
            <strong>{PRODUCT_BRAND.displayName}</strong>
            <small>{PRODUCT_BRAND.subtitle}</small>
          </span>
        </Link>

        <div className="rf-client-surface-title">
          <small>CLIENT</small>
          <strong>{activeLabel}</strong>
        </div>

        <div className="rf-client-top-actions">
          <Link href="/store" className="rf-client-resource" aria-label="Loja e recursos" aria-current={pathname === "/store" ? "page" : undefined}><span>{cinematic ? <NavGlyph href="/store" /> : "◆"}</span><b>LOJA</b></Link>
          <Link href="/profile" className="rf-client-profile-chip">
            <span className="rf-client-avatar" aria-hidden="true">{playerAvatar}</span>
            <span><small>{context?.player?.authenticated ? "ONLINE" : "CONVIDADO"}</small><b>{playerName}</b></span>
          </Link>
        </div>
      </div>

      <aside className="rf-client-rail" aria-label="Navegação do client">
        <div className="rf-client-rail-primary">
          {PRIMARY_LINKS.map((link) => {
            const active = isActive(pathname, link);
            return (
              <Link
                key={link.href}
                href={link.href}
                className="rf-client-rail-link"
                data-active={active ? "true" : "false"}
                data-accent={link.accent ? "true" : "false"}
                aria-current={active ? "page" : undefined}
                title={link.label}
              >
                <i aria-hidden="true">{cinematic ? <NavGlyph href={link.href} /> : link.icon}</i>
                <span>{link.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="rf-client-rail-utility">
          {canStudio && (
            <Link
              href="/admin/studio"
              className="rf-client-rail-link rf-client-admin-link"
              data-active={pathname.startsWith("/admin") ? "true" : "false"}
              title="Studio Admin"
            >
              <i aria-hidden="true">{cinematic ? <NavGlyph href="/admin/studio" /> : "⚙"}</i>
              <span>Studio</span>
            </Link>
          )}
          {PROFILE_LINKS.map((link) => {
            const active = isActive(pathname, link);
            return (
              <Link key={link.href} href={link.href} className="rf-client-rail-link" data-active={active ? "true" : "false"} title={link.label} aria-current={active ? "page" : undefined}>
                <i aria-hidden="true">{cinematic ? <NavGlyph href={link.href} /> : link.icon}</i>
                <span>{link.label}</span>
              </Link>
            );
          })}
        </div>
      </aside>
    </header>
  );
}
