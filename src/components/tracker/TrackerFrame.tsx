import React, { useEffect, useRef, useState } from 'react';
import { TrackerView } from '../../types/cyclone';

interface TrackerFrameProps {
  /** Shown (true) or kept loaded but hidden (false) so switching back is instant. */
  active: boolean;
  view: TrackerView;
  storm?: string;
  darkMode: boolean;
  /** Called when the user moves inside the tracker (e.g. opens a cyclone from a list). */
  onRoute: (view: TrackerView, storm?: string) => void;
}

const TRACKER_URL = `${import.meta.env.BASE_URL}tracker/index.html?embed=1`;
const VIEWS: TrackerView[] = ['explorer', 'compare', 'enso', 'climatology', 'about'];

/**
 * The cyclone tracker (static site in public/tracker) shown under the landing-page top bar.
 * It hides its own header when embedded; theme and navigation are synced with postMessage.
 */
export const TrackerFrame: React.FC<TrackerFrameProps> = ({ active, view, storm, darkMode, onRoute }) => {
  const ref = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [src] = useState(() => `${TRACKER_URL}#${storm || view}`);
  // while hidden (landing page open) the tracker must not be moved, and its messages are ignored
  const activeRef = useRef(active);
  activeRef.current = active;

  const send = (msg: Record<string, unknown>) => {
    try {
      ref.current?.contentWindow?.postMessage(msg, window.location.origin);
    } catch {
      /* frame not ready */
    }
  };

  // navigation from the top bar -> tracker (only while it is shown)
  useEffect(() => {
    if (loaded && active) send({ type: 'nio-go', view: storm || view });
  }, [loaded, active, view, storm]);

  // theme switch -> tracker
  useEffect(() => {
    if (loaded) send({ type: 'nio-theme', theme: darkMode ? 'dark' : 'light' });
  }, [loaded, darkMode]);

  // tracker -> top bar (highlight the right menu, update the address)
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (ev.origin !== window.location.origin || !ev.data || ev.data.type !== 'nio-route') return;
      if (!activeRef.current) return; // hidden: don't let the tracker change the page
      const page = ev.data.page as TrackerView;
      if (VIEWS.includes(page)) onRoute(page, ev.data.slug || undefined);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onRoute]);

  // tracker scroll -> navbar progress bar (covers About and any scrollable tracker page)
  useEffect(() => {
    const report = (percent: number) => {
      window.postMessage(
        { type: 'nio-scroll-progress', percent: Math.min(100, Math.max(0, percent)) },
        window.location.origin
      );
    };

    if (!loaded || !active) return;

    const iWin = ref.current?.contentWindow;
    const iDoc = ref.current?.contentDocument;
    if (!iWin || !iDoc) return;

    report(0);

    const onScroll = (e: Event) => {
      const target = e.target;

      // Document-level scroll inside the iframe
      if (
        !target ||
        target === iWin ||
        target === iDoc ||
        target === iDoc.documentElement ||
        target === iDoc.body
      ) {
        const root = iDoc.scrollingElement || iDoc.documentElement;
        const max = root.scrollHeight - root.clientHeight;
        report(max > 0 ? (root.scrollTop / max) * 100 : 0);
        return;
      }

      // Inner scrollable panel (e.g., About page wrapper), ignoring narrow sidebars/dropdowns
      if ((target as Node).nodeType === 1) {
        const el = target as HTMLElement;
        const max = el.scrollHeight - el.clientHeight;
        if (max > 0 && el.clientHeight >= 200 && el.clientWidth >= iWin.innerWidth * 0.45) {
          report((el.scrollTop / max) * 100);
        }
      }
    };

    iDoc.addEventListener('scroll', onScroll, { capture: true, passive: true });
    iWin.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      iDoc.removeEventListener('scroll', onScroll, { capture: true });
      iWin.removeEventListener('scroll', onScroll);
    };
  }, [loaded, active, view, storm]);

  return (
    <iframe
      ref={ref}
      src={src}
      title="NIO Cyclone Tracker — interactive archive and analysis"
      onLoad={() => setLoaded(true)}
      className="block w-full border-0"
      style={{
        display: active ? 'block' : 'none',
        height: 'calc(100dvh - 66px)',
        backgroundColor: 'var(--page-bg)',
      }}
    />
  );
};