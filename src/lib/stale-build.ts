import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * A tab left open across a deploy keeps running the old JS, so a change that is
 * live on prod never reaches that person. The 2026-12-03 self-approving staff
 * briefs went unused for a day that way. When the tab comes back into view we
 * ask the server which entry bundle it serves now; if it differs, the next
 * in-app navigation is a full load. Never mid-form: only a route change reloads.
 */
const entryOf = (html: string) => html.match(/\/assets\/index-[\w-]+\.js/)?.[0] ?? null;

export function useReloadOnNewBuild(): void {
  const { pathname } = useLocation();
  const stale = useRef(false);
  const first = useRef(true);

  useEffect(() => {
    const loaded = entryOf(document.documentElement.outerHTML);
    if (!loaded) return; // dev server: no hashed entry
    const check = async () => {
      if (document.visibilityState !== "visible" || stale.current) return;
      try {
        const html = await (await fetch("/", { cache: "no-store" })).text();
        const live = entryOf(html);
        if (live && live !== loaded) stale.current = true;
      } catch {
        // offline: try again next focus
      }
    };
    // A lazy chunk from the old build is gone after a deploy; load the new one.
    const onPreloadError = () => window.location.reload();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("vite:preloadError", onPreloadError);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("vite:preloadError", onPreloadError);
    };
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (stale.current) window.location.reload();
  }, [pathname]);
}
