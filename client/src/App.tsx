import { useCallback, useEffect, useState } from 'react';
import type { PublicBoard } from '@shared/types';
import { listBoards } from './api';
import { BoardView } from './components/BoardView';
import { CreateBoardModal } from './components/CreateBoardModal';
import { Header } from './components/Header';
import { HomeHub } from './components/HomeHub';
import { I18nProvider, useI18n } from './i18n';

function parseBoardSlugFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/b\/([^/]+)\/?$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function AppShell() {
  const { t } = useI18n();
  const [routeSlug, setRouteSlug] = useState<string | null>(() =>
    parseBoardSlugFromPath(window.location.pathname)
  );
  const [boards, setBoards] = useState<PublicBoard[]>([]);
  const [loadingBoards, setLoadingBoards] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  // Header board controls
  const [boardMeta, setBoardMeta] = useState<{
    title: string;
    isLive: boolean;
    isHost: boolean;
  }>({ title: '', isLive: false, isHost: false });
  const [qrOpen, setQrOpen] = useState(false);
  const [hostOpen, setHostOpen] = useState(false);

  const loadBoards = useCallback(async () => {
    setLoadingBoards(true);
    try {
      const res = await listBoards();
      setBoards(res.boards);
    } catch {
      // keep existing
    } finally {
      setLoadingBoards(false);
    }
  }, []);

  useEffect(() => {
    void loadBoards();
  }, [loadBoards, routeSlug]);

  useEffect(() => {
    const onPopState = () => {
      setRouteSlug(parseBoardSlugFromPath(window.location.pathname));
      setQrOpen(false);
      setHostOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateHome = () => {
    window.history.pushState({}, '', '/');
    setRouteSlug(null);
    setQrOpen(false);
    setHostOpen(false);
  };

  const navigateBoard = (slug: string) => {
    window.history.pushState({}, '', `/b/${encodeURIComponent(slug)}`);
    setRouteSlug(slug);
    setQrOpen(false);
    setHostOpen(false);
  };

  const handleHeaderMeta = useCallback(
    (meta: { title: string; isLive: boolean; isHost: boolean }) => {
      setBoardMeta(meta);
    },
    []
  );

  return (
    <div className="semi-paper-canvas flex min-h-screen flex-col">
      <Header
        mode={routeSlug ? 'board' : 'home'}
        boardTitle={boardMeta.title}
        isLive={boardMeta.isLive}
        isHost={boardMeta.isHost}
        onGoHome={navigateHome}
        onCreateBoard={() => setCreateOpen(true)}
        onOpenQr={() => setQrOpen(true)}
        onOpenHost={() => setHostOpen(true)}
      />

      <div className="flex-1">
        {routeSlug ? (
          <BoardView
            slug={routeSlug}
            onGoHome={navigateHome}
            onHeaderMeta={handleHeaderMeta}
            qrOpen={qrOpen}
            setQrOpen={setQrOpen}
            hostOpen={hostOpen}
            setHostOpen={setHostOpen}
          />
        ) : (
          <HomeHub
            boards={boards}
            loading={loadingBoards}
            onOpenBoard={navigateBoard}
            onCreateBoard={() => setCreateOpen(true)}
          />
        )}
      </div>

      <footer className="border-t border-[#E7E1D7]/70 py-5 text-center text-[11px] text-[#8C8F8B]">
        {t.footerNote}
      </footer>

      {createOpen ? (
        <CreateBoardModal
          onClose={() => setCreateOpen(false)}
          onCreated={(board) => {
            setCreateOpen(false);
            navigateBoard(board.slug);
          }}
        />
      ) : null}
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppShell />
    </I18nProvider>
  );
}
