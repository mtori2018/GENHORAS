import React, { useState, useEffect } from 'react';
import { FiX, FiClock, FiTrendingUp, FiAlertCircle, FiBarChart2, FiTarget, FiCalendar } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, LineChart, Line } from 'recharts';

const PromedioAtrasoModal = ({ isOpen, onClose, data, filters }) => {
  const [detailData, setDetailData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && data) {
      loadDetailData();
    }
  }, [isOpen, data]);

  const loadDetailData = async () => {
    setIsLoading(true);
    try {
      const rawData = data.rawData || [];
      const centroCostoData = data.centroCostoData || [];
      
      // Calcular promedios por centro de costo
      const centroPromedios = {};
      rawData.filter(item => item.minutos_tarde_entrada > 0).forEach(item => {
        const centro = item.centro_costo || 'Sin Centro';
        if (!centroPromedios[centro]) {
          centroPromedios[centro] = {
            centro: centro,
            totalMinutos: 0,
            totalAtrasos: 0,
            trabajadores: new Set()
          };
        }
        centroPromedios[centro].totalMinutos += item.minutos_tarde_entrada;
        centroPromedios[centro].totalAtrasos++;
        centroPromedios[centro].trabajadores.add(item.nombre);
      });

      const centroAnalisis = Object.values(centroPromedios).map(centro => ({
        centro: centro.centro.length > 20 ? centro.centro.substring(0, 20) + '...' : centro.centro,
        centroCompleto: centro.centro,
        promedio: (centro.totalMinutos / centro.totalAtrasos).toFixed(1),
        totalAtrasos: centro.totalAtrasos,
        totalMinutos: centro.totalMinutos,
        trabajadoresAfectados: centro.trabajadores.size
      })).sort((a, b) => b.promedio - a.promedio);

      // Análisis de distribución de atrasos
      const distribucionAtrasos = {};
      rawData.filter(item => item.minutos_tarde_entrada > 0).forEach(item => {
        const rango = getMinutoRange(item.minutos_tarde_entrada);
        if (!distribucionAtrasos[rango]) {
          distribucionAtrasos[rango] = 0;
        }
        distribucionAtrasos[rango]++;
      });

      const datosDistribucion = Object.entries(distribucionAtrasos).map(([rango, cantidad]) => ({
        rango,
        cantidad,
        porcentaje: ((cantidad / data.kpis?.totalLlegadasTardias) * 100).toFixed(1)
      }));

      // Top trabajadores por promedio de atraso
      const trabajadorPromedios = {};
      rawData.filter(item => item.minutos_tarde_entrada > 0).forEach(item => {
        const nombre = item.nombre;
        if (!trabajadorPromedios[nombre]) {
          trabajadorPromedios[nombre] = {
            nombre: item.nombre,
            rut: item.rut,
            centro_costo: item.centro_costo,
            totalMinutos: 0,
            totalAtrasos: 0,
            peorAtraso: 0
          };
        }
        trabajadorPromedios[nombre].totalMinutos += item.minutos_tarde_entrada;
        trabajadorPromedios[nombre].totalAtrasos++;
        trabajadorPromedios[nombre].peorAtraso = Math.max(
          trabajadorPromedios[nombre].peorAtraso,
          item.minutos_tarde_entrada
        );
      });

      const topPromedios = Object.values(trabajadorPromedios)
        .filter(t => t.totalAtrasos >= 3) // Solo trabajadores con al menos 3 atrasos
        .map(t => ({
          ...t,
          promedio: (t.totalMinutos / t.totalAtrasos).toFixed(1)
        }))
        .sort((a, b) => b.promedio - a.promedio)
        .slice(0, 10);

      // Análisis de tendencias
      const promedioGeneral = data.kpis?.promedioMinutosAtraso || 0;
      const metaAtraso = 15; // Meta: máximo 15 minutos promedio
      const estadoMeta = promedioGeneral <= metaAtraso ? 'cumple' : 'no_cumple';

      setDetailData({
        promedioGeneral,
        metaAtraso,
        estadoMeta,
        centroAnalisis,
        datosDistribucion,
        topPromedios,
        peorCentro: centroAnalisis[0],
        mejorCentro: centroAnalisis[centroAnalisis.length - 1],
        totalCentrosAfectados: centroAnalisis.length,
        rangoMasFrecuente: datosDistribucion.sort((a, b) => b.cantidad - a.cantidad)[0]
      });
    } catch (error) {
      console.error('Error cargando datos detallados:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getMinutoRange = (minutos) => {
    if (minutos <= 5) return '1-5 min';
    if (minutos <= 10) return '6-10 min';
    if (minutos <= 15) return '11-15 min';
    if (minutos <= 30) return '16-30 min';
    if (minutos <= 60) return '31-60 min';
    return '60+ min';
  };

  // Función para formatear fecha de consulta
  const formatearFechaConsulta = () => {
    const fechaInicio = filters.fechaInicio || 'No especificada';
    const fechaFin = filters.fechaFin || 'No especificada';
    return `${fechaInicio} al ${fechaFin}`;
  };

  if (!isOpen) return null;

  return (
    <div className="modal-rosen-overlay">
      <div className="modal-rosen">
        {/* Header */}
        <div className="bg-rosen-orange text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FiClock className="text-2xl" />
            <div>
              <h2 className="rosen-title-3 rosen-medium text-white font-inter">Análisis de Promedio de Atraso</h2>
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
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-rosen-orange mx-auto"></div>
              <p className="mt-4 text-rosen-gray font-inter">Cargando análisis de promedio de atraso...</p>
            </div>
          )}

          {!isLoading && detailData && (
            <div className="space-y-8">
              {/* KPIs Principales */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="card-rosen p-6 text-center">
                  <FiClock className="text-3xl text-rosen-orange mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-orange">{detailData.promedioGeneral.toFixed(1)}</div>
                  <div className="text-sm text-rosen-gray">Promedio General</div>
                  <div className="text-xs text-rosen-gray-60">minutos de atraso</div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiTarget className={`text-3xl mx-auto mb-2 ${detailData.estadoMeta === 'cumple' ? 'text-rosen-green' : 'text-rosen-red'}`} />
                  <div className={`text-2xl font-bold ${detailData.estadoMeta === 'cumple' ? 'text-rosen-green' : 'text-rosen-red'}`}>
                    {detailData.estadoMeta === 'cumple' ? 'CUMPLE' : 'NO CUMPLE'}
                  </div>
                  <div className="text-sm text-rosen-gray">Meta: ≤{detailData.metaAtraso} min</div>
                  <div className="text-xs text-rosen-gray-60">
                    {detailData.estadoMeta === 'cumple' ? 'Dentro del objetivo' : `${(detailData.promedioGeneral - detailData.metaAtraso).toFixed(1)} min sobre meta`}
                  </div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiTrendingUp className="text-3xl text-rosen-red mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-red">{detailData.peorCentro?.promedio || 0}</div>
                  <div className="text-sm text-rosen-gray">Peor Centro</div>
                  <div className="text-xs text-rosen-gray-60">{detailData.peorCentro?.centro}</div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiBarChart2 className="text-3xl text-rosen-blue mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-blue">{detailData.rangoMasFrecuente?.rango || 'N/A'}</div>
                  <div className="text-sm text-rosen-gray">Rango Más Frecuente</div>
                  <div className="text-xs text-rosen-gray-60">{detailData.rangoMasFrecuente?.cantidad || 0} casos</div>
                </div>
              </div>

              {/* Gráficos */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Promedio por Centro de Costo */}
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">Promedio de Atraso por Centro</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={detailData.centroAnalisis.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="centro" angle={-45} textAnchor="end" height={80} fontSize={10} />
                        <YAxis />
                        <Tooltip 
                          formatter={(value) => [`${value} minutos`, 'Promedio de Atraso']}
                          labelFormatter={(label) => {
                            const centro = detailData.centroAnalisis.find(c => c.centro === label);
                            return centro ? centro.centroCompleto : label;
                          }}
                        />
                        <Bar dataKey="promedio" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Distribución de Atrasos */}
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">Distribución por Rango de Minutos</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={detailData.datosDistribucion}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="rango" />
                        <YAxis />
                        <Tooltip 
                          formatter={(value, name) => [
                            name === 'cantidad' ? `${value} casos` : `${value}%`,
                            name === 'cantidad' ? 'Cantidad' : 'Porcentaje'
                          ]}
                        />
                        <Bar dataKey="cantidad" fill="#ef4444" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Análisis Detallado */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">Top 10 Trabajadores por Promedio de Atraso</h3>
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {detailData.topPromedios.map((trabajador, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center text-xs font-bold text-white">
                            {index + 1}
                          </div>
                          <div>
                            <div className="font-medium text-sm">{trabajador.nombre}</div>
                            <div className="text-xs text-gray-600">{trabajador.centro_costo}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-orange-600">{trabajador.promedio} min</div>
                          <div className="text-xs text-gray-600">{trabajador.totalAtrasos} atrasos</div>
                          <div className="text-xs text-orange-500">Peor: {trabajador.peorAtraso} min</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4 flex items-center gap-2">
                    <FiAlertCircle /> Análisis y Recomendaciones
                  </h3>
                  <div className="space-y-4">
                    <div className={`p-4 rounded-lg ${detailData.estadoMeta === 'cumple' ? 'bg-green-50' : 'bg-red-50'}`}>
                      <h4 className={`font-semibold mb-2 ${detailData.estadoMeta === 'cumple' ? 'text-green-800' : 'text-red-800'}`}>
                        Estado de Meta
                      </h4>
                      <p className={`text-sm ${detailData.estadoMeta === 'cumple' ? 'text-green-700' : 'text-red-700'}`}>
                        {detailData.estadoMeta === 'cumple' 
                          ? `El promedio general de ${detailData.promedioGeneral.toFixed(1)} minutos está dentro de la meta de ${detailData.metaAtraso} minutos.`
                          : `El promedio general de ${detailData.promedioGeneral.toFixed(1)} minutos excede la meta por ${(detailData.promedioGeneral - detailData.metaAtraso).toFixed(1)} minutos.`
                        }
                      </p>
                    </div>

                    <div className="p-4 bg-orange-50 rounded-lg">
                      <h4 className="font-semibold text-orange-800 mb-2">Centros Críticos</h4>
                      <div className="space-y-2">
                        {detailData.centroAnalisis.slice(0, 3).map((centro, index) => (
                          <div key={index} className="flex justify-between text-sm">
                            <span className="text-orange-700">{centro.centro}</span>
                            <span className="font-semibold text-orange-800">{centro.promedio} min promedio</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg">
                      <h4 className="font-semibold text-blue-800 mb-2">Acciones Recomendadas</h4>
                      <ul className="text-sm text-blue-700 space-y-1">
                        <li>• Implementar alertas tempranas en centros con promedio &gt;20 min</li>
                        <li>• Revisar rutas de transporte para trabajadores recurrentes</li>
                        <li>• Establecer horarios flexibles en centros problemáticos</li>
                        <li>• Capacitación en planificación de tiempo</li>
                      </ul>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-800 mb-2">Estadísticas Clave</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-gray-600">Centros Afectados</div>
                          <div className="font-bold text-gray-800">{detailData.totalCentrosAfectados}</div>
                        </div>
                        <div>
                          <div className="text-gray-600">Rango Frecuente</div>
                          <div className="font-bold text-gray-800">{detailData.rangoMasFrecuente?.rango}</div>
                        </div>
                        <div>
                          <div className="text-gray-600">Peor Centro</div>
                          <div className="font-bold text-gray-800">{detailData.peorCentro?.promedio} min</div>
                        </div>
                        <div>
                          <div className="text-gray-600">Mejor Centro</div>
                          <div className="font-bold text-gray-800">{detailData.mejorCentro?.promedio} min</div>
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
    </div>
  );
};

export default PromedioAtrasoModal;
