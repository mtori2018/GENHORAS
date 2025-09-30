import React, { useState, useEffect } from 'react';
import { FiX, FiUsers, FiAlertTriangle, FiClock, FiBarChart2, FiCalendar } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import DetallesDiasTardeModal from './DetallesDiasTardeModal';

const DetalleAtrasosModal = ({ isOpen, onClose, data, itemData, filters }) => {
  const [detailData, setDetailData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showLateDetailsModal, setShowLateDetailsModal] = useState(false);
  const [selectedWorkerLateDetails, setSelectedWorkerLateDetails] = useState(null);

  useEffect(() => {
    if (isOpen && data && itemData) {
      loadDetailData();
    }
  }, [isOpen, data, itemData]);

  const loadDetailData = async () => {
    setIsLoading(true);
    try {
      const rawData = data.rawData || [];
      
      // Filtrar datos según el item seleccionado
      let filteredData = rawData;
      if (itemData.tipo === 'negocio') {
        filteredData = rawData.filter(item => item.negocio === itemData.valor);
      } else if (itemData.tipo === 'unidad') {
        filteredData = rawData.filter(item => item.unidad_prod === itemData.valor);
      } else if (itemData.tipo === 'centro') {
        filteredData = rawData.filter(item => item.centro_costo === itemData.valor);
      }

      // Analizar trabajadores con atrasos
      const trabajadoresAtrasos = {};
      filteredData.forEach(item => {
        const trabajador = item.nombre || item.rut;
        if (!trabajadoresAtrasos[trabajador]) {
          trabajadoresAtrasos[trabajador] = {
            nombre: item.nombre,
            rut: item.rut,
            centro_costo: item.centro_costo,
            temprano: 0,
            puntual: 0,
            tarde: 0,
            total: 0,
            fechasAtrasos: []
          };
        }
        
        trabajadoresAtrasos[trabajador].total++;
        if (item.llego_temprano_entrada) {
          trabajadoresAtrasos[trabajador].temprano++;
        } else if (item.minutos_tarde_entrada > 0) {
          trabajadoresAtrasos[trabajador].tarde++;
          trabajadoresAtrasos[trabajador].fechasAtrasos.push({
            fecha: item.fecha,
            minutos: item.minutos_tarde_entrada
          });
        } else {
          trabajadoresAtrasos[trabajador].puntual++;
        }
      });

      // Separar trabajadores con atrasos vs predominantemente tardíos
      const trabajadoresConAtrasos = [];
      const trabajadoresPredominantementeTardios = [];

      Object.values(trabajadoresAtrasos).forEach(trabajador => {
        if (trabajador.tarde > 0) {
          trabajador.porcentajeAtrasos = ((trabajador.tarde / trabajador.total) * 100).toFixed(1);
          trabajador.comportamiento = 
            trabajador.tarde >= trabajador.temprano && trabajador.tarde >= trabajador.puntual ? 
            'Predominantemente Tardío' : 
            trabajador.temprano >= trabajador.tarde && trabajador.temprano >= trabajador.puntual ?
            'Predominantemente Temprano' : 'Equilibrado';
          
          trabajadoresConAtrasos.push(trabajador);
          
          if (trabajador.comportamiento === 'Predominantemente Tardío') {
            trabajadoresPredominantementeTardios.push(trabajador);
          }
        }
      });

      // Ordenar por cantidad de atrasos
      trabajadoresConAtrasos.sort((a, b) => b.tarde - a.tarde);
      trabajadoresPredominantementeTardios.sort((a, b) => b.tarde - a.tarde);

      // Estadísticas de distribución
      const distribucionAtrasos = {
        '1-2 atrasos': trabajadoresConAtrasos.filter(t => t.tarde >= 1 && t.tarde <= 2).length,
        '3-5 atrasos': trabajadoresConAtrasos.filter(t => t.tarde >= 3 && t.tarde <= 5).length,
        '6-10 atrasos': trabajadoresConAtrasos.filter(t => t.tarde >= 6 && t.tarde <= 10).length,
        '11+ atrasos': trabajadoresConAtrasos.filter(t => t.tarde >= 11).length
      };

      const datosDistribucion = Object.entries(distribucionAtrasos).map(([rango, cantidad]) => ({
        rango,
        cantidad,
        porcentaje: ((cantidad / trabajadoresConAtrasos.length) * 100).toFixed(1)
      }));

      // Datos para gráfico de torta
      const datosTorta = [
        { name: 'Predominantemente Tardíos', value: trabajadoresPredominantementeTardios.length, color: '#ef4444' },
        { name: 'Con Atrasos Ocasionales', value: trabajadoresConAtrasos.length - trabajadoresPredominantementeTardios.length, color: '#f59e0b' }
      ];

      setDetailData({
        trabajadoresConAtrasos,
        trabajadoresPredominantementeTardios,
        datosDistribucion,
        datosTorta,
        totalConAtrasos: trabajadoresConAtrasos.length,
        totalPredominantes: trabajadoresPredominantementeTardios.length,
        totalRegistrosAtrasos: trabajadoresConAtrasos.reduce((sum, t) => sum + t.tarde, 0),
        promedioAtrasosPorTrabajador: trabajadoresConAtrasos.length > 0 ? 
          (trabajadoresConAtrasos.reduce((sum, t) => sum + t.tarde, 0) / trabajadoresConAtrasos.length).toFixed(1) : 0
      });
    } catch (error) {
      console.error('Error cargando detalle de atrasos:', error);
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

  // Función para abrir modal de días tarde del trabajador
  const abrirDetallesDiasTarde = (trabajador) => {
    // Filtrar datos del trabajador por el período seleccionado
    const rawData = data.rawData || [];
    const trabajadorData = rawData.filter(item =>
      item.nombre === trabajador.nombre &&
      item.rut === trabajador.rut
    );

    // Filtrar solo los días tarde
    const diasTarde = trabajadorData.filter(item => item.minutos_tarde_entrada > 0);

    const workerLateDetails = {
      nombre: trabajador.nombre,
      rut: trabajador.rut,
      centro_costo: trabajador.centro_costo,
      diasTarde: diasTarde.map(dia => ({
        fecha: dia.fecha,
        dia_semana: dia.dia_semana,
        horario_progr_entrada: dia.horario_progr_entrada,
        horario_real_entrada: dia.horario_real_entrada,
        horario_progr_salida: dia.horario_progr_salida,     // ← AGREGADO
        horario_real_salida: dia.horario_real_salida,       // ← AGREGADO
        minutos_tarde_entrada: dia.minutos_tarde_entrada
      })),
      totalDiasTarde: diasTarde.length,
      peorRetraso: diasTarde.length > 0 ? Math.max(...diasTarde.map(d => d.minutos_tarde_entrada)) : 0,
      totalMinutosTarde: diasTarde.reduce((sum, d) => sum + d.minutos_tarde_entrada, 0)
    };

    setSelectedWorkerLateDetails(workerLateDetails);
    setShowLateDetailsModal(true);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-7xl w-full max-h-[95vh] overflow-hidden">
        {/* Header */}
        <div className="bg-rosen-orange text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FiUsers className="text-2xl" />
            <div>
              <h2 className="rosen-title-3 rosen-medium text-white font-inter">
                Detalle de Atrasos - {itemData?.nombre || 'N/A'}
              </h2>
              <p className="text-white text-sm font-inter">
                Análisis detallado de trabajadores con atrasos - Fecha consulta: {formatearFechaConsulta()}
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
              <p className="mt-4 text-rosen-gray font-inter">Cargando detalle de atrasos...</p>
            </div>
          )}

          {!isLoading && detailData && (
            <div className="space-y-8">
              {/* KPIs Principales */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="card-rosen p-6 text-center">
                  <FiUsers className="text-3xl text-rosen-orange mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-orange">{detailData.totalConAtrasos}</div>
                  <div className="text-sm text-rosen-gray">Total con Atrasos</div>
                  <div className="text-xs text-rosen-gray-60">al menos 1 atraso</div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiAlertTriangle className="text-3xl text-rosen-red mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-red">{detailData.totalPredominantes}</div>
                  <div className="text-sm text-rosen-gray">Predominantemente Tardíos</div>
                  <div className="text-xs text-rosen-gray-60">comportamiento habitual</div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiClock className="text-3xl text-rosen-blue mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-blue">{detailData.totalRegistrosAtrasos}</div>
                  <div className="text-sm text-rosen-gray">Total Registros Atrasos</div>
                  <div className="text-xs text-rosen-gray-60">en el período</div>
                </div>
                <div className="card-rosen p-6 text-center">
                  <FiBarChart2 className="text-3xl text-rosen-gray mx-auto mb-2" />
                  <div className="text-2xl font-bold text-rosen-gray">{detailData.promedioAtrasosPorTrabajador}</div>
                  <div className="text-sm text-rosen-gray">Promedio por Trabajador</div>
                  <div className="text-xs text-rosen-gray-60">atrasos por persona</div>
                </div>
              </div>

              {/* Gráficos */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Distribución de Atrasos */}
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">Distribución por Cantidad de Atrasos</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={detailData.datosDistribucion}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="rango" />
                        <YAxis />
                        <Tooltip formatter={(value) => [`${value} trabajadores`, 'Cantidad']} />
                        <Bar dataKey="cantidad" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Gráfico de Torta */}
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">Tipo de Comportamiento</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={detailData.datosTorta}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          innerRadius={40}
                          paddingAngle={3}
                        >
                          {detailData.datosTorta.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => [`${value} trabajadores`, name]} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Listas de Trabajadores */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Trabajadores Predominantemente Tardíos */}
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4 flex items-center gap-2">
                    <FiAlertTriangle className="text-rosen-red" />
                    Todos los Trabajadores Predominantemente Tardíos ({detailData.totalPredominantes})
                  </h3>
                  <p className="text-xs text-rosen-gray-60 mb-4">
                    * Trabajadores cuyo comportamiento predominante es llegar tarde
                  </p>
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {detailData.trabajadoresPredominantementeTardios.map((trabajador, index) => (
                      // ✅ REMOVIDO slice(0, 10): Ahora muestra todos los trabajadores predominantemente tardíos
                      <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                        <div>
                          <div className="font-medium text-sm">{trabajador.nombre}</div>
                          <div className="text-xs text-gray-600">{trabajador.centro_costo}</div>
                          <div className="text-xs text-red-600">
                            {trabajador.tarde} atrasos de {trabajador.total} registros ({trabajador.porcentajeAtrasos}%)
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-gray-500">T:{trabajador.temprano} P:{trabajador.puntual} A:{trabajador.tarde}</div>
                        </div>
                      </div>
                    ))}
                    {detailData.trabajadoresPredominantementeTardios.length > 10 && (
                      <div className="text-center text-sm text-gray-500 py-2">
                        ... y {detailData.trabajadoresPredominantementeTardios.length - 10} más
                      </div>
                    )}
                  </div>
                </div>

                {/* Top Trabajadores con Más Atrasos */}
                <div className="card-rosen p-6">
                  <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4 flex items-center gap-2">
                    <FiClock className="text-rosen-orange" />
                    Todos los Trabajadores con Atrasos ({detailData.trabajadoresConAtrasos?.length || 0})
                  </h3>
                  <p className="text-xs text-rosen-gray-60 mb-4">
                    * Muestra todos los trabajadores que han tenido atrasos, ordenados por cantidad de atrasos
                  </p>
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {detailData.trabajadoresConAtrasos.map((trabajador, index) => (
                      // ✅ REMOVIDO slice(0, 10): Ahora muestra todos los trabajadores con atrasos
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-orange-50 rounded-lg hover:bg-orange-100 cursor-pointer transition-colors"
                        onClick={() => abrirDetallesDiasTarde(trabajador)}
                        title="Clic para ver historial detallado de días tarde"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center text-xs font-bold text-white">
                            {index + 1}
                          </div>
                          <div>
                            <div className="font-medium text-sm">{trabajador.nombre}</div>
                            <div className="text-xs text-gray-600">{trabajador.centro_costo}</div>
                            <div className="text-xs text-orange-600">
                              {trabajador.comportamiento}
                            </div>
                            <div className="text-xs text-blue-600 hover:text-blue-800">👆 Ver días tarde detallados</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-orange-600">{trabajador.tarde} atrasos</div>
                          <div className="text-xs text-gray-600">{trabajador.porcentajeAtrasos}% del tiempo</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Resumen y Recomendaciones */}
              <div className="card-rosen p-6">
                <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">Resumen y Recomendaciones</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <h4 className="font-semibold text-orange-800 mb-2">Análisis de la Situación</h4>
                    <ul className="text-sm text-orange-700 space-y-1">
                      <li>• {detailData.totalConAtrasos} trabajadores han tenido al menos 1 atraso</li>
                      <li>• {detailData.totalPredominantes} tienen comportamiento predominantemente tardío</li>
                      <li>• {detailData.totalConAtrasos - detailData.totalPredominantes} tienen atrasos ocasionales</li>
                      <li>• Promedio de {detailData.promedioAtrasosPorTrabajador} atrasos por trabajador</li>
                    </ul>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-semibold text-blue-800 mb-2">Acciones Recomendadas</h4>
                    <ul className="text-sm text-blue-700 space-y-1">
                      <li>• Priorizar intervención en {detailData.totalPredominantes} trabajadores predominantemente tardíos</li>
                      <li>• Implementar seguimiento preventivo para atrasos ocasionales</li>
                      <li>• Analizar causas específicas en casos con más de 10 atrasos</li>
                      <li>• Establecer plan de mejora personalizado por trabajador</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Detalles de Días Tarde - Usando el componente unificado */}
      <DetallesDiasTardeModal
        isOpen={showLateDetailsModal}
        onClose={() => setShowLateDetailsModal(false)}
        workerLateDetails={selectedWorkerLateDetails}
        filters={{
          fechaInicio: filters?.fechaInicio,
          fechaFin: filters?.fechaFin
        }}
      />
    </div>
  );
};

export default DetalleAtrasosModal;



