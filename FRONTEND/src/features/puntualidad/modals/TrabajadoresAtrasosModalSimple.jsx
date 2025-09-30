import React, { useState, useMemo } from 'react';
import { FiX, FiUsers, FiSearch, FiFilter, FiDownload, FiBarChart2, FiAlertTriangle, FiClock, FiTrendingUp, FiTrendingDown } from 'react-icons/fi';

const TrabajadoresAtrasosModal = ({ isOpen, onClose, trabajadores, filters, onWorkerClick }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('tardias'); // tardias, promedio, peorRetraso, nombre
  const [sortOrder, setSortOrder] = useState('desc');
  const [filterSeverity, setFilterSeverity] = useState(''); // critico, alto, medio, bajo
  const [filterCentro, setFilterCentro] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Validaciones de seguridad
  if (!isOpen) return null;
  if (!trabajadores || !Array.isArray(trabajadores) || trabajadores.length === 0) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[80] p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Trabajadores con Atrasos</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <FiX className="text-xl" />
            </button>
          </div>
          <div className="text-center py-8">
            <FiUsers className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p className="text-gray-500">No hay datos de trabajadores disponibles.</p>
          </div>
        </div>
      </div>
    );
  }

  // Función para clasificar severidad de atrasos
  const getSeverity = (trabajador) => {
    try {
      const tardias = trabajador?.tardias || 0;
      const promedio = parseFloat(trabajador?.promedio || 0);

      if (tardias >= 15 || promedio >= 20) return 'critico';
      if (tardias >= 10 || promedio >= 15) return 'alto';
      if (tardias >= 5 || promedio >= 10) return 'medio';
      return 'bajo';
    } catch (error) {
      console.error('Error en getSeverity:', error);
      return 'bajo';
    }
  };

  // Función para obtener color de severidad
  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critico': return 'bg-red-100 text-red-800 border-red-200';
      case 'alto': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medio': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'bajo': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Función para obtener texto de severidad
  const getSeverityText = (severity) => {
    switch (severity) {
      case 'critico': return '🔴 Crítico';
      case 'alto': return '🟠 Alto';
      case 'medio': return '🟡 Medio';
      case 'bajo': return '🟢 Bajo';
      default: return '⚪ N/A';
    }
  };

  // Obtener centros de costo únicos
  const centrosCosto = useMemo(() => {
    try {
      if (!trabajadores || !Array.isArray(trabajadores)) return [];
      const centros = [...new Set(trabajadores.map(t => t?.centro_costo).filter(Boolean))];
      return centros.sort();
    } catch (error) {
      console.error('Error en centrosCosto:', error);
      return [];
    }
  }, [trabajadores]);

  // Filtrar y ordenar trabajadores
  const trabajadoresFiltrados = useMemo(() => {
    try {
      if (!trabajadores || !Array.isArray(trabajadores)) return [];

      let filtered = trabajadores.filter(trabajador => {
        if (!trabajador) return false;

        // Función para normalizar texto (quitar acentos, convertir a minúsculas)
        const normalizeText = (text) => {
          if (!text) return '';
          return text
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '') // Quitar acentos
            .replace(/\s+/g, ' ') // Normalizar espacios
            .trim();
        };

        // Función de búsqueda inteligente
        const matchesSearchTerm = (trabajador, searchTerm) => {
          if (!searchTerm) return true;

          const normalizedSearch = normalizeText(searchTerm);
          const normalizedName = normalizeText(trabajador.nombre || '');
          const rut = (trabajador.rut || '').replace(/\D/g, ''); // Solo números del RUT
          const searchRut = searchTerm.replace(/\D/g, ''); // Solo números de la búsqueda
          const normalizedCentro = normalizeText(trabajador.centro_costo || '');

          // 1. Búsqueda por RUT (solo números)
          if (searchRut && rut.includes(searchRut)) {
            return true;
          }

          // 2. Búsqueda por centro de costo
          if (normalizedCentro.includes(normalizedSearch)) {
            return true;
          }

          // 3. Búsqueda por nombre completo
          if (normalizedName.includes(normalizedSearch)) {
            return true;
          }

          // 4. Búsqueda por partes del nombre (palabras individuales)
          const nameParts = normalizedName.split(' ').filter(part => part.length > 0);
          const searchParts = normalizedSearch.split(' ').filter(part => part.length > 0);

          // Verificar si todas las partes de la búsqueda coinciden con alguna parte del nombre
          const allPartsMatch = searchParts.every(searchPart =>
            nameParts.some(namePart =>
              namePart.startsWith(searchPart) || namePart.includes(searchPart)
            )
          );

          if (allPartsMatch) {
            return true;
          }

          // 5. Búsqueda por combinaciones de nombre + apellido
          if (searchParts.length >= 2) {
            const firstSearchPart = searchParts[0];
            const lastSearchPart = searchParts[searchParts.length - 1];

            const hasFirstPart = nameParts.some(part => part.startsWith(firstSearchPart));
            const hasLastPart = nameParts.some(part => part.startsWith(lastSearchPart));

            if (hasFirstPart && hasLastPart) {
              return true;
            }
          }

          return false;
        };

        const matchesSearch = matchesSearchTerm(trabajador, searchTerm);

        // Filtro por severidad
        const severity = getSeverity(trabajador);
        const matchesSeverity = !filterSeverity || severity === filterSeverity;

        // Filtro por centro de costo
        const matchesCentro = !filterCentro || centro === filterCentro;

        return matchesSearch && matchesSeverity && matchesCentro;
      });

      // Ordenar
      filtered.sort((a, b) => {
        try {
          let aValue, bValue;

          switch (sortBy) {
            case 'nombre':
              aValue = (a?.nombre || '').toLowerCase();
              bValue = (b?.nombre || '').toLowerCase();
              break;
            case 'tardias':
              aValue = a?.tardias || 0;
              bValue = b?.tardias || 0;
              break;
            case 'promedio':
              aValue = parseFloat(a?.promedio || 0);
              bValue = parseFloat(b?.promedio || 0);
              break;
            case 'peorRetraso':
              aValue = a?.peorRetraso || 0;
              bValue = b?.peorRetraso || 0;
              break;
            default:
              aValue = a?.tardias || 0;
              bValue = b?.tardias || 0;
          }

          if (sortOrder === 'asc') {
            return aValue > bValue ? 1 : -1;
          } else {
            return aValue < bValue ? 1 : -1;
          }
        } catch (error) {
          console.error('Error en ordenamiento:', error);
          return 0;
        }
      });

      return filtered;
    } catch (error) {
      console.error('Error en trabajadoresFiltrados:', error);
      return [];
    }
  }, [trabajadores, searchTerm, sortBy, sortOrder, filterSeverity, filterCentro]);

  // Paginación
  const totalPages = Math.ceil(trabajadoresFiltrados.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentWorkers = trabajadoresFiltrados.slice(startIndex, startIndex + itemsPerPage);

  // Estadísticas de severidad
  const severityStats = useMemo(() => {
    const stats = { critico: 0, alto: 0, medio: 0, bajo: 0 };
    trabajadoresFiltrados.forEach(trabajador => {
      const severity = getSeverity(trabajador);
      stats[severity]++;
    });
    return stats;
  }, [trabajadoresFiltrados]);

  // Función para formatear fecha de consulta
  const formatearFechaConsulta = () => {
    const fechaInicio = filters?.fechaInicio || 'No especificada';
    const fechaFin = filters?.fechaFin || 'No especificada';
    return `${fechaInicio} al ${fechaFin}`;
  };

  // Función para exportar datos (placeholder)
  const exportarDatos = () => {
    // Aquí se implementaría la lógica de exportación
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[80] p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-7xl w-full max-h-[95vh] overflow-hidden">
        {/* Header */}
        <div className="bg-red-600 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FiUsers className="text-2xl" />
            <div>
              <h2 className="text-xl font-bold">Trabajadores con Atrasos Frecuentes</h2>
              <p className="text-white text-sm">
                {trabajadoresFiltrados.length} de {trabajadores.length} trabajadores • Período: {formatearFechaConsulta()}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors"
          >
            <FiX className="text-2xl" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(95vh-120px)]">
          {/* KPIs de Severidad */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-red-50 p-4 rounded-lg border border-red-200 text-center">
              <div className="text-2xl font-bold text-red-600">{severityStats.critico}</div>
              <div className="text-sm text-red-600">🔴 Críticos</div>
              <div className="text-xs text-red-500">≥15 atrasos o ≥20 min promedio</div>
            </div>
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200 text-center">
              <div className="text-2xl font-bold text-orange-600">{severityStats.alto}</div>
              <div className="text-sm text-orange-600">🟠 Alto Riesgo</div>
              <div className="text-xs text-orange-500">≥10 atrasos o ≥15 min promedio</div>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 text-center">
              <div className="text-2xl font-bold text-yellow-600">{severityStats.medio}</div>
              <div className="text-sm text-yellow-600">🟡 Riesgo Medio</div>
              <div className="text-xs text-yellow-500">≥5 atrasos o ≥10 min promedio</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg border border-green-200 text-center">
              <div className="text-2xl font-bold text-green-600">{severityStats.bajo}</div>
              <div className="text-sm text-green-600">🟢 Bajo Riesgo</div>
              <div className="text-xs text-green-500">&lt;5 atrasos y &lt;10 min promedio</div>
            </div>
          </div>

          {/* Filtros y Controles */}
          <div className="bg-gray-50 p-4 rounded-lg mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Búsqueda */}
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar por nombre, RUT o centro..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 input-with-icon"
                />
              </div>

              {/* Filtro por Severidad */}
              <select
                value={filterSeverity}
                onChange={(e) => {
                  setFilterSeverity(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
              >
                <option value="">Todas las severidades</option>
                <option value="critico">🔴 Crítico</option>
                <option value="alto">🟠 Alto Riesgo</option>
                <option value="medio">🟡 Riesgo Medio</option>
                <option value="bajo">🟢 Bajo Riesgo</option>
              </select>

              {/* Filtro por Centro de Costo */}
              <select
                value={filterCentro}
                onChange={(e) => {
                  setFilterCentro(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
              >
                <option value="">Todos los centros</option>
                {centrosCosto.map(centro => (
                  <option key={centro} value={centro}>{centro}</option>
                ))}
              </select>

              {/* Ordenar por */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
              >
                <option value="tardias">Ordenar por Atrasos</option>
                <option value="promedio">Ordenar por Promedio</option>
                <option value="peorRetraso">Ordenar por Peor Retraso</option>
                <option value="nombre">Ordenar por Nombre</option>
              </select>

              {/* Orden */}
              <div className="flex gap-2">
                <button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {sortOrder === 'asc' ? <FiTrendingUp /> : <FiTrendingDown />}
                  {sortOrder === 'asc' ? 'Asc' : 'Desc'}
                </button>
                <button
                  onClick={exportarDatos}
                  className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  title="Exportar datos"
                >
                  <FiDownload />
                </button>
              </div>
            </div>
          </div>

          {/* Lista de Trabajadores */}
          <div className="space-y-3">
            {currentWorkers.map((trabajador, index) => {
              const severity = getSeverity(trabajador);
              const severityColor = getSeverityColor(severity);
              const severityText = getSeverityText(severity);

              return (
                <div
                  key={`${trabajador.rut}-${index}`}
                  className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => onWorkerClick(trabajador)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white font-bold">
                        {startIndex + index + 1}
                      </div>
                      <div>
                        <div className="font-medium text-lg">{trabajador.nombre}</div>
                        <div className="text-sm text-gray-600">RUT: {trabajador.rut}</div>
                        <div className="text-sm text-blue-600">{trabajador.centro_costo}</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      {/* Severidad */}
                      <div className={`px-3 py-1 rounded-full text-sm font-medium border ${severityColor}`}>
                        {severityText}
                      </div>
                      
                      {/* Estadísticas */}
                      <div className="text-right">
                        <div className="font-bold text-red-600 text-lg">{trabajador.tardias} atrasos</div>
                        <div className="text-sm text-gray-600">Promedio: {trabajador.promedio} min</div>
                        <div className="text-sm text-red-500">Peor: {trabajador.peorRetraso} min</div>
                      </div>
                      
                      {/* Indicador de acción */}
                      <div className="text-blue-600">
                        <FiBarChart2 className="text-xl" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-6">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Anterior
              </button>
              
              <span className="text-gray-600">
                Página {currentPage} de {totalPages} ({trabajadoresFiltrados.length} trabajadores)
              </span>
              
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Siguiente
              </button>
            </div>
          )}

          {/* Mensaje si no hay resultados */}
          {trabajadoresFiltrados.length === 0 && (
            <div className="text-center py-12">
              <FiUsers className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No se encontraron trabajadores</h3>
              <p className="text-gray-500">
                Intenta ajustar los filtros para encontrar trabajadores con atrasos.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrabajadoresAtrasosModal;
