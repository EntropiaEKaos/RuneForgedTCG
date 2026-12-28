"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { MouseEvent as ReactMouseEvent, ReactNode, TouchEvent as ReactTouchEvent } from "react";

interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  /** Brief non-blocking inspection on an authoritative selection. */
  selected?: boolean;
  panelWidth?: number;
  panelHeightEstimate?: number;
}

const LONG_PRESS_MS = 320;
const MOVE_CANCEL_PX = 12;
const VIEWPORT_GUTTER = 12;
const HOVER_CLOSE_MS = 220;
const HOVER_OPEN_MS = 2000;

export default function Tooltip({ content, children, disabled, selected = false, panelWidth = 280, panelHeightEstimate = 260 }: TooltipProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [touchPinned, setTouchPinned] = useState(false);
  const [selectionPeek, setSelectionPeek] = useState(false);
  const selectionPeekRef = useRef(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverPoint = useRef<{ x: number; y: number } | null>(null);
  const touchOrigin = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClick = useRef(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const clearPressTimer = useCallback(() => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  }, []);

  const clearCloseTimer = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const clearHoverTimer = useCallback(() => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
    hoverPoint.current = null;
  }, []);

  const close = useCallback(() => {
    clearHoverTimer();
    clearCloseTimer();
    setPos(null);
    setTouchPinned(false);
    setSelectionPeek(false);
    selectionPeekRef.current = false;
  }, [clearCloseTimer, clearHoverTimer]);

  const scheduleClose = useCallback(() => {
    // A selected card keeps its passive preview until deselection or the next
    // command/outside click. Moving the pointer toward a legal target does not
    // close it prematurely; the preview itself cannot intercept the click.
    if (touchPinned || selectionPeekRef.current) return;
    clearCloseTimer();
    closeTimer.current = setTimeout(() => setPos(null), HOVER_CLOSE_MS);
  }, [clearCloseTimer, touchPinned]);

  useEffect(() => {
    if (!pos) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest?.('[data-tooltip-panel="true"]')) return;
      if (rootRef.current?.contains(target)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    // Do not retain stale viewport coordinates after phone rotation.
    window.addEventListener("resize", close);
    window.addEventListener("orientationchange", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", close);
      window.removeEventListener("orientationchange", close);
    };
  }, [close, pos]);

  // Only react to a new selection. Closing the tooltip never changes the card
  // selection or command; manual hover/long-press remains independently usable.
  useEffect(() => {
    if (disabled) return;
    const frame = window.requestAnimationFrame(() => {
      if (!selected) { if (selectionPeekRef.current) close(); return; }
      const anchor = rootRef.current?.querySelector<HTMLElement>(".card-shell, [data-sentinela-id]");
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      clearHoverTimer(); clearCloseTimer();
      selectionPeekRef.current = true;
      setSelectionPeek(true); setTouchPinned(false);
      setPos({ x: rect.right, y: rect.top });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selected, disabled, close, clearHoverTimer, clearCloseTimer]);

  useEffect(() => () => {
    clearPressTimer();
    clearCloseTimer();
    clearHoverTimer();
  }, [clearCloseTimer, clearHoverTimer, clearPressTimer]);

  if (disabled) return <>{children}</>;

  const handleTouchStart = (event: ReactTouchEvent) => {
    const touch = event.touches[0];
    if (!touch) return;
    const { clientX, clientY } = touch;
    touchOrigin.current = { x: clientX, y: clientY };
    clearPressTimer();
    pressTimer.current = setTimeout(() => {
      setPos({ x: clientX, y: clientY });
      setTouchPinned(true);
      setSelectionPeek(false); selectionPeekRef.current = false;
      suppressNextClick.current = true;
    }, LONG_PRESS_MS);
  };

  const handleTouchMove = (event: ReactTouchEvent) => {
    if (touchPinned) return;
    const touch = event.touches[0];
    const origin = touchOrigin.current;
    if (!touch || !origin) return;
    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;
    if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
      clearPressTimer();
      setPos(null);
    }
  };

  const endTouch = () => {
    clearPressTimer();
    touchOrigin.current = null;
    if (!touchPinned) setPos(null);
  };

  const handleClickCapture = (event: ReactMouseEvent) => {
    const target = event.target as Element | null;
    if (target?.closest?.('[data-tooltip-panel="true"]')) return;
    if (!touchPinned) {
      clearHoverTimer();
      setSelectionPeek(false); selectionPeekRef.current = false;
      setPos(null);
    }
    if (suppressNextClick.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressNextClick.current = false;
    }
  };

  const positionStyle = () => {
    if (!pos || typeof window === "undefined") return undefined;
    const width = Math.min(panelWidth, window.innerWidth - VIEWPORT_GUTTER * 2);
    const rightSideLeft = pos.x + 16;
    const left = rightSideLeft + width <= window.innerWidth - VIEWPORT_GUTTER
      ? rightSideLeft
      : Math.max(VIEWPORT_GUTTER, pos.x - width - 16);
    const height = Math.min(panelHeightEstimate, window.innerHeight - VIEWPORT_GUTTER * 2, selectionPeek ? Math.max(120, window.innerHeight * .47) : Infinity);
    const preferAbove = pos.y > window.innerHeight * 0.56;
    const desiredTop = preferAbove ? pos.y - height - 16 : pos.y + 16;
    const top = Math.max(VIEWPORT_GUTTER, Math.min(desiredTop, window.innerHeight - height - VIEWPORT_GUTTER));
    return { left, top, width, maxHeight: selectionPeek ? height : window.innerHeight - VIEWPORT_GUTTER * 2 };
  };

  const beginHover = (x: number, y: number) => {
    clearCloseTimer();
    if (touchPinned || pos || hoverTimer.current) return;
    setSelectionPeek(false); selectionPeekRef.current = false;
    hoverPoint.current = { x, y };
    hoverTimer.current = setTimeout(() => {
      hoverTimer.current = null;
      if (hoverPoint.current) setPos(hoverPoint.current);
    }, HOVER_OPEN_MS);
  };

  return (
    <div
      ref={rootRef}
      className="contents"
      onMouseMove={(event) => {
        // A motion surface can move beneath a stationary pointer and remount
        // during a match. Re-arm from actual mouse movement if enter was lost.
        if (touchPinned) return;
        if (hoverTimer.current) hoverPoint.current = { x: event.clientX, y: event.clientY };
        else if (pos) {
          clearCloseTimer();
          // Keep the panel stable after opening so the mouse can enter it.
        } else {
          beginHover(event.clientX, event.clientY);
        }
      }}
      onMouseEnter={(event) => beginHover(event.clientX, event.clientY)}
      onFocus={(event) => {
        const target = event.target as HTMLElement;
        if (!target.matches(":focus-visible")) return;
        const rect = target.getBoundingClientRect();
        clearCloseTimer();
        setSelectionPeek(false); selectionPeekRef.current = false;
        setPos({ x: rect.right, y: rect.top });
      }}
      onBlur={(event) => {
        const related = event.relatedTarget as Element | null;
        if (!related?.closest?.('[data-tooltip-panel="true"]') && !rootRef.current?.contains(related)) scheduleClose();
      }}
      onMouseLeave={() => { clearHoverTimer(); scheduleClose(); }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={endTouch}
      onTouchCancel={endTouch}
      onClickCapture={handleClickCapture}
    >
      {children}
      {pos && typeof window !== "undefined" && createPortal(
        <div
          data-tooltip-panel="true"
          data-tooltip-selection-preview={selectionPeek || undefined}
          className="card-atelier-tooltip fixed z-[200] overflow-y-auto overscroll-contain"
          role={touchPinned ? "dialog" : "group"}
          aria-label="Informações da carta"
          style={positionStyle()}
          onMouseEnter={clearCloseTimer}
          onMouseLeave={scheduleClose}
        >
          {touchPinned && <div className="sticky top-0 z-10 flex justify-end border-b border-amber-300/30 bg-slate-950 px-2 py-1"><button type="button" className="rounded border border-white/20 px-3 py-1 text-xs font-bold text-white" onClick={close} aria-label="Fechar informações da carta">Fechar ✕</button></div>}
          {content}
        </div>,
        document.body,
      )}
    </div>
  );
}
