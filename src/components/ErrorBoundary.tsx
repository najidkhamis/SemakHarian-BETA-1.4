import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ralat tidak dijangka telah berlaku.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-5">
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4">
            <h1 className="font-display text-xl font-bold text-on-surface">
              Maaf, berlaku gangguan sementara
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Sila muat semula halaman ini untuk menyambung semula sesi
              SemakHarian anda.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors"
            >
              Muat Semula
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
