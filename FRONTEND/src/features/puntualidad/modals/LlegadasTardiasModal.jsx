import React, { useState, useEffect, lazy, Suspense } from 'react';
import { FiX, FiBarChart2, FiAlertTriangle, FiTrendingDown, FiUsers, FiClock, FiCalendar, FiCheckCircle } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { fetchPermisosDetalle } from '../../../api/analysisApi';
import TrabajadoresAtrasosModal from './TrabajadoresAtrasosModal';
import DistribucionSemanalAtrasosChart from '../components/DistribucionSemanalAtrasosChart';

const LlegadasTardiasModal = ({ isOpen, onClose, data, filters, trabajador }) => {
  const [detailData, setDetailData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showLateDetailsModal, setShowLateDetailsModal] = useState(false);
  const [selectedWorkerLateDetails, setSelectedWorkerLateDetails] = useState(null);
  const [showAllWorkersModal, setShowAllWorkersModal] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (trabajador) {
        // Si se pasa un trabajador específico, procesar sus datos
        processSingleWorkerData(trabajador);
      } else if (data) {
        // Si se pasan datos generales, procesarlos
        loadDetailData();
      }
    }
  }, [isOpen, data, trabajador]);

  // Helper para la regla de 10 minutos
  const isLateByRule = (minutos) => {
    if (filters.reglaDiezMin === 'solo10min') return (minutos || 0) > 10;
    return (minutos || 0) > 0; // Default for 'todos'
  };

  const processSingleWorkerData = (worker) => {
    setIsLoading(true);
    // Simular la estructura de datos que el modal espera
    const singleWorkerData = {
      totalLlegadasTardias: worker.tardias,
      porcentajeTardias: 100, // No es aplicable para un solo trabajador
      centroTardias: [],
      areaTardias: [],
      topTardios: [worker],
      peorCentro: { tardias: worker.tardias, centro: worker.centro_costo },
      mejorCentro: { tardias: worker.tardias, centro: worker.centro_costo },
      promedioMinutos: parseFloat(worker.promedio),
    };
    setDetailData(singleWorkerData);
    setIsLoading(false);
  };

  const loadDetailData = async () => {
    setIsLoading(true);
    try {
      const centroCostoData = data.centroCostoData || [];
      const areaData = data.areaData || [];
      const rawData = data.rawData || [];

      // Calcular estadísticas de llegadas tardías
      // Usar el KPI ya calculado en PuntualidadView que respeta la regla de 10 minutos
      const totalLlegadasTardias = data.kpis?.totalLlegadasTardias || 0;
      const totalRegistros = data.kpis?.registrosConHorarios || 0;
      const porcentajeTardias = totalRegistros > 0 ? (totalLlegadasTardias / totalRegistros * 100) : 0;
      
      // Análisis por centro de costo - CORREGIDO para mostrar trabajadores reales con atrasos
      const centroTardias = centroCostoData.map(centro => ({
        centro: centro.centro,
        tardias: centro.trabajadoresConAtrasos || centro.tarde, // Usar trabajadores reales con atrasos
        total: centro.total,
        porcentaje: ((centro.trabajadoresConAtrasos || centro.tarde) / centro.total * 100).toFixed(1),
        impacto: centro.trabajadoresConAtrasos || centro.tarde, // Para ordenar por impacto
        // Información adicional para tooltips
        predominantementeTardios: centro.tarde,
        totalRegistrosAtrasos: centro.totalRegistrosAtrasos || 0
      })).sort((a, b) => b.impacto - a.impacto);

      // Análisis por área - CORREGIDO para mostrar trabajadores reales con atrasos
      const areaTardias = areaData.map(area => ({
        area: area.area,
        tardias: area.trabajadoresConAtrasos || area.tarde, // Usar trabajadores reales con atrasos
        total: area.total,
        porcentaje: ((area.trabajadoresConAtrasos || area.tarde) / area.total * 100).toFixed(1),
        // Información adicional para tooltips
        predominantementeTardios: area.tarde,
        totalRegistrosAtrasos: area.totalRegistrosAtrasos || 0
      })).sort((a, b) => b.tardias - a.tardias);

      // Top trabajadores con más llegadas tardías
      const trabajadoresTardios = {};
      rawData.filter(item => isLateByRule(item.minutos_tarde_entrada)).forEach(item => { // Apply the rule here
        const nombre = item.nombre;
        if (!trabajadoresTardios[nombre]) {
          trabajadoresTardios[nombre] = {
            nombre: item.nombre,
            rut: item.rut,
            centro_costo: item.centro_costo,
            tardias: 0,
            totalMinutos: 0,
            peorRetraso: 0
          };
        }
        trabajadoresTardios[nombre].tardias++;
        trabajadoresTardios[nombre].totalMinutos += item.minutos_tarde_entrada;
        if (item.minutos_tarde_entrada > trabajadoresTardios[nombre].peorRetraso) {
          trabajadoresTardios[nombre].peorRetraso = item.minutos_tarde_entrada;
          trabajadoresTardios[nombre].fechaPeorRetraso = item.fecha;
        }
      });

      const topTardios = Object.values(trabajadoresTardios)
        .sort((a, b) => b.tardias - a.tardias)
        .map(t => ({
          ...t,
          promedio: (t.totalMinutos / t.tardias).toFixed(1)
        }));

      setDetailData({
        totalLlegadasTardias,
        porcentajeTardias,
        centroTardias,
        areaTardias,
        topTardios,
        peorCentro: centroTardias[0],
        mejorCentro: centroTardias[centroTardias.length - 1],
        promedioMinutos: data.kpis?.promedioMinutosAtraso || 0,
      });
    } catch (error) {
      console.error('Error cargando datos detallados:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Función para formatear fecha de consulta
  const formatearFechaConsulta = () => {
    const fechaInicio = filters.fechaInicio || 'No especificada';
    const fechaFin = filters.fechaFin || 'No especificada';
    return `${fechaInicio} al ${fechaFin}`;
  };

  // Función para formatear fechas de forma segura y obtener el día de la semana
  const formatDate = (dateString) => {
    if (!dateString) return { fecha: 'N/A', diaSemana: 'N/A' };
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return { fecha: 'N/A', diaSemana: 'N/A' };
    }
    const options = { weekday: 'long' };
    // Aseguramos que el locale sea español para obtener el nombre del día en español.
    const diaSemana = new Intl.DateTimeFormat('es-ES', options).format(date);
    return {
      fecha: date.toLocaleDateString(), // Formato local, ej: 25/8/2025
      diaSemana: diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1) // Capitalizar
    };
  };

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
  const matchesSearch = (trabajador, searchTerm) => {
    if (!searchTerm) return true;

    const normalizedSearch = normalizeText(searchTerm);
    const normalizedName = normalizeText(trabajador.nombre || '');
    const normalizedCentro = normalizeText(trabajador.centro_costo || '');

    // 1. Búsqueda por centro de costo
    if (normalizedCentro.includes(normalizedSearch)) {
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
  const trabajadoresFiltrados = detailData?.topTardios?.filter(trabajador =>
    matchesSearch(trabajador, searchTerm)
  ) || [];

  // Función para abrir modal de días tarde del trabajador
  const abrirDetallesDiasTarde = async (trabajador) => {
    // 1. Obtener permisos para el trabajador
    const permisos = await fetchPermisosDetalle({
      fechaInicio: filters.fechaInicio,
      fechaFin: filters.fechaFin,
      rut: trabajador.rut,
    });

    // 2. Lógica para verificar si un atraso está justificado
    const isJustificado = (atraso, permisos) => {
      const fechaAtraso = new Date(atraso.fecha_original); // Usar una fecha original sin formato
      const permiso = permisos.find(p => new Date(p.FECHA).toDateString() === fechaAtraso.toDateString());

      if (!permiso) return false;

      // Un permiso justifica un atraso si es de jornada "Mañana"
      return permiso.JORNADA === 'Mañana';
    };

    // 3. Filtrar y enriquecer los datos de días tarde
    const rawData = data.rawData || [];
    const diasTarde = rawData
      .filter(item => item.rut === trabajador.rut && isLateByRule(item.minutos_tarde_entrada))
      .map(atraso => {
        const { fecha, diaSemana } = formatDate(atraso.fecha);
        return {
          ...atraso,
          fecha_original: atraso.fecha, // Guardar fecha original para comparación
          fecha,
          dia_semana: diaSemana,
          justificado: isJustificado(atraso, permisos),
        };
      });

    // 4. Preparar detalles para el modal
    const workerLateDetails = {
      nombre: trabajador.nombre,
      rut: trabajador.rut,
      centro_costo: trabajador.centro_costo,
      diasTarde,
      totalDiasTarde: diasTarde.filter(d => !d.justificado).length, // Contar solo los no justificados
      promedioMinutosTarde: trabajador.promedio,
      peorRetraso: trabajador.peorRetraso,
      totalMinutosTarde: trabajador.tardias * parseFloat(trabajador.promedio),
    };

    setSelectedWorkerLateDetails(workerLateDetails);
    setShowLateDetailsModal(true);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-rosen-overlay">
      <div className="modal-rosen">
        {/* Header */}
        <div className="bg-rosen-red text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FiAlertTriangle className="text-2xl" />
            <div>
              <h2 className="rosen-title-3 rosen-medium text-white font-inter">Análisis de Llegadas Tardías</h2>
              <p className="text-white text-sm font-inter flex items-center gap-2">
                <FiCalendar className="text-sm" />
                Fecha consulta: {formatearFechaConsulta()}
              </p>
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
        <div className="p-6 overflow-y-auto max-h-[calc(95vh-120px)]">
          {isLoading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-rosen-red mx-auto"></div>
              <p className="mt-4 text-rosen-gray font-inter">Cargando análisis de llegadas tardías...</p>
            </div>
          )}

          {!isLoading && detailData && (
            <div className="space-y-8">
              {/* KPIs Principales */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="card-rosen p-6 text-center">
                  <FiAlertTriangle className="text-3xl text-rosen-red mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-red">{detailData.totalLlegadasTardias}</div>
                  <div className="text-sm text-rosen-gray">Total Llegadas Tardías</div>
                  <div className="text-xs text-rosen-gray-60">{detailData.porcentajeTardias.toFixed(1)}% del total</div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiClock className="text-3xl text-rosen-orange mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-orange">{detailData.promedioMinutos.toFixed(1)}</div>
                  <div className="text-sm text-rosen-gray">Promedio Minutos</div>
                  <div className="text-xs text-rosen-gray-60">por llegada tardía</div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiTrendingDown className="text-3xl text-rosen-red mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-red">{detailData.peorCentro?.tardias || 0}</div>
                  <div className="text-sm text-rosen-gray">Centro con Más Atrasos</div>
                  <div className="text-xs text-rosen-gray-60">{detailData.peorCentro?.centro}</div>
                </div>
                <div
                  className="card-rosen p-6 text-center cursor-pointer hover:bg-gray-50 transition-colors border-2 border-transparent hover:border-blue-200"
                  onClick={() => {
                    setShowAllWorkersModal(true);
                  }}
                  title="Clic para ver detalle completo de todos los trabajadores con atrasos"
                >
                  <FiUsers className="text-3xl text-rosen-gray mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-gray">{detailData.topTardios.length}</div>
                  <div className="text-sm text-rosen-gray">Trabajadores Identificados</div>
                  <div className="text-xs text-rosen-gray-60">con atrasos frecuentes</div>
                  <div className="text-xs text-blue-600 hover:text-blue-800 mt-2">👆 Ver detalle completo</div>
                </div>
              </div>

              {/* Gráficos */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Llegadas Tardías por Centro de Costo */}
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">Trabajadores con Atrasos por Centro de Costo</h3>
                  <p className="text-xs text-rosen-gray-60 mb-4">
                    * Muestra el total de trabajadores que han tenido al menos algunos atrasos (no solo predominantemente tardíos)
                  </p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={detailData.centroTardias.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="centro" angle={-45} textAnchor="end" height={80} fontSize={10} />
                        <YAxis />
                        <Tooltip
                          formatter={(value, name, props) => {
                            if (name === 'tardias') {
                              const item = props.payload;
                              return [
                                `${value} trabajadores con atrasos`,
                                'Total con Atrasos',
                                item.predominantementeTardios ?
                                  `(${item.predominantementeTardios} predominantemente tardíos)` : ''
                              ];
                            }
                            return [`${value}%`, 'Porcentaje'];
                          }}
                        />
                        <Bar dataKey="tardias" fill="#ef4444" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Distribución Temporal */}
                <Suspense fallback={<div>Cargando...</div>}>
                  <DistribucionSemanalAtrasosChart rawData={data.rawData} isLoading={isLoading} reglaDiezMin={filters.reglaDiezMin} />
                </Suspense>
              </div>

                        {/* Top Trabajadores y Análisis */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">
                    Todos los Trabajadores con Atrasos ({detailData.topTardios.length})
                  </h3>
                  <div className="mb-3 text-sm text-rosen-gray-60">
                    Lista completa de trabajadores que han tenido al menos un atraso en el período consultado
                  </div>

                  {/* /* Campo de búsqueda */} 
                  <div className="mb-4">
                    <input
                      type="text"
                      placeholder="Buscar por nombre o centro de costo..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rosen-orange focus:border-transparent"
                      style={{ fontSize: '1.1rem', padding: '0.75rem 1rem' }} // Agrandar input
                    />
                    {searchTerm && (
                      <div className="mt-2 text-xs text-rosen-gray-60">
                        Mostrando {trabajadoresFiltrados.length} de {detailData.topTardios.length} trabajadores
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 max-h-[32rem] overflow-y-auto"> {/* Agrandar lista */}
                    {trabajadoresFiltrados.map((trabajador, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-4 bg-red-50 rounded-lg hover:bg-red-100 cursor-pointer transition-colors"
                        onClick={() => abrirDetallesDiasTarde(trabajador)}
                        title="Clic para ver historial detallado del trabajador"
                        style={{ minHeight: '4.5rem' }} // Agrandar cada item
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-base font-bold text-white">
                            {index + 1}
                          </div>
                          <div>
                            <div className="font-medium text-base">{trabajador.nombre}</div>
                            <div className="text-xs text-gray-600">{trabajador.centro_costo}</div>
                            <div className="text-xs text-blue-600 hover:text-blue-800">👆 Ver historial detallado</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-red-600 text-base">{trabajador.tardias} atrasos</div>
                          <div className="text-xs text-gray-600">Promedio: {trabajador.promedio} min</div>
                          <div className="text-xs text-red-500">Peor: {trabajador.peorRetraso} min</div>
                        </div>
                      </div>
                    ))}

                    {/* Mensaje cuando no hay resultados */}
                    {trabajadoresFiltrados.length === 0 && searchTerm && (
                      <div className="text-center py-8 text-rosen-gray-60">
                        <div className="text-lg mb-2">🔍</div>
                        <div>No se encontraron trabajadores que coincidan con "{searchTerm}"</div>
                        <button
                          onClick={() => setSearchTerm('')}
                          className="mt-2 text-sm text-rosen-orange hover:text-rosen-orange-dark underline"
                        >
                          Limpiar búsqueda
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4 flex items-center gap-2">
                    <FiBarChart2 /> Análisis de Impacto
                  </h3>
                  <div className="space-y-4">
                    <div className="p-4 bg-red-50 rounded-lg">
                      <h4 className="font-semibold text-red-800 mb-2">Centros de Mayor Impacto</h4>
                      <div className="space-y-2">
                        {detailData.centroTardias.slice(0, 3).map((centro, index) => (
                          <div key={index} className="flex justify-between text-sm">
                            <span className="text-red-700">{centro.centro}</span>
                            <span className="font-semibold text-red-800">{centro.tardias} trabajadores con atrasos ({centro.porcentaje}%)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="p-4 bg-orange-50 rounded-lg">
                      <h4 className="font-semibold text-orange-800 mb-2">Recomendaciones</h4>
                      <ul className="text-sm text-orange-700 space-y-1">
                        <li>• Implementar seguimiento especial en {detailData.peorCentro?.centro}</li>
                        <li>• Revisar horarios de entrada en centros problemáticos</li>
                        <li>• Capacitación en gestión del tiempo para trabajadores recurrentes</li>
                        <li>• Analizar causas específicas de atrasos por centro</li>

                        <li>• Enfocar esfuerzos en días laborales donde se concentran la mayoría de atrasos</li>
                      </ul>
                    </div>

                    <div className="p-4 bg-green-50 rounded-lg">
                      <h4 className="font-semibold text-green-800 mb-2">Estadísticas de Trabajadores</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-green-600">Total Trabajadores con Atrasos</div>
                          <div className="font-bold text-green-800">{detailData.topTardios.length}</div>
                        </div>
                        <div>
                          <div className="text-green-600">Promedio Atrasos por Trabajador</div>
                          <div className="font-bold text-green-800">
                            {detailData.topTardios.length > 0 ?
                              (detailData.topTardios.reduce((sum, t) => sum + t.tardias, 0) / detailData.topTardios.length).toFixed(1) :
                              '0'
                            }
                          </div>
                        </div>
                        <div>
                          <div className="text-green-600">Trabajador con Más Atrasos</div>
                          <div className="font-bold text-green-800">
                            {detailData.topTardios[0]?.tardias || 0} atrasos
                          </div>
                        </div>
                        <div>
                          <div className="text-green-600">Promedio Minutos por Atraso</div>
                          <div className="font-bold text-green-800">
                            {detailData.topTardios.length > 0 ?
                              (detailData.topTardios.reduce((sum, t) => sum + parseFloat(t.promedio), 0) / detailData.topTardios.length).toFixed(1) :
                              '0'
                            } min
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg">
                      <h4 className="font-semibold text-blue-800 mb-2">Métricas Clave</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-blue-600">Total Registros Atrasos</div>
                          <div className="font-bold text-blue-800">{detailData.totalLlegadasTardias}</div>
                        </div>
                        <div>
                          <div className="text-blue-600">Impacto %</div>
                          <div className="font-bold text-blue-800">{detailData.porcentajeTardias.toFixed(1)}%</div>
                        </div>
                        <div>
                          <div className="text-blue-600">Días Laborales</div>
                          <div className="font-bold text-blue-800">{detailData.tardiasLaborales}</div>
                          <div className="text-xs text-blue-600">
                            {detailData.totalLlegadasTardias > 0 ?
                              ((detailData.tardiasLaborales / detailData.totalLlegadasTardias) * 100).toFixed(1) + '%' :
                              '0%'
                            }
                          </div>
                        </div>
                        <div>
                          <div className="text-blue-600">Fines de Semana</div>
                          <div className="font-bold text-blue-800">{detailData.tardiasFindesSemana}</div>
                          <div className="text-xs text-blue-600">
                            {detailData.totalLlegadasTardias > 0 ?
                              ((detailData.tardiasFindesSemana / detailData.totalLlegadasTardias) * 100).toFixed(1) + '%' :
                              '0%'
                            }
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Detalles de Días Tarde */}
      {showLateDetailsModal && selectedWorkerLateDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[90]">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
            <div className="bg-red-600 text-white p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold">Detalles de Días Tarde - {selectedWorkerLateDetails.nombre}</h2>
              <button
                onClick={() => setShowLateDetailsModal(false)}
                className="text-white hover:text-gray-200"
              >
                <FiX className="text-2xl" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="mb-4">
                <p className="text-gray-600">
                  Período consultado: {filters.fechaInicio || 'No especificada'} al {filters.fechaFin || 'No especificada'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
                  <div className="bg-red-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-red-600">{selectedWorkerLateDetails.totalDiasTarde}</div>
                    <div className="text-sm text-red-600">Total Días Tarde</div>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-orange-600">{selectedWorkerLateDetails.promedioMinutosTarde}</div>
                    <div className="text-sm text-orange-600">Promedio Minutos</div>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-yellow-600">{selectedWorkerLateDetails.peorRetraso}</div>
                    <div className="text-sm text-yellow-600">Peor Retraso (min)</div>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-gray-600">{selectedWorkerLateDetails.totalMinutosTarde.toFixed(0)}</div>
                    <div className="text-sm text-gray-600">Total Minutos Tarde</div>
                  </div>
                </div>
              </div>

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
                        Justificación
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Salida
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Permanencia
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Centro Costo
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {selectedWorkerLateDetails.diasTarde.map((dia, index) => {
                      // Calcular diferencia de permanencia
                      const calcularDiferenciaPermanencia = () => {
                        if (!dia.horario_progr_salida || !dia.horario_real_salida) {
                          return { diferencia: 0, texto: 'N/A', color: 'text-gray-500' };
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
                            <div className={`text-lg font-bold ${dia.justificado ? 'text-green-600' : 'text-red-600'}`}>
                              +{dia.minutos_tarde_entrada} min
                            </div>
                            <div className="text-xs text-gray-500">{dia.justificado ? 'Justificado' : 'tarde'}</div>
                          </td>
                          <td className="px-4 py-3">
                            {dia.justificado && (
                              <div className="flex items-center text-green-600" title="Atraso justificado por permiso matutino">
                                <FiCheckCircle className="mr-2" />
                                <span className="text-xs">Permiso</span>
                              </div>
                            )}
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
                            <div className="text-xs text-gray-500">permanencia</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-gray-600">
                              {dia.centro_costo || 'N/A'}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {selectedWorkerLateDetails.diasTarde.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No se encontraron días tarde para este trabajador en el período consultado.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Todos los Trabajadores con Atrasos */}
      {showAllWorkersModal && (
        <TrabajadoresAtrasosModal
          isOpen={showAllWorkersModal}
          onClose={() => setShowAllWorkersModal(false)}
          trabajadores={detailData?.topTardios || []}
          filters={filters || {}}
          onWorkerClick={abrirDetallesDiasTarde}
        />
      )}
    </div>
  );
};

export default LlegadasTardiasModal;
