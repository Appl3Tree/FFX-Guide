import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ViewBoundaryProps {
  viewName: string;
  children: ReactNode;
}

interface ViewBoundaryState {
  hasError: boolean;
  message: string;
}

export class ViewBoundary extends Component<ViewBoundaryProps, ViewBoundaryState> {
  override state: ViewBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ViewBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error interrupted this panel.',
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[FFX Guide] ViewBoundary caught error in ${this.props.viewName}:`, error, info);
  }

  override componentDidUpdate(prevProps: ViewBoundaryProps): void {
    if (prevProps.viewName !== this.props.viewName && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <section className="ff10-window p-6" role="alert">
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-0.5 h-6 w-6 shrink-0 text-rose-700 dark:text-rose-300"
            aria-hidden="true"
          />
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-ink">
              Unable to display {this.props.viewName}
            </h2>
            <p className="text-sm text-ink-secondary">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="ff10-btn-primary"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry Panel</span>
            </button>
          </div>
        </div>
      </section>
    );
  }
}
