import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { useEffect, useMemo } from 'react';
import { AppErrorBoundary } from './app/components/AppErrorBoundary';
import { createAppRouter } from './app/router';
import { useAuthStore } from './features/auth/store/useAuthStore';
import { usePlayerStore } from './features/player/store/usePlayerStore';
import { useShellStore } from './features/shell/store/useShellStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const router = useMemo(() => createAppRouter(), []);
  const status = useAuthStore((state) => state.status);
  const bootstrapSession = useAuthStore((state) => state.bootstrapSession);

  useEffect(() => {
    return useAuthStore.getState().registerSessionClearedHandler(() => {
      queryClient.clear();
      usePlayerStore.getState().reset();
      useShellStore.getState().selectTrack(null);
      useShellStore.getState().setQuickSearchOpen(false);
    });
  }, []);

  useEffect(() => {
    if (status === 'idle') {
      void bootstrapSession();
    }
  }, [bootstrapSession, status]);

  if (status === 'idle' || status === 'bootstrapping') {
    return (
      <main
        data-testid="auth-bootstrap-loading"
        className="min-h-dvh bg-[#09090B] text-[#F4F4F5] flex items-center justify-center p-6"
      >
        <div
          role="status"
          aria-busy="true"
          className="rounded-lg border border-white/[0.08] bg-[#121216] px-6 py-4 text-xs font-medium text-[#A1A1AA]"
        >
          Memuat sesi...
        </div>
      </main>
    );
  }

  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </AppErrorBoundary>
  );
}
