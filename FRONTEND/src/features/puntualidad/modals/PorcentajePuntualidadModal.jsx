import React, { useState, useEffect } from 'react';
import { FiX, FiPieChart, FiBarChart2, FiTrendingUp, FiUsers, FiClock, FiCalendar } from 'react-icons/fi';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import DetalleAtrasosModal from './DetalleAtrasosModal';

const PorcentajePuntualidadModal = ({ isOpen, onClose, data, filters }) => {
  const [detailData, setDetailData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [detalleAtrasosModal, setDetalleAtrasosModal] = useState({ isOpen: false, itemData: null });

  useEffect(() => {
    if (isOpen && data) {
      loadDetailData();
    }
  }, [isOpen, data]);

  // Función para generar datos dinámicos por campo específico
  const generateDataByField = (rawData, fieldName, fallbackField, reglaDiezMin = 'todos') => {
    const fieldStats = {};

    // Primero, agrupar por trabajador y campo para determinar el comportamiento predominante
    const trabajadoresPorCampo = {};
    rawData.forEach(item => {
      const campo = item[fieldName] || item[fallbackField] || 'Sin Especificar';
      const trabajador = item.nombre || item.rut;

      if (!trabajadoresPorCampo[campo]) {
        trabajadoresPorCampo[campo] = {};
      }

      if (!trabajadoresPorCampo[campo][trabajador]) {
        trabajadoresPorCampo[campo][trabajador] = {
          temprano: 0,
          tarde: 0,
          puntual: 0,
          total: 0
        };
      }

      trabajadoresPorCampo[campo][trabajador].total++;
      const minutosTarde = Number(item.minutos_tarde_entrada);

      if (item.llego_temprano_entrada) {
        trabajadoresPorCampo[campo][trabajador].temprano++;
      } else if (reglaDiezMin === 'solo10min' && minutosTarde > 10) {
        trabajadoresPorCampo[campo][trabajador].tarde++;
      } else if (reglaDiezMin !== 'solo10min' && minutosTarde > 0) {
        trabajadoresPorCampo[campo][trabajador].tarde++;
      } else {
        trabajadoresPorCampo[campo][trabajador].puntual++;
      }
    });

    // Ahora determinar el comportamiento predominante de cada trabajador por campo
    Object.keys(trabajadoresPorCampo).forEach(campo => {
      fieldStats[campo] = {
        total: 0,
        temprano: 0,
        tarde: 0,
        puntual: 0,
        // Nuevas métricas: trabajadores con al menos algunos atrasos
        trabajadoresConAtrasos: 0,
        totalRegistrosAtrasos: 0
      };

      Object.keys(trabajadoresPorCampo[campo]).forEach(trabajador => {
        const stats = trabajadoresPorCampo[campo][trabajador];
        fieldStats[campo].total++;

        // Contar trabajadores con al menos algunos atrasos
        if (stats.tarde > 0) {
          fieldStats[campo].trabajadoresConAtrasos++;
          fieldStats[campo].totalRegistrosAtrasos += stats.tarde;
        }

        // Determinar comportamiento predominante del trabajador, priorizando Puntual sobre Temprano en empates
        if (stats.tarde > stats.temprano && stats.tarde > stats.puntual) {
          fieldStats[campo].tarde++;
        } else if (stats.puntual >= stats.temprano) {
          fieldStats[campo].puntual++;
        } else {
          fieldStats[campo].temprano++;
        }
      });
    });

    // Convertir a formato para gráfico
    return Object.entries(fieldStats)
      .map(([campo, stats]) => ({
        name: campo.length > 20 ? campo.substring(0, 20) + '...' : campo,
        nameCompleto: campo,
        puntualidad: parseFloat(((stats.temprano + stats.puntual) / stats.total * 100).toFixed(1)),
        total: stats.total,
        puntuales: stats.temprano + stats.puntual,
        tardios: stats.tarde, // Trabajadores con comportamiento predominantemente tardío
        temprano: stats.temprano,
        puntual: stats.puntual,
        // Nuevas métricas más precisas
        trabajadoresConAtrasos: stats.trabajadoresConAtrasos, // Total de trabajadores con al menos algunos atrasos
        totalRegistrosAtrasos: stats.totalRegistrosAtrasos // Total de registros de atrasos
      }))
      .sort((a, b) => b.puntualidad - a.puntualidad);
      // .slice(0, 5); // ✅ REMOVIDO: Ahora muestra todos los elementos
  };

  const loadDetailData = async () => {
    setIsLoading(true);
    try {
      // Usar los datos ya disponibles para crear análisis detallado
      const pieData = data.pieChartData || [];
      const rawData = data.rawData || [];

      // Calcular estadísticas adicionales
      const totalTrabajadores = data.kpis?.totalTrabajadores || 0;
      const porcentajePuntualidad = data.kpis?.porcentajePuntualidadGeneral || 0;

      // Determinar qué tipo de agrupación mostrar según los filtros
      let dynamicData = [];
      let dynamicTitle = "";
      let dynamicKey = "";

      if (!filters.negocio) {
        // Sin filtro de negocio: mostrar por negocio
        dynamicData = generateDataByField(rawData, 'negocio', 'NEGOCIO', filters.reglaDiezMin);
        dynamicTitle = "Todos los Negocios por Puntualidad";
        dynamicKey = "negocio";
      } else if (!filters.unidadProd) {
        // Con negocio pero sin unidad: mostrar por unidad productiva
        dynamicData = generateDataByField(rawData, 'unidad_prod', 'UnidadProd', filters.reglaDiezMin);
        dynamicTitle = "Todas las Unidades Productivas por Puntualidad";
        dynamicKey = "unidad";
      } else {
        // Con negocio y unidad: mostrar por centro de costo
        dynamicData = generateDataByField(rawData, 'centro_costo', 'COD_CENTRO_COSTO', filters.reglaDiezMin);
        dynamicTitle = "Todos los Centros de Costo por Puntualidad";
        dynamicKey = "centro";
      }

      // Usar datos existentes para comparación por centro de costo (para el ranking completo)
      const centroCostoData = data.centroCostoData || [];
      const centroComparison = centroCostoData.map(centro => ({
        centro: centro.centro,
        centroCompleto: centro.centroCompleto || centro.centro,
        puntualidad: parseFloat(centro.porcentajePuntualidad || ((centro.temprano + centro.puntual) / centro.total * 100).toFixed(1)),
        total: centro.total,
        puntuales: centro.temprano + centro.puntual,
        tardios: centro.tarde,
        temprano: centro.temprano,
        puntual: centro.puntual
      })).sort((a, b) => b.puntualidad - a.puntualidad);

      // Crear datos para gráfico de comparación por área
      const areaData = data.areaData || [];
      const areaComparison = areaData.map(area => ({
        area: area.area,
        areaCompleta: area.areaCompleta || area.area,
        puntualidad: parseFloat(area.porcentajePuntualidad || ((area.temprano + area.puntual) / area.total * 100).toFixed(1)),
        total: area.total,
        puntuales: area.temprano + area.puntual,
        tardios: area.tarde,
        temprano: area.temprano,
        puntual: area.puntual
      })).sort((a, b) => b.puntualidad - a.puntualidad);

      setDetailData({
        pieData,
        centroComparison,
        areaComparison,
        dynamicData,
        dynamicTitle,
        dynamicKey,
        totalTrabajadores,
        porcentajePuntualidad,
        mejorCentro: centroComparison[0],
        peorCentro: centroComparison[centroComparison.length - 1],
        mejorArea: areaComparison[0],
        peorArea: areaComparison[areaComparison.length - 1]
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

  // Función para abrir modal de detalle de atrasos
  const abrirDetalleAtrasos = (item, tipo) => {
    const itemData = {
      nombre: item.nameCompleto || item.name,
      valor: item.nameCompleto || item.name,
      tipo: detailData.dynamicKey === 'negocio' ? 'negocio' :
            detailData.dynamicKey === 'unidad' ? 'unidad' : 'centro',
      trabajadoresConAtrasos: item.trabajadoresConAtrasos || item.tardios,
      trabajadoresPredominantes: item.tardios
    };
    setDetalleAtrasosModal({ isOpen: true, itemData });
  };

  if (!isOpen) return null;

  const COLORS = ['#10b981', '#3b82f6', '#ef4444', '#f59e0b'];

  return (
    <div className="modal-rosen-overlay">
      <div className="modal-rosen">
        {/* Header */}
        <div className="bg-rosen-blue text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FiPieChart className="text-2xl" />
            <div>
              <h2 className="rosen-title-3 rosen-medium text-white font-inter">Análisis de Porcentaje de Puntualidad</h2>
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
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-rosen-blue mx-auto"></div>
              <p className="mt-4 text-rosen-gray font-inter">Cargando análisis detallado...</p>
            </div>
          )}

          {!isLoading && detailData && (
            <div className="space-y-8">
              {/* KPIs Principales */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="card-rosen p-6 text-center">
                  <FiUsers className="text-3xl text-rosen-blue mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-blue">{detailData.porcentajePuntualidad.toFixed(1)}%</div>
                  <div className="text-sm text-rosen-gray">Puntualidad General</div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiTrendingUp className="text-3xl text-rosen-green mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-green">
                    {detailData.dynamicData && detailData.dynamicData.length > 0 ? detailData.dynamicData[0].puntualidad : 0}%
                  </div>
                  <div className="text-sm text-rosen-gray">
                    Mejor {detailData.dynamicKey === 'negocio' ? 'Negocio' :
                           detailData.dynamicKey === 'unidad' ? 'Unidad' : 'Centro'}
                  </div>
                  <div className="text-xs text-rosen-gray-60">
                    {detailData.dynamicData && detailData.dynamicData.length > 0 ? detailData.dynamicData[0].name : 'N/A'}
                  </div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiClock className="text-3xl text-rosen-red mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-red">
                    {detailData.dynamicData && detailData.dynamicData.length > 0 ?
                     detailData.dynamicData[detailData.dynamicData.length - 1].puntualidad : 0}%
                  </div>
                  <div className="text-sm text-rosen-gray">
                    {detailData.dynamicKey === 'negocio' ? 'Negocio' :
                     detailData.dynamicKey === 'unidad' ? 'Unidad' : 'Centro'} a Mejorar
                  </div>
                  <div className="text-xs text-rosen-gray-60">
                    {detailData.dynamicData && detailData.dynamicData.length > 0 ?
                     detailData.dynamicData[detailData.dynamicData.length - 1].name : 'N/A'}
                  </div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiBarChart2 className="text-3xl text-rosen-gray mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-gray">{detailData.totalTrabajadores}</div>
                  <div className="text-sm text-rosen-gray">Total Trabajadores</div>
                </div>
              </div>

              {/* Gráficos */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="card-rosen p-6">
                          <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">Distribución de Puntualidad</h3>
                          <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                            <Pie
                              data={detailData.pieData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              outerRadius={80}
                              innerRadius={40}
                              paddingAngle={3}
                            >
                              {detailData.pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value, name) => [`${value} trabajadores`, name]} />
                            </PieChart>
                          </ResponsiveContainer>
                          </div>
                          {/* Leyenda de colores */}
                          <div className="flex flex-wrap gap-4 mt-4">
                          {detailData.pieData.map((entry, index) => (
                            <div key={index} className="flex items-center gap-2 text-xs">
                            <span
                              className="inline-block w-4 h-4 rounded-full"
                              style={{ backgroundColor: entry.color || COLORS[index % COLORS.length] }}
                            ></span>
                            <span>{entry.name}</span>
                            </div>
                          ))}
                          </div>
                        </div>

                        {/* Gráfico Dinámico según Filtros */}
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">
                    {detailData.dynamicTitle || "Todos los Elementos por Puntualidad"}
                  </h3>
                  <p className="text-xs text-rosen-gray-60 mb-4">
                    * Muestra todos los elementos ordenados por puntualidad (basado en comportamiento predominante de trabajadores únicos)
                    {!filters.negocio && " • Sin filtros: agrupado por Negocio"}
                    {filters.negocio && !filters.unidadProd && " • Filtrado por Negocio: agrupado por Unidad Productiva"}
                    {filters.negocio && filters.unidadProd && " • Filtrado por Unidad: agrupado por Centro de Costo"}
                  </p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={detailData.dynamicData || []}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="name"
                          angle={-45}
                          textAnchor="end"
                          height={80}
                          fontSize={10}
                        />
                        <YAxis />
                        <Tooltip
                          formatter={(value, name, props) => [
                            `${value}%`,
                            'Puntualidad',
                            `${props.payload.total} trabajadores únicos`
                          ]}
                          labelFormatter={(label) => {
                            const item = detailData.dynamicData?.find(d => d.name === label);
                            return item ? item.nameCompleto : label;
                          }}
                        />
                        <Bar dataKey="puntualidad" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-3 text-xs text-gray-500">
                    <strong>Filtros activos:</strong>
                    {filters.negocio && ` Negocio: ${filters.negocio}`}
                    {filters.unidadProd && ` | Unidad: ${filters.unidadProd}`}
                    {filters.codCentroCosto && ` | Centro: ${filters.codCentroCosto}`}
                    {!filters.negocio && !filters.unidadProd && !filters.codCentroCosto && " Ninguno"}
                  </div>
                </div>
              </div>

              {/* Análisis y Recomendaciones */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4 flex items-center gap-2">
                    <FiTrendingUp /> Análisis de Rendimiento
                  </h3>
                  <div className="space-y-4">
                    <div className="p-4 bg-green-50 rounded-lg">
                      <h4 className="font-semibold text-green-800 mb-2">Fortalezas Identificadas</h4>
                      <ul className="text-sm text-green-700 space-y-1">
                        <li>• Puntualidad general del {detailData.porcentajePuntualidad.toFixed(1)}% (trabajadores únicos)</li>
                        {detailData.dynamicData && detailData.dynamicData.length > 0 && (
                          <>
                            <li>• Mejor {detailData.dynamicKey}: {detailData.dynamicData[0]?.name} ({detailData.dynamicData[0]?.puntualidad}% - {detailData.dynamicData[0]?.total} trabajadores)</li>
                            <li>• {detailData.dynamicData[0]?.temprano || 0} trabajadores consistentemente tempranos en el mejor {detailData.dynamicKey}</li>
                            <li>• {detailData.dynamicData.filter(d => d.puntualidad >= 80).length} {detailData.dynamicKey}s con puntualidad ≥80%</li>
                          </>
                        )}
                      </ul>
                    </div>
                    <div className="p-4 bg-orange-50 rounded-lg">
                      <h4 className="font-semibold text-orange-800 mb-2">Áreas de Mejora</h4>
                      <ul className="text-sm text-orange-700 space-y-1">
                        {detailData.dynamicData && detailData.dynamicData.length > 0 && (
                          <>
                            <li>• {detailData.dynamicKey} prioritario: {detailData.dynamicData[detailData.dynamicData.length - 1]?.name} ({detailData.dynamicData[detailData.dynamicData.length - 1]?.puntualidad}% - {detailData.dynamicData[detailData.dynamicData.length - 1]?.trabajadoresConAtrasos || detailData.dynamicData[detailData.dynamicData.length - 1]?.tardios} trabajadores con atrasos)</li>
                            <li>• Brecha de rendimiento: {(parseFloat(detailData.dynamicData[0]?.puntualidad || 0) - parseFloat(detailData.dynamicData[detailData.dynamicData.length - 1]?.puntualidad || 0)).toFixed(1)}% entre mejor y peor {detailData.dynamicKey}</li>
                            <li>• {detailData.dynamicData.filter(d => d.puntualidad < 70).length} {detailData.dynamicKey}s con puntualidad crítica (&lt;70%)</li>
                            <li>• Total de {detailData.dynamicData.reduce((sum, d) => sum + (d.trabajadoresConAtrasos || d.tardios), 0)} trabajadores que han tenido atrasos</li>
                            <li>• Total de {detailData.dynamicData.reduce((sum, d) => sum + (d.totalRegistrosAtrasos || 0), 0)} registros de llegadas tardías</li>
                          </>
                        )}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">
                    Todos los {detailData.dynamicKey === 'negocio' ? 'Negocios' :
                                detailData.dynamicKey === 'unidad' ? 'Unidades Productivas' :
                                'Centros de Costo'} ({detailData.dynamicData?.length || 0})
                  </h3>
                  <p className="text-xs text-rosen-gray-60 mb-4">
                    * Basado en comportamiento predominante de trabajadores únicos
                    {!filters.negocio && " • Agrupado por Negocio"}
                    {filters.negocio && !filters.unidadProd && " • Agrupado por Unidad Productiva"}
                    {filters.negocio && filters.unidadProd && " • Agrupado por Centro de Costo"}
                  </p>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {(detailData.dynamicData || []).map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                        onClick={() => abrirDetalleAtrasos(item)}
                        title="Clic para ver detalle de atrasos"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                            index === 0 ? 'bg-green-500' :
                            index === 1 ? 'bg-blue-500' :
                            index === 2 ? 'bg-orange-500' : 'bg-gray-500'
                          }`}>
                            {index + 1}
                          </div>
                          <div>
                            <div className="font-medium text-sm" title={item.nameCompleto}>
                              {item.name}
                            </div>
                            <div className="text-xs text-gray-600">
                              {item.total} trabajadores únicos
                            </div>
                            <div className="text-xs text-gray-500">
                              T:{item.temprano} | P:{item.puntual} | A:{item.trabajadoresConAtrasos || item.tardios}
                            </div>
                            {item.trabajadoresConAtrasos && item.trabajadoresConAtrasos !== item.tardios && (
                              <div className="text-xs text-orange-600 hover:text-orange-800">
                                {item.trabajadoresConAtrasos} con atrasos ({item.tardios} predominantemente) 👆
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-lg">{item.puntualidad}%</div>
                          <div className="text-xs text-gray-600">{item.puntuales}/{item.total} puntuales</div>
                          <div className="text-xs text-gray-500">
                            {((item.puntualidad / 100) * item.total).toFixed(0)} trabajadores
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 text-xs text-gray-500 border-t pt-3">
                    <strong>Leyenda:</strong> T=Tempranos, P=Puntuales, A=Trabajadores con atrasos
                    <br />
                    <span className="text-orange-600">Nota:</span> "A" muestra el total de trabajadores que han tenido al menos algunos atrasos
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Detalle de Atrasos */}
      <DetalleAtrasosModal
        isOpen={detalleAtrasosModal.isOpen}
        onClose={() => setDetalleAtrasosModal({ isOpen: false, itemData: null })}
        data={data}
        itemData={detalleAtrasosModal.itemData}
        filters={filters}
      />
    </div>
  );
};

export default PorcentajePuntualidadModal;
