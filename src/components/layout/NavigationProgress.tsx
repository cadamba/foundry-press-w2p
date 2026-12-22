"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const NAV_START_EVENT = "foundry:nav-start";

/**
 * Triggers the top navigation indicator immediately before programmatic router pushes.
 */
export function signalNavigationStart() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(NAV_START_EVENT));
  }
}

/**
 * Top navigation progress bar and delayed activity pill providing instant
 * (<16ms) visual feedback during App Router page transitions.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showStatusPill, setShowStatusPill] = useState(false);

  const activeRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const trickleTimerRef = useRef<number | null>(null);
  const pillTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    if (trickleTimerRef.current) window.clearInterval(trickleTimerRef.current);
    if (pillTimerRef.current) window.clearTimeout(pillTimerRef.current);
    if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
    finishTimerRef.current = null;
    trickleTimerRef.current = null;
    pillTimerRef.current = null;
    safetyTimerRef.current = null;
  }, []);

  const stopNavigation = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    delete document.documentElement.dataset.navigating;
    clearTimers();
    setProgress(100);
    setShowStatusPill(false);
    finishTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 180);
  }, [clearTimers]);

  const startNavigation = useCallback(() => {
    clearTimers();
    activeRef.current = true;
    document.documentElement.dataset.navigating = "true";
    setVisible(true);
    setProgress(22);

    // Only surface the text status badge if the transition exceeds 180ms
    pillTimerRef.current = window.setTimeout(() => {
      if (activeRef.current) {
        setShowStatusPill(true);
      }
    }, 180);

    trickleTimerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = prev < 55 ? 12 : prev < 75 ? 5 : 2;
        return Math.min(88, prev + step);
      });
    }, 220);

    safetyTimerRef.current = window.setTimeout(() => {
      stopNavigation();
    }, 12_000);
  }, [clearTimers, stopNavigation]);

  // Complete bar whenever route URL updates
  useEffect(() => {
    stopNavigation();
  }, [routeKey, stopNavigation]);

  // Intercept internal Link / anchor navigations on click before React router waits
  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;
      if (nextUrl.pathname.startsWith("/api/")) return;

      const sameDocument =
        nextUrl.pathname === window.location.pathname &&
        nextUrl.search === window.location.search;
      if (sameDocument) return;

      startNavigation();
    }

    function handlePopState() {
      startNavigation();
    }

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener(NAV_START_EVENT, startNavigation);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener(NAV_START_EVENT, startNavigation);
      clearTimers();
      delete document.documentElement.dataset.navigating;
    };
  }, [clearTimers, startNavigation]);

  if (!visible) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent"
      >
        <div
          className="h-full bg-gradient-to-r from-[#B83B14] via-[#D65127] to-[#176B4E] shadow-[0_0_8px_rgba(184,59,20,0.45)] transition-all duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      {showStatusPill && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed right-4 top-18 z-50 flex items-center gap-2 rounded-full border border-[#DFDAD0] bg-[#121417]/95 px-3.5 py-1.5 text-xs font-medium text-[#F5F2EB] shadow-md backdrop-blur-sm"
        >
          <span className="h-2 w-2 animate-ping rounded-full bg-[#F07B52]" />
          Loading workspace…
        </div>
      )}
    </>
  );
}
