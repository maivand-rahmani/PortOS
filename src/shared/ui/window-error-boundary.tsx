"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

type WindowErrorBoundaryProps = {
  appName: string;
  windowTitle: string;
  children: ReactNode;
  onClose?: () => void;
};

type WindowErrorBoundaryState = {
  hasError: boolean;
  retryKey: number;
};

export class WindowErrorBoundary extends Component<
  WindowErrorBoundaryProps,
  WindowErrorBoundaryState
> {
  state: WindowErrorBoundaryState = {
    hasError: false,
    retryKey: 0,
  };

  static getDerivedStateFromError(): WindowErrorBoundaryState {
    return {
      hasError: true,
      retryKey: 0,
    };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {}

  private handleRetry = () => {
    this.setState((state) => ({
      hasError: false,
      retryKey: state.retryKey + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-4 bg-mac-content px-6 text-center text-mac-label">
          <div className="space-y-2">
            <p className="font-semibold text-mac-secondary">
              App crashed
            </p>
            <h3 className="text-[17px] font-semibold">{this.props.windowTitle}</h3>
            <p className="max-w-sm text-mac-secondary">
              {this.props.appName} hit a render error. The rest of PortOS is still running.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleRetry}
              className="h-7 rounded-md bg-accent px-3 text-white"
            >
              Retry app
            </button>

            {this.props.onClose ? (
              <button
                type="button"
                onClick={this.props.onClose}
                className="h-7 rounded-md bg-mac-fill px-3"
              >
                Close window
              </button>
            ) : null}
          </div>
        </div>
      );
    }

    return <div key={this.state.retryKey} className="h-full">{this.props.children}</div>;
  }
}
