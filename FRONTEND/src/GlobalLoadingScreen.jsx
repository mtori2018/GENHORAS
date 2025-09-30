import React from 'react';

const GlobalLoadingScreen = ({ loadingProgress }) => (
  <div className="puntualidad-view" style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    padding: '40px',
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    zIndex: 9999
  }}>
    <div style={{ textAlign: 'center' }}>
      <div style={{
        width: '80px',
        height: '80px',
        border: '6px solid rgba(255,255,255,0.3)',
        borderTop: '6px solid white',
        borderRadius: '50%',
        animation: 'spin 1.2s linear infinite',
        margin: '0 auto 30px'
      }}></div>
      <h2 style={{ margin: '0 0 15px', fontSize: '28px', fontWeight: 'bold' }}>🚀 Cargando Sistema de Puntualidad</h2>
      <p style={{ margin: '0', opacity: '0.9', fontSize: '18px' }}>
        Preparando análisis de datos y opciones de filtros...
      </p>
      <div style={{ width: '80%', maxWidth: '400px', height: '10px', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: '5px', margin: '20px auto 0' }}>
        <div style={{ width: `${loadingProgress}%`, height: '100%', backgroundColor: 'white', borderRadius: '5px', transition: 'width 0.3s ease-out' }}></div>
      </div>
      <p style={{ marginTop: '10px', fontSize: '14px', opacity: '0.8' }}>{loadingProgress}% completado</p>
    </div>
    <style>{`
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `}</style>
  </div>
);

export default GlobalLoadingScreen;