import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected application error.' };
  }

  componentDidCatch(error: Error) {
    console.error('Workspace error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6FA] dark:bg-[#06080D] text-[#0F172A] dark:text-[#F1F5FC] flex items-center justify-center p-6 font-sans">
          <div className="liquid-glass max-w-md w-full rounded-2xl p-6 space-y-4">
            <h1 className="font-display text-[20px] font-normal text-[#0F172A] dark:text-[#F1F5FC]">
              Something interrupted the workspace
            </h1>
            <p className="text-[13.5px] font-light text-slate-600 dark:text-[#94A3B8] leading-relaxed">
              Please reload the page to restore your session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#0284C7] dark:bg-[#38BDF8] dark:hover:bg-[#7DD3FC] text-white dark:text-[#06080D] text-[13px] font-medium transition-colors cursor-pointer"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
