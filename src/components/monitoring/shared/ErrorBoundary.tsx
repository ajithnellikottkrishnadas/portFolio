import React, { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error boundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-400/10 backdrop-blur-xl p-6">
            <h3 className="text-lg font-semibold text-rose-300 mb-2">Something went wrong</h3>
            <p className="text-sm text-rose-200">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <details className="mt-3 text-xs text-rose-100 opacity-70">
              <summary>Details</summary>
              <pre className="mt-2 overflow-auto">{this.state.error?.stack}</pre>
            </details>
          </div>
        )
      );
    }

    return this.props.children;
  }
}
