// src/views/SettingsView.jsx
import { FiSettings } from 'react-icons/fi';
import { useConfig } from '../contexts/ConfigContext'; // <- así


export default function SettingsView() {
  // Tu contexto debería exponer al menos estos dos:
  // - configTardios: { tipo: 'umbral_mensual' | 'porcentaje', umbral_tardios_mes: number, porcentaje_minimo: number }
  // - setConfigTardios: (updater) => void
  const { configTardios, setConfigTardios } = useConfig();

  return (
    <div className="p-6">
      <h2 className="rosen-title-4 rosen-medium text-rosen-gray mb-6 flex items-center gap-2">
        <FiSettings /> Configuración de la Aplicación
      </h2>

      {/* Configuración de Lógica de Tardíos */}
      <div className="card-rosen p-6 mb-6">
        <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4 flex items-center gap-2">
          <FiSettings /> Configuración de Análisis de Tardíos
        </h3>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <div className="flex items-start gap-3">
            <div className="text-blue-600 text-lg">⚙️</div>
            <div className="flex-1">
              <h4 className="text-sm font-medium text-blue-800 mb-2">Método de Clasificación de Trabajadores Tardíos</h4>

              <div className="space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="logicaTardios"
                    value="umbral_mensual"
                    checked={configTardios.tipo === 'umbral_mensual'}
                    onChange={(e) => setConfigTardios(prev => ({ ...prev, tipo: e.target.value }))}
                    className="mt-1"
                  />
                  <div>
                    <div className="text-sm font-medium text-blue-800">
                      Umbral Fijo de Tardíos (Recomendado)
                    </div>
                    <div className="text-xs text-blue-600 mb-2">
                      Un trabajador se considera "tardío" si llega tarde {configTardios.umbral_tardios_mes} o más veces en el período
                    </div>
                    <div className="text-xs text-blue-500 bg-blue-50 p-2 rounded border">
                      <strong>Ejemplo:</strong> Si un trabajador llega tarde 3 veces = Puntual ✅ |
                      Si llega tarde {configTardios.umbral_tardios_mes}+ veces = Tardío ❌
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-blue-600">Umbral:</span>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={configTardios.umbral_tardios_mes}
                        onChange={(e) => setConfigTardios(prev => ({
                          ...prev,
                          umbral_tardios_mes: parseInt(e.target.value) || 4
                        }))}
                        className="w-16 px-2 py-1 text-xs border border-blue-300 rounded"
                        disabled={configTardios.tipo !== 'umbral_mensual'}
                      />
                      <span className="text-xs text-blue-600">veces tarde</span>
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="logicaTardios"
                    value="porcentaje"
                    checked={configTardios.tipo === 'porcentaje'}
                    onChange={(e) => setConfigTardios(prev => ({ ...prev, tipo: e.target.value }))}
                    className="mt-1"
                  />
                  <div>
                    <div className="text-sm font-medium text-blue-800">
                      Porcentaje de Tardíos (Lógica Original)
                    </div>
                    <div className="text-xs text-blue-600">
                      Un trabajador se considera "tardío" si su porcentaje de llegadas tarde supera el {configTardios.porcentaje_minimo}%
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Botón de prueba temporal */}
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="text-xs text-yellow-800 font-medium mb-2">🧪 Prueba de Configuración</div>
            <button
              onClick={() => {
                }}
              className="px-3 py-1 bg-yellow-200 text-yellow-800 rounded text-xs hover:bg-yellow-300"
            >
              Mostrar Estado Actual en Consola
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
