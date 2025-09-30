import React from 'react';
import { FiX, FiClock, FiCalendar, FiAlertTriangle } from 'react-icons/fi';

const DetallesDiasTardeModal = ({ isOpen, onClose, workerLateDetails, filters }) => {
  if (!isOpen || !workerLateDetails) return null;

  // Función para formatear fecha de consulta
  const formatearFechaConsulta = () => {
    const fechaInicio = filters?.fechaInicio;
    const fechaFin = filters?.fechaFin;

    // Debug temporal para verificar qué filtros llegan
    // Si no hay filtros de fecha, mostrar mensaje genérico
    if (!fechaInicio && !fechaFin) {
      return 'Período no especificado';
    }

    // Si solo hay una fecha
    if (fechaInicio && !fechaFin) {
      return `Desde ${fechaInicio}`;
    }

    if (!fechaInicio && fechaFin) {
      return `Hasta ${fechaFin}`;
    }

    // Si hay ambas fechas, mostrar el rango completo
    if (fechaInicio && fechaFin) {
      return `${fechaInicio} al ${fechaFin}`;
    }

    return 'Período no especificado';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[90]">
      <div className="bg-white rounded-lg shadow-xl max-w-7xl w-full mx-4 max-h-[95vh] overflow-auto">
        <div className="bg-red-600 text-white p-4 flex justify-between items-center">
          <h2 className="text-xl font-bold">Detalles de Días Tarde - {workerLateDetails.nombre}</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200"
          >
            <FiX className="text-2xl" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="mb-4">
            <p className="text-gray-600">
              Período consultado: {formatearFechaConsulta()}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
              <div className="bg-red-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-red-600">{workerLateDetails.totalDiasTarde}</div>
                <div className="text-sm text-red-600">Total Días Tarde</div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {workerLateDetails.totalDiasTarde > 0 ?
                    (workerLateDetails.totalMinutosTarde / workerLateDetails.totalDiasTarde).toFixed(1) :
                    '0'
                  }
                </div>
                <div className="text-sm text-orange-600">Promedio Minutos</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-yellow-600">{workerLateDetails.peorRetraso}</div>
                <div className="text-sm text-yellow-600">Peor Retraso (min)</div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-purple-600">{workerLateDetails.totalMinutosTarde}</div>
                <div className="text-sm text-purple-600">Total Minutos Tarde</div>
              </div>
            </div>
          </div>

          {/* Lista detallada de días tarde */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <FiCalendar className="text-red-600" />
              Historial de Días Tarde ({workerLateDetails.totalDiasTarde} días)
            </h4>
            
            {workerLateDetails.diasTarde && workerLateDetails.diasTarde.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white rounded-lg overflow-hidden">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Fecha
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Entrada
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Retraso
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Salida
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Ajuste de Salida
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {workerLateDetails.diasTarde
                      .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
                      .map((dia, index) => {
                        // Calcular diferencia de permanencia
                        const calcularDiferenciaPermanencia = () => {
                          if (!dia.horario_progr_salida || !dia.horario_real_salida) {
                            return { diferencia: 0, texto: 'N/A' };
                          }

                          try {
                            // Convertir horarios a minutos para calcular diferencia
                            const convertirAMinutos = (hora) => {
                              const [h, m] = hora.split(':').map(Number);
                              return h * 60 + m;
                            };

                            const salidaProgramadaMin = convertirAMinutos(dia.horario_progr_salida);
                            const salidaRealMin = convertirAMinutos(dia.horario_real_salida);
                            const diferencia = salidaRealMin - salidaProgramadaMin;

                            if (diferencia > 0) {
                              return { diferencia, texto: `+${diferencia} min`, color: 'text-green-600' };
                            } else if (diferencia < 0) {
                              return { diferencia, texto: `${diferencia} min`, color: 'text-red-600' };
                            } else {
                              return { diferencia: 0, texto: 'Puntual', color: 'text-blue-600' };
                            }
                          } catch (error) {
                            return { diferencia: 0, texto: 'Error', color: 'text-gray-500' };
                          }
                        };

                        const permanencia = calcularDiferenciaPermanencia();

                        return (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-800">
                                {dia.fecha}
                              </div>
                              <div className="text-xs text-gray-500">
                                {dia.dia_semana || 'N/A'}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-sm">
                                <div className="text-gray-600">
                                  Prog: {dia.horario_progr_entrada || 'N/A'}
                                </div>
                                <div className="text-gray-800 font-medium">
                                  Real: {dia.horario_real_entrada || 'N/A'}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-lg font-bold text-red-600">
                                +{dia.minutos_tarde_entrada} min
                              </div>
                              <div className="text-xs text-gray-500">tarde</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-sm">
                                <div className="text-gray-600">
                                  Prog: {dia.horario_progr_salida || 'N/A'}
                                </div>
                                <div className="text-gray-800 font-medium">
                                  Real: {dia.horario_real_salida || 'N/A'}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className={`text-lg font-bold ${permanencia.color}`}>
                                {permanencia.texto}
                              </div>
                              <div className="text-xs text-gray-500">Ajuste de Salida</div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center text-gray-500 py-4">
                No se encontraron días tarde en el período consultado
              </div>
            )}
          </div>

          {/* Información adicional */}
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
              <FiAlertTriangle className="text-blue-600" />
              Información del Trabajador
            </h4>
            <div className="text-sm text-blue-700 space-y-1">
              <div><strong>RUT:</strong> {workerLateDetails.rut}</div>
              <div><strong>Centro de Costo:</strong> {workerLateDetails.centro_costo}</div>
              {workerLateDetails.totalDiasTarde > 0 && (
                <div><strong>Frecuencia de Atrasos:</strong> {workerLateDetails.totalDiasTarde} días en el período consultado</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetallesDiasTardeModal;