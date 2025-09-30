import React, { Component } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { ConfigProvider } from './contexts/ConfigContext';
import AppInitializer from './AppInitializer';

// ErrorBoundary para capturar errores de renderizado
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-screen bg-red-100 text-red-800 p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">¡Algo salió mal!</h1>
            <p className="mb-4">Lo sentimos, ha ocurrido un error inesperado en la aplicación.</p>
            {this.state.error && (
              <details className="text-left bg-red-200 p-4 rounded-md overflow-auto max-h-60">
                <summary className="font-semibold cursor-pointer">Detalles del error</summary>
                <pre className="mt-2 text-sm whitespace-pre-wrap break-words">
                  {this.state.error.toString().includes('Failed to fetch')
                    ? 'Error de conexión: No se pudo conectar con el servidor. Por favor, asegúrese de que el backend esté en ejecución y accesible.'
                    : this.state.error.toString()}
                  <br />
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}
            <button
              onClick={() => window.location.reload()}
              className="mt-6 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg"
            >
              Recargar la página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const App = () => {
  return (
    <ConfigProvider>
      <Router>
        <ErrorBoundary>
          <AppInitializer />
        </ErrorBoundary>
      </Router>
    </ConfigProvider>
  );
};

export default App;
