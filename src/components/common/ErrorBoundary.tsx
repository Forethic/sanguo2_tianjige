import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[Tianjige ErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-screen w-screen items-center justify-center wood-surface p-6 text-ink-primary">
          <div className="card-surface ornate-frame max-w-lg rounded-xl p-6 text-center space-y-3">
            <h1 className="font-serif-cn text-lg font-bold text-gold-bright">
              天机阁界面渲染异常
            </h1>
            <p className="rounded-lg border border-cinnabar/50 bg-surface-base p-3 text-left font-mono text-xs text-cinnabar-bright break-all">
              {this.state.error.message || String(this.state.error)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-cinnabar rounded-lg px-4 py-2 text-xs font-bold"
            >
              重新加载界面
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
