import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  readonly children: ReactNode;
  readonly onReset?: () => void;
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

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error boundary isolates rendering failures cleanly without leaking sensitive state.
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
      <main className="min-h-screen bg-[#0A0B0F] text-white flex items-center justify-center p-6">
        <section
          role="alert"
          className="w-full max-w-xl border-2 border-white bg-[#161922] voktra-diagonal-cut p-8 space-y-5"
        >
          <div className="border-2 border-white bg-[#FF1E38] text-[#0A0B0F] px-4 py-2 inline-block font-black uppercase tracking-widest text-xs">
            SIGNAL INTERRUPTED
          </div>

          <h1 className="text-2xl font-black uppercase tracking-wide">
            Terjadi Kesalahan Aplikasi
          </h1>

          <p className="text-sm text-[#94A3B8]">{this.state.errorMessage}</p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="border-2 border-white bg-[#00E5FF] text-[#0A0B0F] px-5 py-2.5 text-xs font-black uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              MUAT ULANG
            </button>
            <a
              href="/"
              className="border-2 border-white bg-[#0A0B0F] text-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              KEMBALI KE HOME
            </a>
          </div>
        </section>
      </main>
    );
  }
}
