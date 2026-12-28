"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

/** The browser may refuse orientation locking (e.g. Safari/iOS).
 * A CSS gate remains the fallback; match state never unmounts on rotation. */
const MOBILE_PORTRAIT = "(orientation: portrait) and (max-width: 900px) and (pointer: coarse)";
function subscribe(listener: () => void) {
  const media = window.matchMedia(MOBILE_PORTRAIT);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
function portraitSnapshot() { return window.matchMedia(MOBILE_PORTRAIT).matches; }
function serverSnapshot() { return false; }
type LandscapeOrientation = ScreenOrientation & { lock?: (orientation: "landscape") => Promise<void>; unlock?: () => void };

export function GameLandscapeBoundary({ children }: { children: ReactNode }) {
  const blocked = useSyncExternalStore(subscribe, portraitSnapshot, serverSnapshot);
  return <>
    <div data-forged-game-viewport="true" className="forged-game-viewport" inert={blocked || undefined}>{children}</div>
    <MobileLandscapeGate blocked={blocked}/>
  </>;
}

export function MobileLandscapeGate({ blocked = false }: { blocked?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  const initiatedFullscreen = useRef(false);
  const initiatedLock = useRef(false);
  const mounted = useRef(true);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (initiatedLock.current) {
        try { (screen.orientation as LandscapeOrientation | undefined)?.unlock?.(); } catch { /* browser controls its orientation */ }
      }
      if (initiatedFullscreen.current && document.fullscreenElement === document.documentElement) {
        void document.exitFullscreen?.().catch(() => {});
      }
    };
  }, []);
  useEffect(() => {
    if (blocked) button.current?.focus({preventScroll:true});
  }, [blocked]);

  async function enterLandscape() {
    if (busy) return;
    const orientation = screen.orientation as LandscapeOrientation | undefined;
    if (!orientation?.lock) { setHint("Seu navegador não permite travar a tela. Ative a rotação automática e vire o dispositivo."); return; }
    setBusy(true);
    setHint("");
    try {
      // Fullscreen must be requested in a real user gesture; never auto-enter it.
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        initiatedFullscreen.current = true;
      }
      if (!mounted.current) {
        if (initiatedFullscreen.current && document.fullscreenElement === document.documentElement) await document.exitFullscreen?.().catch(() => {});
        return;
      }
      await orientation.lock("landscape");
      initiatedLock.current = true;
      if (!mounted.current) { orientation.unlock?.(); return; }
      setHint("Se a tela não mudar, vire o dispositivo na horizontal.");
    } catch {
      if (initiatedFullscreen.current && document.fullscreenElement === document.documentElement) {
        await document.exitFullscreen?.().catch(() => {});
        initiatedFullscreen.current = false;
      }
      if (mounted.current) setHint("Não foi possível travar a tela neste navegador. Ative a rotação automática e vire o dispositivo.");
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <div
      className="forged-mobile-landscape-gate"
      role="dialog"
      aria-modal="true"
      aria-label="Gire seu dispositivo para jogar FORGED"
      data-forged-landscape-gate="true"
    >
      <div className="forged-mobile-landscape-gate__content">
        <span className="forged-mobile-landscape-gate__icon" aria-hidden="true">↻</span>
        <strong>FORGED</strong>
        <h2>Jogue na horizontal</h2>
        <p>Vire o celular para ver as cartas e o tabuleiro. O jogo não será reiniciado; em partidas online o relógio continua correndo.</p>
        <button ref={button} type="button" className="forged-landscape-button" onClick={() => void enterLandscape()} disabled={busy}>{busy ? "Preparando…" : "Abrir em modo paisagem"}</button>
        {hint && <p className="forged-landscape-hint" role="status">{hint}</p>}
      </div>
    </div>
  );
}
