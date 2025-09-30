import React, { useState, useEffect } from 'react';
import { FiX, FiUser, FiSearch, FiChevronLeft, FiChevronRight, FiEye, FiClock, FiMapPin, FiCalendar, FiTrendingUp, FiAlertTriangle } from 'react-icons/fi';

const BehaviorAnalysisModal = ({ isOpen, onClose, appliedFilters = {}, onWorkerClick, category, preFilteredData = null, configTardios = null }) => {
  const [workers, setWorkers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [workersPerPage] = useState(15);

  // Función para determinar si un trabajador es tardío según la configuración
  const esTrabajadorTardio = (diasTarde, totalDiasLaborales) => {
    if (configTardios && configTardios.tipo === 'umbral_mensual') {
      // Nueva lógica: 4 o más veces tarde en el período = tardío
      return diasTarde >= configTardios.umbral_tardios_mes;
    } else {
      // Lógica original: porcentaje sobre días laborales
      const porcentaje = totalDiasLaborales > 0 ? (diasTarde / totalDiasLaborales) * 100 : 0;
      return porcentaje >= 50; // Usar 50% como umbral por defecto
    }
  };

  // Estado de ordenamiento dinámico según categoría
  const getDefaultSortBy = () => {
    const normalizedCategory = category?.toLowerCase();
    if (normalizedCategory?.includes('temprano')) {
      return 'promedio_minutos_temprano';
    } else if (normalizedCategory?.includes('tardí') || normalizedCategory?.includes('tarde')) {
      return 'llegadas_tardias';
    } else if (normalizedCategory?.includes('puntual')) {
      return 'llegadas_puntuales';
    }
    return 'llegadas_tardias';
  };

  const [sortBy, setSortBy] = useState(getDefaultSortBy());
  const [sortOrder, setSortOrder] = useState('desc');

  // Actualizar ordenamiento cuando cambie la categoría
  useEffect(() => {
    setSortBy(getDefaultSortBy());
  }, [category]);

  // Cargar análisis detallado de trabajadores
  useEffect(() => {
    if (!isOpen || !category) return;

    // Priorizar el procesamiento de datos locales si están disponibles
    if (preFilteredData && preFilteredData.rawData) {
      processPreFilteredData();
    } else {
      // Si no hay datos locales, hacer la llamada a la API como fallback
      const fetchWorkerAnalysis = async () => {
        setIsLoading(true);
        setError(null);

        try {
          // Construir parámetros de consulta
          const params = new URLSearchParams();

          if (appliedFilters.fechaInicio && appliedFilters.fechaFin) {
            params.append('fechaInicio', appliedFilters.fechaInicio);
            params.append('fechaFin', appliedFilters.fechaFin);
          }

          // Aplicar filtros organizacionales
          if (appliedFilters.negocio) params.append('negocio', appliedFilters.negocio);
          if (appliedFilters.unidadProd) params.append('unidadProd', appliedFilters.unidadProd);
          if (appliedFilters.tipoCeco) params.append('tipoCeco', appliedFilters.tipoCeco);
          if (appliedFilters.codCentroCosto) params.append('codCentroCosto', appliedFilters.codCentroCosto);

          // Agregar categoría de comportamiento
          params.append('categoria', category);

          const response = await fetch(`/api/behavior-analysis?${params}`);

          if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ Error del servidor:', errorText);
            throw new Error(`Error ${response.status}: ${response.statusText}`);
          }

          const data = await response.json();

          setWorkers(data.trabajadores || []);

        } catch (error) {
          console.error('❌ Error al cargar análisis:', error);
          setError(error.message);
        } finally {
          setIsLoading(false);
        }
      };

      fetchWorkerAnalysis();
    }
  }, [isOpen, category, appliedFilters, preFilteredData]);

  // Función para procesar datos pre-filtrados
  const processPreFilteredData = () => {
    setIsLoading(true);
    setError(null);

    try {
      const rawData = preFilteredData.rawData || [];

      const categoryLower = category.toLowerCase();

      // Normalizar nombre de categoría
      let normalizedCategory = categoryLower;
      if (categoryLower.includes('temprano')) {
        normalizedCategory = 'tempranos';

      } else if (categoryLower.includes('puntual')) {
        normalizedCategory = 'puntuales';

      } else if (categoryLower.includes('tardí') || categoryLower.includes('tarde')) {
        normalizedCategory = 'tardíos';

      } else if (categoryLower.includes('ausent')) {
        normalizedCategory = 'ausentes';
      } else if (categoryLower.includes('extra')) {
        normalizedCategory = 'extras';
      }



      // Función para verificar si es día libre (EXACTAMENTE igual que en PuntualidadView)
      const esDiaLibre = (horario_progr_entrada) => {
        return horario_progr_entrada === 'LIBRE' ||
               horario_progr_entrada === 'libre' ||
               horario_progr_entrada === 'FESTIVO' ||
               horario_progr_entrada === 'festivo' ||
               (horario_progr_entrada && horario_progr_entrada.toLowerCase().includes('libre')) ||
               (horario_progr_entrada && horario_progr_entrada.toLowerCase().includes('festivo'));
      };

      // ✅ SOLUCIÓN FINAL: Si usamos filteredRawData, ya están completamente filtrados
      let filteredData;
      if (preFilteredData.filteredRawData) {
        // Los datos ya están completamente filtrados (incluyendo días libres)
        filteredData = rawData;

      } else {
        // Fallback: aplicar filtro de días libres
        const registrosAntesDelFiltro = rawData.length;
        filteredData = rawData.filter(item => !esDiaLibre(item.horario_progr_entrada));
        const registrosFiltrados = registrosAntesDelFiltro - filteredData.length;

      }

      // Primero agrupar todos los trabajadores y calcular su comportamiento predominante
      const trabajadoresUnicos = {};

      filteredData.forEach(item => {

        const trabajadorKey = `${item.rut}_${item.nombre}`;

        if (!trabajadoresUnicos[trabajadorKey]) {
          trabajadoresUnicos[trabajadorKey] = {
            rut: item.rut,
            nombre: item.nombre,
            centro_costo: item.centro_costo,
            negocio: item.negocio,
            unidad_prod: item.unidad_prod,
            unidad_productiva: item.unidad_prod,
            llegadas_tempranas: 0,
            llegadas_puntuales: 0,
            llegadas_tardias: 0,
            total_dias: 0,
            registros: [],
            minutos_temprano_total: 0,
            minutos_tarde_total: 0,
            maximo_minutos_tarde: 0,
            dias_semana: {}
          };
        }

        const trabajador = trabajadoresUnicos[trabajadorKey];
        trabajador.registros.push(item);
        trabajador.total_dias++;

        // Análisis por día de semana
        const diaSemana = item.dia_semana || 'Sin datos';
        if (!trabajador.dias_semana[diaSemana]) {
          trabajador.dias_semana[diaSemana] = 0;
        }
        trabajador.dias_semana[diaSemana]++;

        // Usar exactamente la misma lógica que PuntualidadView
        if (item.llego_temprano_entrada) {
          trabajador.llegadas_tempranas++;
          trabajador.minutos_temprano_total += item.minutos_temprano_entrada || 0;
        } else if (item.minutos_tarde_entrada > 0 && item.horario_progr_entrada) {
          trabajador.llegadas_tardias++;
          trabajador.minutos_tarde_total += item.minutos_tarde_entrada;
          trabajador.maximo_minutos_tarde = Math.max(
            trabajador.maximo_minutos_tarde,
            item.minutos_tarde_entrada
          );
        } else if (item.horario_progr_entrada && item.horario_real_entrada) {
          trabajador.llegadas_puntuales++;
        }
      });

      // Clasificar trabajadores por comportamiento predominante (usando la nueva lógica configurable)
      const trabajadoresFiltrados = [];



      Object.values(trabajadoresUnicos).forEach(trabajador => {
        if (trabajador.total_dias === 0) return;

        // Usar la nueva lógica configurable para clasificar tardíos
        let comportamiento_predominante = 'puntual';

        if (configTardios && configTardios.tipo === 'umbral_mensual') {
          // Nueva lógica: basada en umbral de tardíos
          const esTardio = esTrabajadorTardio(trabajador.llegadas_tardias, trabajador.total_dias);



          // En la nueva lógica, la clasificación principal es: ¿Es tardío o no?
          if (esTardio) {
            comportamiento_predominante = 'tarde';
          } else {
            // Si NO es tardío, entonces clasificar entre temprano y puntual
            if (trabajador.llegadas_tempranas > trabajador.llegadas_puntuales) {
              comportamiento_predominante = 'temprano';
            } else {
              comportamiento_predominante = 'puntual';
            }
          }
        } else {
          // Lógica original: comportamiento predominante
          if (trabajador.llegadas_tempranas >= trabajador.llegadas_tardias &&
              trabajador.llegadas_tempranas >= trabajador.llegadas_puntuales) {
            comportamiento_predominante = 'temprano';
          } else if (trabajador.llegadas_tardias >= trabajador.llegadas_tempranas &&
                     trabajador.llegadas_tardias >= trabajador.llegadas_puntuales) {
            comportamiento_predominante = 'tarde';
          }
        }

        // Filtrar según la categoría solicitada
        let incluirTrabajador = false;
        switch (normalizedCategory) {
          case 'tempranos':
            incluirTrabajador = comportamiento_predominante === 'temprano';
            break;
          case 'puntuales':
            incluirTrabajador = comportamiento_predominante === 'puntual';
            break;
          case 'tardíos':
          case 'tardios':
            incluirTrabajador = comportamiento_predominante === 'tarde';
            break;
          default:
            incluirTrabajador = false;
        }

        if (incluirTrabajador) {
          trabajadoresFiltrados.push(trabajador);
        }
      });



      // Log detallado para comparar con gráfico de torta
      if (normalizedCategory === 'tempranos') {
        // Verificar si hay trabajadores excluidos
        const todosLosTempranos = Object.values(trabajadoresUnicos).filter(t => {
          if (t.total_dias === 0) return false;
          return t.llegadas_tempranas >= t.llegadas_tardias && t.llegadas_tempranas >= t.llegadas_puntuales;
        });
      }

      // Calcular estadísticas finales para cada trabajador
      const trabajadoresArray = trabajadoresFiltrados.map(trabajador => {
        // Calcular día más problemático
        const diaMasProblematico = Object.entries(trabajador.dias_semana)
          .sort(([,a], [,b]) => b - a)[0]?.[0] || 'Sin datos';

        // Calcular puntuación de impacto (0-100)
        let impactoScore = 0;
        const maxDias = Math.max(...trabajadoresFiltrados.map(t => t.total_dias));

        // Calcular impacto según categoría
        let impacto = 0;
        switch (normalizedCategory) {
          case 'tempranos':
            // Para tempranos: más minutos temprano = mayor puntuación
            const maxMinutosTemprano = Math.max(...trabajadoresFiltrados.map(t => t.minutos_temprano_total));
            impactoScore = maxMinutosTemprano > 0 ? Math.round((trabajador.minutos_temprano_total / maxMinutosTemprano) * 100) : 0;
            impacto = trabajador.minutos_temprano_total;

            // Calcular promedio de minutos temprano
            trabajador.promedio_minutos_temprano = trabajador.llegadas_tempranas > 0
              ? Math.round(trabajador.minutos_temprano_total / trabajador.llegadas_tempranas)
              : 0;
            break;

          case 'tardíos':
          case 'tardios':
            // Para tardíos: más minutos tarde = mayor puntuación (negativa)
            const maxMinutosTarde = Math.max(...trabajadoresFiltrados.map(t => t.minutos_tarde_total));
            impactoScore = maxMinutosTarde > 0 ? Math.round((trabajador.minutos_tarde_total / maxMinutosTarde) * 100) : 0;
            impacto = trabajador.minutos_tarde_total;

            // Calcular promedio de minutos tarde
            trabajador.promedio_minutos_tarde = trabajador.llegadas_tardias > 0
              ? Math.round(trabajador.minutos_tarde_total / trabajador.llegadas_tardias)
              : 0;
            break;

          case 'puntuales':
            // Para puntuales: más días puntuales = mayor puntuación
            impactoScore = maxDias > 0 ? Math.round((trabajador.llegadas_puntuales / maxDias) * 100) : 0;
            impacto = trabajador.llegadas_puntuales;

            // Calcular porcentaje de puntualidad
            trabajador.porcentaje_puntualidad = trabajador.total_dias > 0
              ? Math.round((trabajador.llegadas_puntuales / trabajador.total_dias) * 100)
              : 0;
            break;

          default:
            impactoScore = maxDias > 0 ? Math.round((trabajador.total_dias / maxDias) * 100) : 0;
            impacto = trabajador.total_dias;
        }

        return {
          ...trabajador,
          dia_mas_problematico: diaMasProblematico,
          impacto_score: impactoScore,
          impacto: impacto,
          totalDias: trabajador.total_dias // Para compatibilidad
        };
      });



      setWorkers(trabajadoresArray);

    } catch (error) {
      console.error('❌ Error procesando datos pre-filtrados:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Filtrar trabajadores por búsqueda
  const filteredWorkers = workers.filter(worker =>
    worker.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    worker.rut?.includes(searchTerm) ||
    worker.centro_costo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    worker.unidad_productiva?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Ordenar trabajadores
  const sortedWorkers = [...filteredWorkers].sort((a, b) => {
    let aValue, bValue;

    switch (sortBy) {
      case 'llegadas_tardias':
        aValue = a.llegadas_tardias || 0;
        bValue = b.llegadas_tardias || 0;
        break;
      case 'llegadas_tempranas':
        aValue = a.llegadas_tempranas || 0;
        bValue = b.llegadas_tempranas || 0;
        break;
      case 'llegadas_puntuales':
        aValue = a.llegadas_puntuales || 0;
        bValue = b.llegadas_puntuales || 0;
        break;
      case 'promedio_minutos_tarde':
        aValue = a.promedio_minutos_tarde || 0;
        bValue = b.promedio_minutos_tarde || 0;
        break;
      case 'promedio_minutos_temprano':
        aValue = a.promedio_minutos_temprano || 0;
        bValue = b.promedio_minutos_temprano || 0;
        break;
      case 'nombre':
        aValue = a.nombre || '';
        bValue = b.nombre || '';
        break;
      case 'centro':
        aValue = a.centro_costo || '';
        bValue = b.centro_costo || '';
        break;
      default:
        // Valor por defecto según categoría
        const normalizedCategory = category?.toLowerCase();
        if (normalizedCategory?.includes('temprano')) {
          aValue = a.promedio_minutos_temprano || 0;
          bValue = b.promedio_minutos_temprano || 0;
        } else if (normalizedCategory?.includes('tardí') || normalizedCategory?.includes('tarde')) {
          aValue = a.llegadas_tardias || 0;
          bValue = b.llegadas_tardias || 0;
        } else {
          aValue = a.llegadas_puntuales || 0;
          bValue = b.llegadas_puntuales || 0;
        }
    }

    if (sortOrder === 'asc') {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  // Paginación
  const indexOfLastWorker = currentPage * workersPerPage;
  const indexOfFirstWorker = indexOfLastWorker - workersPerPage;
  const currentWorkers = sortedWorkers.slice(indexOfFirstWorker, indexOfLastWorker);
  const totalPages = Math.ceil(sortedWorkers.length / workersPerPage);

  // Función para obtener color según categoría
  const getCategoryColor = () => {
    switch (category?.toLowerCase()) {
      case 'tardíos': return 'text-red-600 bg-red-50 border-red-200';
      case 'tempranos': return 'text-green-600 bg-green-50 border-green-200';
      case 'puntuales': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Función para obtener icono según categoría
  const getCategoryIcon = () => {
    switch (category?.toLowerCase()) {
      case 'tardíos': return <FiAlertTriangle className="text-red-500" />;
      case 'tempranos': return <FiTrendingUp className="text-green-500" />;
      case 'puntuales': return <FiClock className="text-blue-500" />;
      default: return <FiUser className="text-gray-500" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-7xl w-full h-[95vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-rosen-footer text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {getCategoryIcon()}
            <div>
              <h2 className="rosen-title-4 rosen-medium text-white font-inter">
                Análisis Detallado: Trabajadores {category}
              </h2>
              <p className="text-white text-sm font-inter">
                {filteredWorkers.length} trabajador{filteredWorkers.length !== 1 ? 'es' : ''} encontrado{filteredWorkers.length !== 1 ? 's' : ''}
              </p>
              
              {/* Filtros aplicados */}
              {appliedFilters && Object.keys(appliedFilters).length > 0 && (
                <div className="mt-2 text-sm text-rosen-gray-60">
                  <p className="rosen-medium text-white mb-1 font-inter">Filtros Aplicados:</p>
                  <div className="flex flex-wrap gap-4 font-inter">
                    {appliedFilters.negocio && (
                      <span className="text-rosen-gray-60">• Negocio: <span className="text-white rosen-medium">{appliedFilters.negocio}</span></span>
                    )}
                    {appliedFilters.unidadProd && (
                      <span className="text-rosen-gray-60">• Unidad: <span className="text-white rosen-medium">{appliedFilters.unidadProd}</span></span>
                    )}
                    {appliedFilters.tipoCeco && (
                      <span className="text-rosen-gray-60">• Tipo Centro: <span className="text-white rosen-medium">{appliedFilters.tipoCeco}</span></span>
                    )}
                    {appliedFilters.codCentroCosto && (
                      <span className="text-rosen-gray-60">• Centro: <span className="text-white rosen-medium">{appliedFilters.codCentroCosto}</span></span>
                    )}
                  </div>
                </div>
              )}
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
          {/* Controles superiores */}
          <div className="mb-6 flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            {/* Barra de búsqueda */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-rosen-gray-60" />
                <input
                  type="text"
                  placeholder="Buscar por nombre, RUT, centro..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-rosen w-full pl-10 pr-4 py-2 input-with-icon"
                />
              </div>
            </div>

            {/* Controles de ordenamiento */}
            <div className="flex gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input-rosen px-3 py-2 text-sm"
              >
                {(() => {
                  const normalizedCategory = category?.toLowerCase();
                  if (normalizedCategory?.includes('temprano')) {
                    return (
                      <>
                        <option value="promedio_minutos_temprano">Ordenar por Promedio Minutos Temprano</option>
                        <option value="nombre">Ordenar por Nombre</option>
                        <option value="centro">Ordenar por Centro</option>
                      </>
                    );
                  } else if (normalizedCategory?.includes('tardí') || normalizedCategory?.includes('tarde')) {
                    return (
                      <>
                        <option value="llegadas_tardias">Ordenar por Llegadas Tardías</option>
                        <option value="promedio_minutos_tarde">Ordenar por Promedio Minutos Tarde</option>
                        <option value="nombre">Ordenar por Nombre</option>
                        <option value="centro">Ordenar por Centro</option>
                      </>
                    );
                  } else if (normalizedCategory?.includes('puntual')) {
                    return (
                      <>
                        <option value="llegadas_puntuales">Ordenar por Llegadas Puntuales</option>
                        <option value="nombre">Ordenar por Nombre</option>
                        <option value="centro">Ordenar por Centro</option>
                      </>
                    );
                  } else {
                    return (
                      <>
                        <option value="nombre">Ordenar por Nombre</option>
                        <option value="centro">Ordenar por Centro</option>
                      </>
                    );
                  }
                })()}
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="btn-rosen-secondary px-3 py-2 text-sm"
                title={sortOrder === 'asc' ? 'Cambiar a orden descendente' : 'Cambiar a orden ascendente'}
              >
                {sortOrder === 'asc' ? '↑ Ascendente' : '↓ Descendente'}
              </button>
            </div>
          </div>

          {/* Loading */}
          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rosen-primary"></div>
              <span className="ml-3 text-rosen-gray-60">Cargando análisis...</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-red-600 font-medium">Error al cargar datos</p>
              <p className="text-red-500 text-sm">{error}</p>
            </div>
          )}

          {/* Lista de trabajadores */}
          {!isLoading && !error && currentWorkers.length > 0 && (
            <div className="space-y-4">
              {currentWorkers.map((worker, index) => (
                <WorkerAnalysisCard
                  key={`${worker.rut}-${index}`}
                  worker={worker}
                  category={category}
                  onWorkerClick={onWorkerClick}
                />
              ))}
            </div>
          )}

          {/* Sin resultados */}
          {!isLoading && !error && currentWorkers.length === 0 && (
            <div className="text-center py-12">
              <FiUser className="mx-auto text-4xl text-rosen-gray-40 mb-4" />
              <p className="text-rosen-gray-60 font-medium">No se encontraron trabajadores</p>
              <p className="text-rosen-gray-40 text-sm">
                {searchTerm ? 'Intenta con otros términos de búsqueda' : 'No hay datos disponibles para los filtros seleccionados'}
              </p>
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <p className="text-sm text-rosen-gray-60">
                Mostrando {indexOfFirstWorker + 1}-{Math.min(indexOfLastWorker, sortedWorkers.length)} de {sortedWorkers.length} trabajadores
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="btn-rosen-secondary px-3 py-2 disabled:opacity-50"
                >
                  <FiChevronLeft />
                </button>
                <span className="px-3 py-2 text-sm">
                  Página {currentPage} de {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="btn-rosen-secondary px-3 py-2 disabled:opacity-50"
                >
                  <FiChevronRight />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Componente para cada tarjeta de trabajador
const WorkerAnalysisCard = ({ worker, category, onWorkerClick }) => {
  const getCategoryColor = () => {
    switch (category?.toLowerCase()) {
      case 'tardíos': return 'border-l-red-500 bg-red-50';
      case 'tempranos': return 'border-l-green-500 bg-green-50';
      case 'puntuales': return 'border-l-blue-500 bg-blue-50';
      default: return 'border-l-gray-500 bg-gray-50';
    }
  };

  return (
    <div className={`border-l-4 ${getCategoryColor()} border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between">
        {/* Información principal */}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="font-semibold text-rosen-navy">{worker.nombre}</h3>
            <span className="text-sm text-rosen-gray-60 bg-white px-2 py-1 rounded border">
              {worker.rut}
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            {/* Ubicación */}
            <div className="flex items-center gap-2">
              <FiMapPin className="text-rosen-gray-60" />
              <div>
                <p className="font-medium text-rosen-gray-80">{worker.centro_costo}</p>
                <p className="text-rosen-gray-60">{worker.unidad_productiva}</p>
              </div>
            </div>

            {/* Estadísticas principales */}
            <div className="flex items-center gap-2">
              <FiCalendar className="text-rosen-gray-60" />
              <div>
                <p className="font-medium text-rosen-gray-80">{worker.total_dias} días</p>
                <p className="text-rosen-gray-60">Registros analizados</p>
              </div>
            </div>

          </div>

          {/* Métricas específicas por categoría */}
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            {category?.toLowerCase() === 'tardíos' && (
              <>
                <span className="bg-red-100 text-red-700 px-2 py-1 rounded">
                  {worker.llegadas_tardias} llegadas tarde
                </span>
                <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded">
                  Promedio: {worker.promedio_minutos_tarde} min
                </span>
                <span className="bg-red-200 text-red-800 px-2 py-1 rounded">
                  Máximo: {worker.maximo_minutos_tarde} min
                </span>
              </>
            )}
            
            {category?.toLowerCase() === 'tempranos' && (
              <>
                <span className="bg-green-100 text-green-700 px-2 py-1 rounded">
                  {worker.llegadas_tempranas} llegadas tempranas
                </span>
                <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded">
                  Promedio: {worker.promedio_minutos_temprano} min
                </span>
              </>
            )}
            
            {category?.toLowerCase() === 'puntuales' && (
              <>
                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">
                  {worker.llegadas_puntuales} llegadas puntuales
                </span>
                <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded">
                  {worker.porcentaje_puntualidad}% puntualidad
                </span>
              </>
            )}
          </div>
        </div>

        {/* Botón de acción */}
        <button
          onClick={() => onWorkerClick && onWorkerClick(worker)}
          className="btn-rosen-primary px-4 py-2 text-sm flex items-center gap-2"
        >
          <FiEye />
          Ver Detalle
        </button>
      </div>
    </div>
  );
};

export default BehaviorAnalysisModal;
