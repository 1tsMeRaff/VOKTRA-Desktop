import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  readonly children: ReactNode;
  readonly onReset?: () => void;
  readonly onError?: (error: Error, info: ErrorInfo) => void;
}

interface AppErrorBoundaryState {
  readonly hasError: boolean;
  readonly errorMessage: string;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  override state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    const fallbackMessage =
      'Terjadi kesalahan rendering yang tidak terduga. Silakan muat ulang aplikasi.';
    if (import.meta.env.PROD) {
      return {
        hasError: true,
        errorMessage: fallbackMessage,
      };
    }
    return {
      hasError: true,
      errorMessage:
        error.message.trim().length > 0 ? error.message : fallbackMessage,
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
    if (!import.meta.env.PROD) {
      console.error('[AppErrorBoundary]', {
        name: error.name,
        message: error.message,
        componentStack: info.componentStack,
      });
    }
  }

  private readonly handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.assign('/');
    }
  };

  override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="min-h-dvh bg-[#121212] text-[#FFFFFF] flex items-center justify-center p-6">
        <section
          role="alert"
          className="w-full max-w-xl rounded-[8px] voktra-card p-8 space-y-5"
        >
          <div className="inline-flex items-center rounded-full border border-[#FB7185] bg-[#FB7185]/15 text-[#FB7185] px-3 py-1 text-xs font-semibold">
            Error Aplikasi
          </div>

          <h1 className="text-[clamp(1.375rem,2.4vw,1.75rem)] font-bold tracking-[-0.025em] text-[#FFFFFF]">
            Terjadi Kesalahan Aplikasi
          </h1>

          <p className="text-sm text-[#B3B3B3]">{this.state.errorMessage}</p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center min-h-11 rounded-full px-6 py-2.5 text-xs font-bold cursor-pointer transition-transform voktra-motion-fast hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              style={{
                backgroundColor: 'var(--voktra-accent, #0000EE)',
                color: 'var(--voktra-on-accent, #FFFFFF)',
              }}
            >
              Muat Ulang
            </button>
            <a
              href="/"
              className="inline-flex items-center min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-6 py-2.5 text-xs font-semibold hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            >
              Kembali ke Beranda
            </a>
          </div>
        </section>
      </main>
    );
  }
}
