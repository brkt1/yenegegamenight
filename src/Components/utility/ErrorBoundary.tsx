import * as Sentry from '@sentry/react';
import React, { Component, ReactNode } from 'react';
import Error from './Error';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null, 
      errorInfo: null 
    };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({
      error,
      errorInfo
    });
    
    // Log to Sentry with additional context
    Sentry.captureException(error, { 
      extra: { 
        componentStack: errorInfo.componentStack,
        errorType: this.getErrorType(error),
        timestamp: new Date().toISOString()
      } 
    });
  }

  getErrorType(error: Error): string {
    if (error.message.includes('removeChild') || error.message.includes('Node')) {
      return 'DOM_MANIPULATION_ERROR';
    }
    if (error.message.includes('Failed to execute')) {
      return 'EXECUTION_ERROR';
    }
    return 'UNKNOWN_ERROR';
  }

  handleRefresh = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleClearStorage = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      window.location.reload();
    } catch (err) {
      console.warn('Failed to clear storage:', err);
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      const isDomError = this.state.error?.message.includes('removeChild') || 
                        this.state.error?.message.includes('Node');
      
      return (
        <div className="flex items-center justify-center min-h-screen bg-black">
          <div className="text-center p-10 max-w-md bg-gradient-to-br from-black via-gray-900 to-black rounded-2xl border-2 border-gold-500 shadow-[0_0_30px_rgba(212,175,55,0.3)]">
            <Error 
              message={
                isDomError 
                  ? "Scanner encountered an issue. This usually happens when switching between pages quickly."
                  : "Something went wrong. Please try refreshing the page."
              } 
            />
            
            <div className="space-y-3 mt-6">
              <button
                className="relative overflow-hidden bg-black text-gold-500 font-medium py-3 px-8 rounded-lg border border-gold-500 hover:bg-gold-500 hover:text-black transition-all duration-300 group w-full"
                onClick={this.handleRefresh}
              >
                <span className="relative z-10">Refresh Page</span>
                <span className="absolute inset-0 bg-gold-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
              </button>

              {isDomError && (
                <button
                  className="relative overflow-hidden bg-gray-800 text-gold-400 font-medium py-2 px-6 rounded-lg border border-gray-600 hover:bg-gray-700 transition-all duration-300 group w-full"
                  onClick={this.handleClearStorage}
                >
                  <span className="relative z-10">Clear Cache & Refresh</span>
                  <span className="absolute inset-0 bg-gray-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                </button>
              )}

              <button
                className="relative overflow-hidden bg-gray-800 text-gold-400 font-medium py-2 px-6 rounded-lg border border-gray-600 hover:bg-gray-700 transition-all duration-300 group w-full"
                onClick={this.handleGoHome}
              >
                <span className="relative z-10">Go to Home</span>
                <span className="absolute inset-0 bg-gray-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
              </button>
            </div>

            {this.state.error && (
              <details className="mt-4 text-left text-xs text-gray-400">
                <summary className="cursor-pointer hover:text-gold-400">
                  Technical Details
                </summary>
                <div className="mt-2 p-2 bg-gray-900 rounded text-xs font-mono">
                  <div className="mb-1">
                    <strong>Error:</strong> {this.state.error.message}
                  </div>
                  {this.state.errorInfo && (
                    <div>
                      <strong>Component Stack:</strong>
                      <pre className="whitespace-pre-wrap mt-1">
                        {this.state.errorInfo.componentStack}
                      </pre>
                    </div>
                  )}
                </div>
              </details>
            )}
          </div>
        </div>
      );
    }
    
    return this.props.children;
  }
}

export default ErrorBoundary;
