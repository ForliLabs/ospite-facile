"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.props.onError?.(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-100 bg-rose-50/50 py-12 px-4 text-center">
          <span className="text-4xl mb-3">⚠️</span>
          <h3 className="text-lg font-medium text-rose-700 mb-1">Qualcosa è andato storto</h3>
          <p className="text-sm text-slate-500 max-w-sm mb-4">
            {this.state.error?.message ?? "Si è verificato un errore imprevisto."}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: undefined })}
            className="px-4 py-2 bg-rose-100 text-rose-700 text-sm rounded-lg hover:bg-rose-200 transition-colors"
          >
            Riprova
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
