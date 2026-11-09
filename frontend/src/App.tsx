import { useCallback, useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { FolderCog, Plus, Settings } from "lucide-react";
import { Login } from "./components/Login";
import { SpeedBar } from "./components/SpeedBar";
import { TorrentTable } from "./components/TorrentTable";
import { BulkBar } from "./components/BulkBar";
import { DetailDrawer } from "./components/DetailDrawer";
import { AddDialog } from "./components/AddDialog";
import { OrganizeDialog } from "./components/OrganizeDialog";
import { PrefsDialog } from "./components/PrefsDialog";
import { SearchPanel } from "./components/SearchPanel";
import { RssPanel } from "./components/RssPanel";
import { LogPanel } from "./components/LogPanel";
import { RulesPanel } from "./components/RulesPanel";
import { useQbSync, resetSyncState, siteInfoFor } from "./hooks/useQbSync";
import { presetFor } from "./lib/seedPresets";
import { apiFetch } from "./lib/api";
import type { Torrent } from "./types";

const qc = new QueryClient();

const VIEWS = ["torrents", "search", "rss", "logs", "rules"] as const;
type View = (typeof VIEWS)[number];
const VIEW_LABELS: Record<View, string> = {
  torrents: "Torrents",
  search: "Search",
  rss: "RSS",
  logs: "Logs",
  rules: "Rules",
};

function Shell() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [isV5, setIsV5] = useState(true);
  const [selection, setSelection] = useState<string[]>([]);
  const [open, setOpen] = useState<Torrent | null>(null);
  const [adding, setAdding] = useState(false);
  const [showOrganize, setShowOrganize] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [view, setView] = useState<View>("torrents");
  const [notice, setNotice] = useState<string | null>(null);
  // Responsive only: desktop path ignores this (base styles untouched).
  const [isMobile, setIsMobile] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(max-width: 768px)").matches,
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const check = useCallback(async () => {
    try {
      const s = await apiFetch<{ loggedIn: boolean; isV5?: boolean; degraded?: boolean; error?: string }>("/api/session/status");
      setAuthed(s.loggedIn);
      setNotice(s.loggedIn ? null : (s.error ?? null));
      if (s.isV5 !== undefined) setIsV5(s.isV5);
    } catch {
      setAuthed(false);
      setNotice(null);
    }
  }, []);

  // Whether any sync payload has arrived this session. Distinguishes
  // externally-removed torrents (close drawer/prune selection) from the
  // not-yet-loaded first poll. O(1) memory — a prior Set-of-all-hashes design
  // grew with history and re-scanned every 2s poll.
  const loadedOnce = useRef(false);

  useEffect(() => {
    void check();
    const h = () => {
      loadedOnce.current = false;
      setAuthed(false);
      setOpen(null);
      setAdding(false);
      setShowOrganize(false);
      setShowPrefs(false);
      setView("torrents");
      setSelection([]);
      setNotice("Session expired — please log in again.");
      resetSyncState();
    };
    window.addEventListener("veneer:unauthorized", h);
    return () => window.removeEventListener("veneer:unauthorized", h);
  }, [check]);

  const sync = useQbSync(!authed);

  useEffect(() => {
    const torrents = sync.torrents;
    if (Object.keys(torrents).length > 0) loadedOnce.current = true;
    if (!loadedOnce.current) return;
    if (open && !torrents[open.hash]) setOpen(null);
    setSelection((sel) => {
      if (sel.length === 0) return sel;
      const pruned = sel.filter((h) => torrents[h]);
      return pruned.length === sel.length ? sel : pruned;
    });
  }, [sync.torrents, open]);

  // Re-resolve the open torrent from the live store each poll so the drawer
  // header never shows a stale snapshot taken at click time.
  const openLive = open ? (sync.torrents[open.hash] ?? open) : null;

  // Kind-matched seed preset default: majority kind across the selection
  // (unknowns don't vote). Recomputed per render — cheap over selections.
  const suggestedPresetId = (() => {
    if (selection.length === 0) return undefined;
    let priv = 0,
      pub = 0;
    for (const h of selection) {
      const t = sync.torrents[h];
      if (!t) continue;
      const k = siteInfoFor(t).kind;
      if (k === "private") priv++;
      else if (k === "public") pub++;
    }
    if (priv === 0 && pub === 0) return undefined;
    return presetFor(priv >= pub ? "private" : "public").id;
  })();

  async function logout() {
    await apiFetch("/api/session/logout", { method: "POST" }).catch(() => undefined);
    loadedOnce.current = false;
    setAuthed(false);
    setOpen(null);
    setAdding(false);
    setShowOrganize(false);
    setShowPrefs(false);
    setView("torrents");
    setSelection([]);
    resetSyncState();
  }

  if (authed === null) {
    return (
      <div style={styles.loadingWrap}>
        <Spinner size="lg" label="Loading…" />
      </div>
    );
  }
  if (!authed) return <Login notice={notice} onDone={(info) => { setIsV5(info.isV5); setNotice(null); setAuthed(true); }} />;

  return (
    <div style={{ background: "var(--color-background-body, #0b0e14)", minHeight: "100vh", overflowX: "clip", maxWidth: "100vw" }}>
      <SpeedBar s={sync.serverState} onLogout={logout} />
      <div style={{ ...styles.navRow, padding: isMobile ? "8px 12px 0" : "8px 16px 0" }}>
        <div style={styles.navTabs}>
          <TabList
            value={view}
            onChange={(v) => setView(v as View)}
            size="sm"
            hasDivider
            aria-label="Views"
          >
            {VIEWS.map((v) => (
              <Tab key={v} value={v} label={VIEW_LABELS[v]} />
            ))}
          </TabList>
        </div>
        <HStack gap={1} vAlign="center" wrap="wrap">
          <IconButton
            label="Preferences"
            icon={<Icon icon={Settings} />}
            variant="ghost"
            size="sm"
            tooltip="Preferences"
            onClick={() => setShowPrefs(true)}
          />
          {view === "torrents" && (
            <>
              <IconButton
                label="Organize categories and tags"
                icon={<Icon icon={FolderCog} />}
                variant="ghost"
                size="sm"
                tooltip="Organize categories and tags"
                onClick={() => setShowOrganize(true)}
              />
              <Button
                variant="primary"
                size="sm"
                label="Add torrent"
                icon={<Icon icon={Plus} />}
                onClick={() => setAdding(true)}
              >
                Add
              </Button>
            </>
          )}
        </HStack>
      </div>
      {sync.error && (
        <div style={{ padding: isMobile ? "8px 12px 0" : "8px 16px 0" }}>
          <Banner status="error" title="Sync error" description={sync.error} role="alert" />
        </div>
      )}
      <main>
        {view === "torrents" && (
          <>
            <TorrentTable torrents={sync.torrentList} selection={selection} onSelection={setSelection} onOpen={setOpen} siteOf={(t) => siteInfoFor(t)} loading={sync.rid === 0 && sync.torrentList.length === 0 && !sync.error} syncError={sync.error} isV5={isV5} />
            <BulkBar
              selection={selection}
              isV5={isV5}
              onClear={() => setSelection([])}
              onDone={sync.refetch}
              onDeleted={(hashes) => setOpen((o) => (o && hashes.includes(o.hash) ? null : o))}
              suggestedPresetId={suggestedPresetId}
            />
            <DetailDrawer torrent={openLive} onClose={() => setOpen(null)} />
          </>
        )}
        {view === "search" && (
          <div style={{ padding: isMobile ? "8px 12px" : "8px 16px" }}>
            <SearchPanel maxHeight="70vh" />
          </div>
        )}
        {view === "rss" && (
          <div style={{ padding: isMobile ? "8px 12px" : "8px 16px" }}>
            <RssPanel maxHeight="70vh" />
          </div>
        )}
        {view === "logs" && (
          <div style={{ padding: isMobile ? "8px 12px" : "8px 16px" }}>
            <LogPanel maxHeight="70vh" />
          </div>
        )}
        {view === "rules" && (
          <div style={{ padding: isMobile ? "8px 12px" : "8px 16px" }}>
            <RulesPanel maxHeight="70vh" />
          </div>
        )}
      </main>
      {adding && (
        <AddDialog categories={sync.categories} isV5={isV5} onClose={() => setAdding(false)} onDone={sync.refetch} />
      )}
      {showOrganize && (
        <OrganizeDialog categories={sync.categories} tags={sync.tags} onClose={() => setShowOrganize(false)} onDone={sync.refetch} />
      )}
      {showPrefs && (
        <PrefsDialog onClose={() => setShowPrefs(false)} onDone={sync.refetch} />
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  loadingWrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh",
    background: "var(--color-background-body, #0b0e14)",
  },
  navRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  navTabs: {
    flex: "1 1 280px",
    minWidth: 0,
  },
};

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <Shell />
    </QueryClientProvider>
  );
}
