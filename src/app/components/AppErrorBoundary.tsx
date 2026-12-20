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
      <main className="min-h-dvh bg-[#09090B] text-[#F4F4F5] flex items-center justify-center p-6">
        <section
          role="alert"
          className="w-full max-w-xl rounded-lg border border-white/[0.08] bg-[#121216] p-8 space-y-5"
        >
          <div className="inline-flex items-center rounded-full border border-[#FB7185]/40 bg-[#FB7185]/15 text-[#FB7185] px-3 py-1 text-xs font-medium">
            Error Aplikasi
          </div>

          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
            Terjadi Kesalahan Aplikasi
          </h1>

          <p className="text-sm text-[#A1A1AA]">{this.state.errorMessage}</p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center min-h-11 rounded-md px-5 py-2.5 text-xs font-semibold cursor-pointer transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              style={{
                backgroundColor: 'var(--voktra-accent, #22D3EE)',
                color: 'var(--voktra-on-accent, #09090B)',
              }}
            >
              Muat Ulang
            </button>
            <a
              href="/"
              className="inline-flex items-center min-h-11 rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-5 py-2.5 text-xs font-medium hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
            >
              Kembali ke Beranda
            </a>
          </div>
        </section>
      </main>
    );
  }
}
