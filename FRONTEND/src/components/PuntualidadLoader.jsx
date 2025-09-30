import React from 'react';
import { FiClock, FiBarChart2, FiUsers, FiTrendingUp, FiDatabase, FiRefreshCw } from 'react-icons/fi';

const PuntualidadLoader = ({ progress = 0, onRetry = null, error = null }) => {
  // Definir etapas de carga con sus rangos de progreso
  const stages = [
    { 
      icon: FiDatabase, 
      text: 'Iniciando conexión...',
      min: 0,
      max: 10,
      color: 'text-blue-500'
    },
    {
      icon: FiClock,
      text: 'Cargando Sistema de Puntualidad',
      min: 10,
      max: 40,
      color: 'text-green-500'
    },
    {
      icon: FiUsers,
      text: 'Preparando análisis de datos y opciones de filtros...',
      min: 40,
      max: 80,
      color: 'text-purple-500'
    },
    {
      icon: FiBarChart2,
      text: 'Cargando datos de trabajadores...',
      min: 80,
      max: 95,
      color: 'text-orange-500'
    },
    {
      icon: FiTrendingUp,
      text: 'Finalizando...',
      min: 95,
      max: 100,
      color: 'text-indigo-500'
    }
  ];

  // Determinar etapa actual basada en el progreso
  const currentStage = stages.find(s => progress >= s.min && progress <= s.max) || stages[0];
  const Icon = currentStage.icon;

  // Calcular progreso relativo dentro de la etapa actual
  const stageProgress = currentStage ? 
    ((progress - currentStage.min) / (currentStage.max - currentStage.min)) * 100 : 0;

  // Si hay error, mostrar pantalla de error
  if (error) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-red-50 to-pink-100 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
          {/* Error Header */}
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiRefreshCw className="text-2xl text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Error de Carga
            </h2>
            <p className="text-gray-600 mb-4">
              No se pudieron cargar los datos de puntualidad
            </p>
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>

          {/* Retry Button */}
          {onRetry && (
            <button
              onClick={onRetry}
              className="w-full bg-red-600 text-white py-3 px-4 rounded-lg hover:bg-red-700 transition-colors font-medium flex items-center justify-center gap-2"
            >
              <FiRefreshCw className="text-lg" />
              Reintentar Carga
            </button>
          )}
        </div>
      </div>
    );
  }

  // Pantalla de carga normal
  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 relative">
            <FiClock className="text-2xl text-blue-600" />
            {/* Animación de pulso */}
            <div className="absolute inset-0 bg-blue-200 rounded-full animate-ping opacity-20"></div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Cargando Análisis de Puntualidad
          </h2>
          <p className="text-gray-600">
            Preparando datos de los últimos 3 meses...
          </p>
        </div>

        {/* Progress Bar Principal */}
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Progreso General</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-blue-500 to-indigo-600 h-3 rounded-full transition-all duration-500 ease-out relative"
              style={{ width: `${progress}%` }}
            >
              {/* Efecto de brillo */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-30 animate-pulse"></div>
            </div>
          </div>
        </div>

        {/* Current Stage */}
        <div className="mb-6">
          <div className="flex items-center justify-center text-gray-700 mb-3">
            <Icon className={`text-xl mr-3 ${currentStage.color} animate-pulse`} />
            <span className="text-sm font-medium">{currentStage.text}</span>
          </div>
          
          {/* Progress Bar de la Etapa Actual */}
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ease-out bg-gradient-to-r ${
                currentStage.color.includes('blue') ? 'from-blue-400 to-blue-600' :
                currentStage.color.includes('green') ? 'from-green-400 to-green-600' :
                currentStage.color.includes('purple') ? 'from-purple-400 to-purple-600' :
                currentStage.color.includes('orange') ? 'from-orange-400 to-orange-600' :
                'from-indigo-400 to-indigo-600'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, stageProgress))}%` }}
            />
          </div>
        </div>

        {/* Stats Preview */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-3 border">
            <div className="text-lg font-bold text-gray-600">3</div>
            <div className="text-xs text-gray-500">Meses</div>
          </div>
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-3 border">
            <div className="text-lg font-bold text-gray-600">~1K</div>
            <div className="text-xs text-gray-500">Trabajadores</div>
          </div>
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-3 border">
            <div className="text-lg font-bold text-gray-600">~50K</div>
            <div className="text-xs text-gray-500">Registros</div>
          </div>
        </div>

        {/* Indicadores de Etapas */}
        <div className="mt-6 flex justify-center space-x-2">
          {stages.map((stage, index) => {
            const isCompleted = progress > stage.max;
            const isCurrent = progress >= stage.min && progress <= stage.max;
            
            return (
              <div
                key={index}
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  isCompleted ? 'bg-green-500' :
                  isCurrent ? 'bg-blue-500 animate-pulse' :
                  'bg-gray-300'
                }`}
              />
            );
          })}
        </div>

        {/* Footer con información adicional */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            Los datos se almacenarán localmente para mejorar el rendimiento
          </p>
        </div>
      </div>
    </div>
  );
};

export default PuntualidadLoader;
