import React, { useState, useEffect, useMemo } from 'react';
import { FiX, FiUser, FiSearch, FiChevronLeft, FiChevronRight, FiEye, FiFilter, FiChevronDown, FiChevronUp } from 'react-icons/fi';
import usePuntualidadData from '../../../hooks/usePuntualidadData'; // Importar para acceder al mapa de filtros

const WorkersListModal = ({
  isOpen,
  onClose,
  onWorkerClick,
  appliedFilters = {},
  onFiltersChange,
  historialDetalladoData
}) => {
  const [workers, setWorkers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadingWorker, setLoadingWorker] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [workersPerPage] = useState(20);

  const [showFilters, setShowFilters] = useState(false);
  const [modalFilters, setModalFilters] = useState({});

  // Usar el hook para acceder a las opciones de filtro precargadas (el mapa)
  const { filterOptions } = usePuntualidadData();
  const cecoMap = useMemo(() => filterOptions?.fullMap || {}, [filterOptions]);

  // Función para procesar y filtrar trabajadores desde historialDetalladoData
  const processWorkersData = (data, filters, cecoMap) => {
    if (!data || !data.rawData || Object.keys(cecoMap).length === 0) {
      return [];
    }

    const uniqueWorkers = new Map();

    data.rawData.forEach(record => {
      const cecoInfo = cecoMap[record.cod_centro_costo] || {};
      
      // El componente padre ya filtra los datos por organización.
      // Este modal solo debe aplicar sus propios filtros interactivos, como el turno.
      const matchesTurno = !filters.turno || filters.turno === 'todos' || record.turno === filters.turno;

      if (matchesTurno) {
        const workerKey = record.rut || record.nombre;
        if (!uniqueWorkers.has(workerKey)) {
          uniqueWorkers.set(workerKey, {
            rut: record.rut,
            nombre: record.nombre,
            centro_costo: record.cod_centro_costo,
            descripcion_ceco: cecoInfo['Descripcion Ceco'] || record.descripcion_ceco,
            negocio: cecoInfo['Nivel 1'] || record.negocio,
            unidad_prod: cecoInfo.UnidadProd || record.unidad_prod,
            turno: record.turno
          });
        }
      }
    });

    // Ordenar por nombre
    return Array.from(uniqueWorkers.values()).sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
  };


  // Función para manejar cambios en los filtros del modal
  const handleFilterChange = (filterName, value) => {
    const newFilters = {
      ...modalFilters,
      [filterName]: value
    };

    setModalFilters(newFilters);
    setCurrentPage(1); // Resetear a la primera página

    // Notificar al componente padre sobre el cambio de filtros
    if (onFiltersChange) {
      onFiltersChange(newFilters);
    }
  };

  // Sincronizar filtros del modal con los aplicados SOLO AL ABRIR
  useEffect(() => {
    if (!isOpen) return;

    // Sincronizar todos los filtros de appliedFilters
    const newFilters = { ...appliedFilters };

    // Asegurar valores por defecto si no están presentes en appliedFilters
    if (!newFilters.turno) newFilters.turno = 'todos';
    if (!newFilters.negocio) newFilters.negocio = '';
    if (!newFilters.unidadProd) newFilters.unidadProd = '';
    if (!newFilters.tipoCeco) newFilters.tipoCeco = '';
    if (!newFilters.codCentroCosto) newFilters.codCentroCosto = '';
    if (!newFilters.centroCosto) newFilters.centroCosto = '';
    if (!newFilters.fechaInicio) newFilters.fechaInicio = '';
    if (!newFilters.fechaFin) newFilters.fechaFin = '';

    setModalFilters(newFilters);
  }, [isOpen, appliedFilters]);




  // Procesar trabajadores cuando se abre el modal o cambian los filtros o los datos del historial
  useEffect(() => {
    if (!isOpen || !historialDetalladoData || Object.keys(cecoMap).length === 0) {
      setWorkers([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Usar historialDetalladoData en lugar de allWorkersData
      const processed = processWorkersData(historialDetalladoData, modalFilters, cecoMap);
      setWorkers(processed);
    } catch (err) {
      setError(`Error al procesar trabajadores: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [isOpen, modalFilters, historialDetalladoData, cecoMap]);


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
  const matchesSearch = (worker, searchTerm) => {
    if (!searchTerm) return true;

    const normalizedSearch = normalizeText(searchTerm);
    const normalizedName = normalizeText(worker.nombre || '');
    const rut = (worker.rut || '').replace(/\D/g, ''); // Solo números del RUT
    const searchRut = searchTerm.replace(/\D/g, ''); // Solo números de la búsqueda

    // 1. Búsqueda por RUT (solo números)
    if (searchRut && rut.includes(searchRut)) {
      return true;
    }

    // 2. Búsqueda por nombre completo
    if (normalizedName.includes(normalizedSearch)) {
      return true;
    }

    // 3. Búsqueda por partes del nombre (palabras individuales)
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

    // 4. Búsqueda por combinaciones de nombre + apellido
    // Ejemplo: "juan perez" debería encontrar "Juan Carlos Perez Rodriguez"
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

  // Filtrar trabajadores con búsqueda inteligente
  const filteredWorkers = workers.filter(worker => matchesSearch(worker, searchTerm));

  // Paginación
  const totalPages = Math.ceil(filteredWorkers.length / workersPerPage);
  const startIndex = (currentPage - 1) * workersPerPage;
  const currentWorkers = filteredWorkers.slice(startIndex, startIndex + workersPerPage);

  // Resetear página cuando cambia la búsqueda
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handleWorkerClick = async (worker) => {
    // Mostrar loading en el trabajador específico
    setLoadingWorker(worker.rut);

    try {
      // Crear objeto compatible con el modal de historial
      const workerData = {
        nombre: worker.nombre,
        rut: worker.rut,
        centro_costo: worker.centro_costo
      };

      // Llamar a la función del padre (que maneja la carga de datos)
      await onWorkerClick(workerData, 'temprano');

      // Cerrar el modal de lista cuando se selecciona un trabajador
      onClose();
    } catch (error) {
      console.error('❌ Error al cargar historial del trabajador:', error);
    } finally {
      // Quitar loading
      setLoadingWorker(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-rosen-overlay">
      <div className="modal-rosen">
        {/* Header */}
        <div className="bg-rosen-footer text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FiUser className="text-2xl" />
            <div>
              <h2 className="rosen-title-4 rosen-medium text-white font-inter">
                Lista de Trabajadores
              </h2>
              <p className="text-white text-sm font-inter">
                {filteredWorkers.length} trabajador{filteredWorkers.length !== 1 ? 'es' : ''} encontrado{filteredWorkers.length !== 1 ? 's' : ''}
                {modalFilters.turno && modalFilters.turno !== 'todos' && (
                  <span className="ml-2 bg-white bg-opacity-20 px-2 py-1 rounded text-xs">
                    {modalFilters.turno === 'diurno' ? 'Diurno' : 'Vespertino'}
                  </span>
                )}
              </p>
              {/* Mostrar período */}
              <div className="text-white text-xs mt-1 opacity-90">
                Período: {modalFilters.fechaInicio} - {modalFilters.fechaFin}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-rosen-gray-60 transition-colors"
          >
            <FiX className="text-2xl" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          {/* Barra de búsqueda */}
          <div className="mb-4">
            <div className="flex gap-4 items-end">
              <div className="flex-1 relative">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-rosen-gray-60" />
                <input
                  type="text"
                  placeholder="Buscar por nombre o RUT..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-rosen w-full pl-10 pr-4 py-2 input-with-icon"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
                  showFilters
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
                }`}
              >
                <FiFilter className="text-sm" />
                Filtros
                {showFilters ? <FiChevronUp className="text-sm" /> : <FiChevronDown className="text-sm" />}
              </button>
            </div>
          </div>

          {/* Filtros del Modal */}
          {showFilters && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Filtros de Organización</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

              {/* Filtro de Turno */}
              <div>
                <label className="flex text-xs font-medium text-gray-600 mb-1 items-center gap-1">
                  <FiUser className="text-xs" />
                  Turno
                </label>
                <div className="relative">
                  <select
                    value={modalFilters.turno || 'todos'}
                    onChange={(e) => handleFilterChange('turno', e.target.value)}
                    className="w-full px-3 py-2 pr-8 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white appearance-none cursor-pointer"
                  >
                    <option value="todos">🌅 Todos los turnos</option>
                    <option value="diurno">☀️ Diurno</option>
                    <option value="nocturno">🌙 Vespertino</option>
                  </select>
                  <FiChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Mostrar otros filtros aplicados (solo lectura por ahora) */}
              {modalFilters.negocio && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Negocio</label>
                  <input
                    type="text"
                    value={modalFilters.negocio}
                    readOnly
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md bg-gray-100 text-gray-600"
                  />
                </div>
              )}

              {modalFilters.centroCosto && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Centro de Costo</label>
                  <input
                    type="text"
                    value={modalFilters.centroCosto}
                    readOnly
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md bg-gray-100 text-gray-600"
                  />
                </div>
              )}
              {/* Mostrar codCentroCosto si está presente en appliedFilters */}
              {appliedFilters.codCentroCosto && !modalFilters.centroCosto && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Código C.Costo</label>
                  <input
                    type="text"
                    value={appliedFilters.codCentroCosto}
                    readOnly
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md bg-gray-100 text-gray-600"
                  />
                </div>
              )}

              {/* Mostrar fechas */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Período</label>
                <input
                  type="text"
                  value={`${modalFilters.fechaInicio || ''} - ${modalFilters.fechaFin || ''}`}
                  readOnly
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md bg-gray-100 text-gray-600"
                />
              </div>

            </div>
          </div>
          )}



          {isLoading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-rosen-black mx-auto"></div>
              <p className="mt-4 text-rosen-gray font-inter">Cargando trabajadores...</p>
            </div>
          )}

          {error && (
            <div className="error-rosen rounded-lg p-4 mb-6">
              <p className="text-rosen-red font-inter">Error: {error}</p>
            </div>
          )}

          {!isLoading && !error && (
            <>
              {/* Lista de trabajadores */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {currentWorkers.map((worker, index) => {
                  const isLoadingThisWorker = loadingWorker === worker.rut;

                  return (
                    <div
                      key={worker.rut || `${worker.nombre}-${index}`}
                      className={`card-rosen p-4 transition-all ${
                        isLoadingThisWorker
                          ? 'opacity-75 cursor-wait'
                          : 'hover:shadow-md cursor-pointer hover:bg-rosen-gray-10'
                      }`}
                      onClick={() => !isLoadingThisWorker && handleWorkerClick(worker)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="rosen-medium text-rosen-black text-base mb-1 font-inter">
                            {worker.nombre || 'Sin nombre'}
                          </h3>
                          <p className="text-sm text-rosen-gray font-inter">
                            {worker.rut || 'Sin RUT'}
                          </p>
                          {worker.centro_costo && (
                            <p className="text-xs text-rosen-gray-60 mt-1 font-inter">Centro: {worker.centro_costo}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {isLoadingThisWorker ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-rosen-black"></div>
                              <span className="text-xs text-rosen-gray-60 rosen-medium font-inter">Cargando...</span>
                            </>
                          ) : (
                            <>
                              <FiEye className="text-rosen-black" />
                              <span className="text-xs text-rosen-black rosen-medium font-inter">Ver Historial</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600">
                    Mostrando {startIndex + 1}-{Math.min(startIndex + workersPerPage, filteredWorkers.length)} de {filteredWorkers.length} trabajadores
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="p-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                      <FiChevronLeft />
                    </button>
                    <span className="px-3 py-1 text-sm">
                      Página {currentPage} de {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="p-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                      <FiChevronRight />
                    </button>
                  </div>
                </div>
              )}

              {filteredWorkers.length === 0 && !isLoading && (
                <div className="text-center py-8">
                  <FiUser className="text-4xl text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No se encontraron trabajadores</p>
                  {searchTerm && (
                    <p className="text-sm text-gray-500 mt-2">
                      Intenta con un término de búsqueda diferente
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkersListModal;
