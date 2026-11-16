'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-[#2b2b2b] flex items-center justify-center p-4">
          <div className="bg-[#4a3d32] border-4 border-red-600 rounded-lg p-8 max-w-2xl w-full">
            <h2 className="text-2xl font-bold text-red-400 font-mono mb-4">
              ⚠️ Something went wrong
            </h2>
            <p className="text-[#f5f0e6] font-mono mb-4">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-6 py-3 bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] rounded font-bold font-mono uppercase hover:scale-105 transition-transform"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}




