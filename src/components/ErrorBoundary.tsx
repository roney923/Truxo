import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error inside TRUXO runtime:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReset = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black flex items-center justify-center p-6 text-white font-sans selection:bg-amber-500 selection:text-black">
          <div className="max-w-md w-full bg-zinc-950 border-2 border-zinc-900 rounded-2xl p-6 text-center space-y-5 shadow-2xl">
            <div className="w-14 h-14 bg-amber-500/10 border border-amber-500/30 rounded-full flex items-center justify-center mx-auto text-amber-500">
              <ShieldAlert className="w-7 h-7" />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-xl font-extrabold uppercase tracking-tight text-white leading-tight">
                TRUXO Cockpit Restored
              </h1>
              <p className="text-zinc-400 text-xs leading-relaxed max-w-sm mx-auto">
                An unexpected state parsing mismatch was isolated by safety shields. Don't worry, your data and escrows remain completely secure.
              </p>
            </div>

            {this.state.error && (
              <div className="bg-zinc-900 border border-zinc-850 p-3 rounded-lg text-left max-h-36 overflow-y-auto">
                <span className="text-[10px] font-mono text-amber-500 font-bold uppercase tracking-wider block mb-1">
                  Diagnostics Log
                </span>
                <p className="text-[10px] font-mono text-zinc-300 leading-normal break-all">
                  {this.state.error.toString()}
                </p>
              </div>
            )}

            <button
              onClick={this.handleReset}
              className="w-full bg-amber-500 hover:bg-amber-400 text-black py-2.5 px-4 rounded-xl text-xs font-bold uppercase mt-6 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 shadow-lg shadow-amber-500/10"
            >
              <RefreshCw className="w-4 h-4" /> Reset Portal Cockpit
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
