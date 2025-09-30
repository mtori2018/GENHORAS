import { useState, useEffect } from 'react';
import { FiCalendar } from 'react-icons/fi';

const HistorialDetalladoModal = ({ 
  isOpen, 
  onClose, 
  data, 
  onOpenWorkerModal 
}) => {
  // Estados para paginación de tabla detallada
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage] = useState(20);

  // Estados para filtros de tabla
  const [tableFilters, setTableFilters] = useState({
    trabajador: '',
    fecha: '',
    centroCosto: '',
    estado: ''
  });

  // Función para filtrar y ordenar datos de la tabla
  const filterTableData = (rawData) => {
    if (!rawData || rawData.length === 0) return [];

    // Función para ordenar por día de la semana
    const ordenarPorDiaSemana = (data) => {
      const ordenDias = {
        'LUNES': 1,
        'MARTES': 2,
        'MIÉRCOLES': 3,
        'MIERCOLES': 3, // Variante sin tilde
        'JUEVES': 4,
        'VIERNES': 5,
        'SÁBADO': 6,
        'SABADO': 6, // Variante sin tilde
        'DOMINGO': 7
      };

      return data.sort((a, b) => {
        // Primero ordenar por fecha (descendente - más reciente primero)
        const fechaA = new Date(a.fecha || '1900-01-01');
        const fechaB = new Date(b.fecha || '1900-01-01');
        
        if (fechaA.getTime() !== fechaB.getTime()) {
          return fechaB - fechaA; // Orden descendente por fecha
        }

        // Si es la misma fecha, ordenar por día de semana
        const diaA = (a.dia_semana || '').toUpperCase();
        const diaB = (b.dia_semana || '').toUpperCase();
        const ordenA = ordenDias[diaA] || 8;
        const ordenB = ordenDias[diaB] || 8;
        
        return ordenA - ordenB;
      });
    };

    // Filtrar datos
    const filteredData = rawData.filter(row => {
      // Filtro por trabajador (nombre o RUT)
      if (tableFilters.trabajador) {
        const trabajadorText = `${row.nombre} ${row.rut}`.toLowerCase();
        if (!trabajadorText.includes(tableFilters.trabajador.toLowerCase())) {
          return false;
        }
      }

      // Filtro por fecha
      if (tableFilters.fecha) {
        if (!row.fecha || !row.fecha.includes(tableFilters.fecha)) {
          return false;
        }
      }

      // Filtro por centro de costo (búsqueda parcial)
      if (tableFilters.centroCosto) {
        if (!row.centro_costo || !row.centro_costo.toLowerCase().includes(tableFilters.centroCosto.toLowerCase())) {
          return false;
        }
      }

      // Filtro por estado
      if (tableFilters.estado) {
        let estado = '';
        const esLibre = row.horario_progr_entrada === 'LIBRE' ||
                       row.horario_progr_entrada === 'libre' ||
                       row.horario_progr_entrada === 'FESTIVO' ||
                       row.horario_progr_entrada === 'festivo' ||
                       (row.horario_progr_entrada && row.horario_progr_entrada.toLowerCase().includes('libre')) ||
                       (row.horario_progr_entrada && row.horario_progr_entrada.toLowerCase().includes('festivo'));

        if (!row.horario_progr_entrada) {
            estado = 'SIN DATOS';
        } else if (esLibre) {
          if (row.horario_real_entrada && row.horario_real_salida) {
            estado = 'EXTRA';
          } else {
            estado = 'LIBRE';
          }
        } else if (row.llego_temprano_entrada) {
          estado = 'TEMPRANO';
        } else if (row.minutos_tarde_entrada > 0 && row.horario_progr_entrada) {
          estado = 'TARDE';
        } else if (row.horario_progr_entrada && row.horario_real_entrada) {
          estado = 'PUNTUAL';
        } else if (row.horario_real_entrada && row.horario_real_entrada.startsWith('@')) {
          estado = 'ALTERADO';
        } else if (row.horario_progr_entrada && !row.horario_real_entrada && !row.horario_real_salida && !esLibre) {
          estado = 'AUSENTE';
        } else {
          estado = 'SIN DATOS';
        }

        if (tableFilters.estado === 'ALTERADO') {
          if (!(row.horario_real_entrada && row.horario_real_entrada.startsWith('@'))) {
            return false;
          }
        } else if (tableFilters.estado.toLowerCase() === 'tarde' && !row.horario_progr_entrada) {
          return false;
        }
        
        if (tableFilters.estado && estado.toLowerCase() !== tableFilters.estado.toLowerCase()) {
          return false;
        }
        
        if (!estado.toLowerCase().includes(tableFilters.estado.toLowerCase())) {
          return false;
        }
      }

      return true;
    });

    // Aplicar ordenamiento por día de la semana
    return ordenarPorDiaSemana(filteredData);
  };

  // Resetear página cuando cambien los datos o filtros
  useEffect(() => {
    setCurrentPage(1);
  }, [data, tableFilters]);

  // Función para obtener fechas únicas disponibles
  const getAvailableDates = () => {
    if (!data?.rawData) return [];
    const dates = [...new Set(data.rawData.map(item => item.fecha))];
    return dates.sort();
  };

  // Función para obtener centros de costo únicos disponibles
  const getAvailableCentrosCosto = () => {
    if (!data?.rawData) return [];
    const centros = [...new Set(data.rawData.map(item => item.centro_costo).filter(Boolean))];
    return centros.sort();
  };

  if (!isOpen) return null;

  // Aplicar filtros y calcular paginación
  const filteredData = filterTableData(data?.rawData || []);
  const totalRecords = filteredData.length;
  const totalPages = Math.ceil(totalRecords / recordsPerPage);
  const startIndex = (currentPage - 1) * recordsPerPage;
  const endIndex = startIndex + recordsPerPage;
  const currentRecords = filteredData.slice(startIndex, endIndex);

  // Contar marcas alteradas (que contienen "@")
  const marcasAlteradasEntrada = filteredData.filter(
    row => row.horario_real_entrada && row.horario_real_entrada.includes('@')
  ).length;

  const marcasAlteradasSalida = filteredData.filter(
    row => row.horario_real_salida && row.horario_real_salida.includes('@')
  ).length;

  const marcasAlteradasCount = marcasAlteradasEntrada + marcasAlteradasSalida;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-7xl h-full max-h-[90vh] flex flex-col">
        {/* Header del Modal */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <FiCalendar className="text-blue-600" />
              Historial Detallado de Puntualidad
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Análisis completo con filtros avanzados - {data?.rawData?.length || 0} registros totales
              {marcasAlteradasCount > 0 && (
                <span className="block text-sm text-orange-600 mt-1">
                  {marcasAlteradasCount} registro(s) con marcas alteradas (@)
                  (Entrada: {marcasAlteradasEntrada}; Salida: {marcasAlteradasSalida})
                </span>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Contenido de la Tabla */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Información de paginación */}
          <div className="px-6 py-3 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
            <div className="text-sm text-gray-600">
              Mostrando <span className="font-medium">{startIndex + 1}</span> - <span className="font-medium">{Math.min(endIndex, totalRecords)}</span> de <span className="font-medium">{totalRecords}</span> registros
              {totalRecords !== (data?.rawData?.length || 0) && (
                <span className="text-blue-600 ml-2">
                  (filtrados de {data?.rawData?.length || 0} totales)
                </span>
              )}
            </div>
            <div className="text-sm text-gray-600">
              Página <span className="font-medium">{currentPage}</span> de <span className="font-medium">{totalPages}</span>
            </div>
          </div>

          {/* Tabla */}
          <div className="flex-1 overflow-auto">
            <table className="w-full">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider w-64">
                    <div className="flex flex-col">
                      <span className="mb-2">Trabajador</span>
                      <input
                        type="text"
                        placeholder="Buscar trabajador..."
                        value={tableFilters.trabajador}
                        onChange={(e) => setTableFilters(prev => ({...prev, trabajador: e.target.value}))}
                        className="px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500 normal-case w-full"
                      />
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    <div className="flex flex-col">
                      <span className="mb-2">Fecha</span>
                      <select
                        value={tableFilters.fecha}
                        onChange={(e) => setTableFilters(prev => ({...prev, fecha: e.target.value}))}
                        className="px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500 normal-case"
                      >
                        <option value="">Todas las fechas</option>
                        {getAvailableDates().map(fecha => (
                          <option key={fecha} value={fecha}>
                            {new Date(fecha + 'T00:00:00').toLocaleDateString('es-ES', {
                              weekday: 'short',
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric'
                            })}
                          </option>
                        ))}
                      </select>
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    <div className="flex flex-col">
                      <span className="mb-2">Centro Costo</span>
                      <select
                        value={tableFilters.centroCosto}
                        onChange={(e) => setTableFilters(prev => ({...prev, centroCosto: e.target.value}))}
                        className="px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500 normal-case"
                      >
                        <option value="">Todos los centros</option>
                        {getAvailableCentrosCosto().map(centro => (
                          <option key={centro} value={centro}>
                            {centro.length > 25 ? centro.substring(0, 25) + '...' : centro}
                          </option>
                        ))}
                      </select>
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Horario Prog.
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Horario Real
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Diferencia
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-700 uppercase tracking-wider">
                    <div className="flex flex-col">
                      <span className="mb-2">Estado</span>
                      <select
                        value={tableFilters.estado}
                        onChange={(e) => setTableFilters(prev => ({...prev, estado: e.target.value}))}
                        className="px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500 normal-case"
                      >
                        <option value="">Todos</option>
                        <option value="TEMPRANO">🟢 Temprano</option>
                        <option value="PUNTUAL">🔵 Puntual</option>
                        <option value="TARDE">🔴 Tarde</option>
                        <option value="AUSENTE">⚫ Ausente</option>
                        <option value="EXTRA">🟣 Extra</option>
                        <option value="LIBRE">⚪ Libre</option>
                        <option value="SIN DATOS">⚪ Sin Datos</option>
                        <option value="ALTERADO">🟠 Alterado</option>
                      </select>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {currentRecords.map((row, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3 w-64">
                      <div className="flex flex-col">
                        <button
                          onClick={() => onOpenWorkerModal(row.nombre, row.rut)}
                          className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline text-left transition-colors break-words"
                          title={row.nombre}
                        >
                          <span className="block leading-tight">
                            {row.nombre}
                          </span>
                        </button>
                        <span className="text-xs text-gray-500 mt-1">{row.rut}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {row.fecha}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900" title={row.centro_costo}>
                      {row.centro_costo?.length > 20 ?
                        row.centro_costo.substring(0, 20) + '...' :
                        row.centro_costo
                      }
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-900">
                        <div>E: {row.horario_progr_entrada || 'N/A'}</div>
                        <div className="text-xs text-gray-500">S: {row.horario_progr_salida || 'N/A'}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-900">
                        <div>E: {row.horario_real_entrada || 'N/A'}</div>
                        <div className="text-xs text-gray-500">S: {row.horario_real_salida || 'N/A'}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {row.diferencia_entrada_formato ? (
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          row.llego_temprano_entrada ?
                            'bg-green-100 text-green-800' :
                            row.minutos_tarde_entrada > 0 ?
                              'bg-red-100 text-red-800' :
                              'bg-blue-100 text-blue-800'
                        }`}>
                          {row.llego_temprano_entrada ? '⏰ ' : row.minutos_tarde_entrada > 0 ? '⚠️ ' : '✅ '}
                          {row.diferencia_entrada_formato}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          N/A
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {(() => {
                        // Si no hay horario programado, el estado es "SIN DATOS"
                        if (!row.horario_progr_entrada) {
                          return (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              ⚪ SIN DATOS
                            </span>
                          );
                        }

                        const esLibre = row.horario_progr_entrada === 'LIBRE' ||
                                       row.horario_progr_entrada === 'libre' ||
                                       row.horario_progr_entrada === 'FESTIVO' ||
                                       row.horario_progr_entrada === 'festivo' ||
                                       (row.horario_progr_entrada && row.horario_progr_entrada.toLowerCase().includes('libre')) ||
                                       (row.horario_progr_entrada && row.horario_progr_entrada.toLowerCase().includes('festivo'));

                        if (esLibre) {
                          if (row.horario_real_entrada && row.horario_real_salida) {
                            return (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                🟣 EXTRA
                              </span>
                            );
                          } else {
                            return (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                ⚪ LIBRE
                              </span>
                            );
                          }
                        } else if (row.horario_real_entrada && row.horario_real_entrada.startsWith('@')) { // Priorizar ALTERADO
                          return (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                              🟠 ALTERADO
                            </span>
                          );
                        } else if (row.llego_temprano_entrada) {
                          return (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              🟢 TEMPRANO
                            </span>
                          );
                        } else if (row.minutos_tarde_entrada > 0 && row.horario_progr_entrada) {
                          return (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              🔴 TARDE
                            </span>
                          );
                        } else if (row.horario_progr_entrada && row.horario_real_entrada) {
                          return (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              🔵 PUNTUAL
                            </span>
                          );
                        } else if (row.horario_progr_entrada && !row.horario_real_entrada && !row.horario_real_salida && !esLibre) {
                          // Ausente: Tenía horario programado pero no llegó
                          return (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-black text-white">
                              ⚫ AUSENTE
                            </span>
                          );
                        } else {
                          return (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              ⚪ SIN DATOS
                            </span>
                          );
                        }
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mensaje cuando no hay datos */}
            {currentRecords.length === 0 && (
              <div className="text-center py-12">
                <FiCalendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No hay datos disponibles</h3>
                <p className="text-gray-500">
                  {Object.values(tableFilters).some(filter => filter !== '')
                    ? 'No se encontraron registros que coincidan con los filtros aplicados.'
                    : 'No se encontraron registros para el período seleccionado.'
                  }
                </p>
              </div>
            )}
          </div>

          {/* Controles de Paginación */}
          {totalPages > 1 && (
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ← Anterior
                </button>
                <div className="flex items-center space-x-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`px-3 py-2 text-sm font-medium rounded-md ${
                          pageNum === currentPage
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Siguiente →
                </button>
              </div>
              <div className="text-sm text-gray-600">
                Registros por página: <span className="font-medium">{recordsPerPage}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HistorialDetalladoModal;
