import { Component, ErrorInfo, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado al cargar el ring.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Clash of Titans ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-full flex-col items-center justify-center bg-[#090A0D] p-6 text-center text-white">
          <h1 className="font-display text-3xl font-extrabold text-amber-400">
            CLASH OF TITANS BOXING
          </h1>
          <p className="mt-2 max-w-md text-sm text-zinc-300">
            Ocurrió un error al iniciar la vista: {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-amber-500 px-6 py-3 font-display text-lg font-extrabold text-black hover:bg-amber-400"
          >
            RECARGAR JUEGO
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>,
);
