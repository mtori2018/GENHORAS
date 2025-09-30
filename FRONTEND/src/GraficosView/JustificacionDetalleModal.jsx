import React, { useMemo, useState, useEffect } from 'react';
import { FiX, FiUsers, FiFileText, FiTrendingUp, FiBarChart2, FiCalendar, FiArrowLeft } from 'react-icons/fi';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line } from 'recharts';

// Componente para una tarjeta de KPI individual
const KpiCard = ({ icon, title, value, color }) => (
  <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200 flex items-center">
    <div className={`p-3 rounded-full mr-4 ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm font-medium text-gray-600">{title}</p>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
    </div>
  </div>
);

// Vista de Detalle del Trabajador
const WorkerDetailView = ({ worker, details, onBack }) => {
  const workerDetails = useMemo(() => {
    return details.filter(d => d.rut === worker.rut);
  }, [worker, details]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex-shrink-0 mb-4">
        <button onClick={onBack} className="flex items-center text-sm text-blue-600 hover:underline mb-4">
          <FiArrowLeft className="mr-2" /> Volver al resumen general
        </button>
        <h3 className="text-xl font-bold text-gray-800">{worker.nombre}</h3>
        <p className="text-sm text-gray-500">{worker.rut}</p>
      </div>
      <div className="flex-grow overflow-y-auto">
        <table className="w-full text-sm text-left text-gray-500">
          <thead className="text-xs text-gray-700 uppercase bg-gray-100 sticky top-0 z-10">
            <tr>
              <th scope="col" className="px-4 py-2">Fecha</th>
              <th scope="col" className="px-4 py-2">Día</th>
              <th scope="col" className="px-4 py-2">H. Prog. Entrada</th>
              <th scope="col" className="px-4 py-2">H. Real Entrada</th>
              <th scope="col" className="px-4 py-2">H. Prog. Salida</th>
              <th scope="col" className="px-4 py-2">H. Real Salida</th>
              <th scope="col" className="px-4 py-2">Hora Permiso</th>
              <th scope="col" className="px-4 py-2">Tipo Permiso</th>
            </tr>
          </thead>
          <tbody>
            {workerDetails.map((d, index) => (
              <tr key={index} className="bg-white border-b border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-2">{d.fecha}</td>
                <td className="px-4 py-2">{new Date(d.fecha + 'T00:00:00').toLocaleDateString('es-CL', { weekday: 'long' })}</td>
                <td className="px-4 py-2">{d.horario_progr_entrada || 'N/A'}</td>
                <td className="px-4 py-2">{d.horario_real_entrada || 'N/A'}</td>
                <td className="px-4 py-2">{d.horario_progr_salida || 'N/A'}</td>
                <td className="px-4 py-2">{d.horario_real_salida || 'N/A'}</td>
                <td className="px-4 py-2">{d.hora_min_justificadas || 'N/A'}</td>
                <td className="px-4 py-2">{d.justificacion_tipo || 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Vista de Detalle por Día de la Semana
const DayDetailView = ({ day, details, onBack }) => {
  const dayDetails = useMemo(() => {
    const dayIndex = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].indexOf(day);
    return details.filter(d => new Date(d.fecha + 'T00:00:00').getDay() === dayIndex);
  }, [day, details]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex-shrink-0 mb-4">
        <button onClick={onBack} className="flex items-center text-sm text-blue-600 hover:underline mb-4">
          <FiArrowLeft className="mr-2" /> Volver al resumen general
        </button>
        <h3 className="text-xl font-bold text-gray-800">Registros del día: {day}</h3>
        <p className="text-sm text-gray-500">{dayDetails.length} justificaciones encontradas.</p>
      </div>
      <div className="flex-grow overflow-y-auto">
        <table className="w-full text-sm text-left text-gray-500">
          <thead className="text-xs text-gray-700 uppercase bg-gray-100 sticky top-0 z-10">
            <tr>
              <th scope="col" className="px-4 py-2">Nombre</th>
              <th scope="col" className="px-4 py-2">RUT</th>
              <th scope="col" className="px-4 py-2">Fecha</th>
            </tr>
          </thead>
          <tbody>
            {dayDetails.map((d, index) => (
              <tr key={index} className="bg-white border-b border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-2">{d.nombre}</td>
                <td className="px-4 py-2">{d.rut}</td>
                <td className="px-4 py-2">{d.fecha}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};


export default function JustificacionDetalleModal({ isOpen, data, onClose }) {
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
      setSelectedWorker(null);
      setSelectedDay(null);
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const analysis = useMemo(() => {
    if (!data || !data.detalles || data.detalles.length === 0) {
      return {
        totalJustificaciones: 0,
        trabajadoresUnicos: 0,
        frecuenciaTrabajadores: [],
        distribucionSemanal: [],
        tendenciaDiaria: [],
        fullDetails: [],
      };
    }

    const detalles = data.detalles;
    const totalJustificaciones = detalles.length;

    const conteoPorTrabajador = detalles.reduce((acc, curr) => {
      acc[curr.rut] = (acc[curr.rut] || 0) + 1;
      return acc;
    }, {});
    const trabajadoresUnicos = Object.keys(conteoPorTrabajador).length;

    const frecuenciaTrabajadores = Object.entries(conteoPorTrabajador)
      .map(([rut, count]) => ({
        rut,
        nombre: detalles.find(d => d.rut === rut)?.nombre || 'N/A',
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const diasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const conteoSemanal = { 'Lunes': 0, 'Martes': 0, 'Miércoles': 0, 'Jueves': 0, 'Viernes': 0, 'Sábado': 0, 'Domingo': 0 };
    
    detalles.forEach(d => {
      const fecha = new Date(d.fecha + 'T00:00:00');
      const diaIndex = fecha.getDay();
      const diaNombre = [ 'Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][diaIndex];
      conteoSemanal[diaNombre]++;
    });

    const distribucionSemanal = diasSemana.map(dia => ({
      dia,
      cantidad: conteoSemanal[dia]
    }));

    const conteoPorFecha = detalles.reduce((acc, curr) => {
      acc[curr.fecha] = (acc[curr.fecha] || 0) + 1;
      return acc;
    }, {});
    const tendenciaDiaria = Object.entries(conteoPorFecha)
      .map(([fecha, cantidad]) => ({ fecha, cantidad }))
      .sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

    return {
      totalJustificaciones,
      trabajadoresUnicos,
      frecuenciaTrabajadores,
      distribucionSemanal,
      tendenciaDiaria,
      fullDetails: detalles,
    };
  }, [data]);

  const handleDayClick = (payload) => {
    if (payload && payload.activePayload && payload.activePayload.length > 0) {
      const dayName = payload.activePayload[0].payload.dia;
      setSelectedDay(dayName);
    }
  };

  if (!isOpen || !data) return null;

  const renderMainView = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
      {/* Columna 1: KPIs y Frecuencia por Trabajador */}
      <div className="flex flex-col gap-6 overflow-y-auto pr-2 pb-4">
        <KpiCard 
          icon={<FiFileText size={24} className="text-white" />} 
          title="Total de Justificaciones" 
          value={analysis.totalJustificaciones}
          color="bg-blue-500"
        />
        <KpiCard 
          icon={<FiUsers size={24} className="text-white" />} 
          title="Trabajadores Únicos" 
          value={analysis.trabajadoresUnicos}
          color="bg-green-500"
        />
        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex-1 flex flex-col">
          <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center flex-shrink-0">
            <FiTrendingUp className="mr-2 text-purple-500" />
            Frecuencia por Trabajador
          </h3>
          <div className="space-y-3 overflow-y-auto">
            {analysis.frecuenciaTrabajadores.map((trabajador) => (
              <div key={trabajador.rut} className="bg-gray-50 p-3 rounded-md border border-gray-100 cursor-pointer hover:bg-gray-100" onClick={() => setSelectedWorker(trabajador)}>
                <div className="flex justify-between items-center">
                  <p className="text-sm font-medium text-gray-800 truncate" title={trabajador.nombre}>{trabajador.nombre}</p>
                  <span className="text-sm font-bold text-purple-600 bg-purple-100 px-2 py-1 rounded-full flex-shrink-0">
                    {trabajador.count} {trabajador.count > 1 ? 'veces' : 'vez'}
                  </span>
                </div>
                <p className="text-xs text-gray-500">{trabajador.rut}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Columna 2: Gráficos de Análisis */}
      <div className="flex flex-col gap-6 overflow-y-auto pr-2 pb-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex-1 flex flex-col">
          <h3 className="text-lg font-semibold text-gray-700 mb-2 flex items-center flex-shrink-0">
            <FiBarChart2 className="mr-2 text-teal-500" />
            Distribución Semanal
          </h3>
          <div className="flex-grow">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysis.distribucionSemanal} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" stroke="#64748b" allowDecimals={false} />
                <YAxis type="category" dataKey="dia" stroke="#64748b" fontSize={12} width={80} />
                <Tooltip cursor={{ fill: 'rgba(20, 184, 166, 0.1)' }} />
                <Bar dataKey="cantidad" fill="#14b8a6" name="Cantidad" barSize={20} style={{ cursor: 'pointer' }} onClick={(payload) => setSelectedDay(payload.dia)} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex-1 flex flex-col">
          <h3 className="text-lg font-semibold text-gray-700 mb-2 flex items-center flex-shrink-0">
            <FiCalendar className="mr-2 text-indigo-500" />
            Tendencia en el Tiempo
          </h3>
          <div className="flex-grow">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analysis.tendenciaDiaria} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="fecha" stroke="#64748b" fontSize={10} tickFormatter={(str) => new Date(str + 'T00:00:00').toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' })} />
                <YAxis stroke="#64748b" allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="cantidad" stroke="#6366f1" strokeWidth={2} name="Cantidad" dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Columna 3: Detalle de Registros */}
      <div className="flex flex-col bg-white p-4 rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <h3 className="text-lg font-semibold text-gray-700 mb-4 flex-shrink-0">Detalle de Registros</h3>
        <div className="flex-grow overflow-y-auto">
          <table className="w-full text-sm text-left text-gray-500">
            <thead className="text-xs text-gray-700 uppercase bg-gray-100 sticky top-0 z-10">
              <tr>
                <th scope="col" className="px-4 py-2 w-1/2">Nombre</th>
                <th scope="col" className="px-4 py-2 w-1/4">RUT</th>
                <th scope="col" className="px-4 py-2 w-1/4 text-right">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {analysis.fullDetails.map((detalle, index) => (
                <tr key={index} className="bg-white border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-2 font-medium text-gray-900" title={detalle.nombre}>{detalle.nombre}</td>
                  <td className="px-4 py-2">{detalle.rut}</td>
                  <td className="px-4 py-2 text-right">{detalle.fecha}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4">
      <div className="bg-gray-50 rounded-xl shadow-2xl p-6 md:p-8 w-full h-full max-w-[95vw] max-h-[95vh] transform transition-all duration-300 ease-in-out flex flex-col">
        {/* Encabezado */}
        <div className="flex-shrink-0 flex justify-between items-center mb-6 border-b border-gray-200 pb-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800">{data.nombre}</h2>
            <p className="text-sm text-gray-500">Análisis detallado de la justificación</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors rounded-full p-2">
            <FiX size={28} />
          </button>
        </div>

        {/* Contenido Principal */}
        <div className="flex-grow overflow-hidden">
          {selectedWorker ? (
            <WorkerDetailView 
              worker={selectedWorker} 
              details={analysis.fullDetails} 
              onBack={() => setSelectedWorker(null)} 
            />
          ) : selectedDay ? (
            <DayDetailView
              day={selectedDay}
              details={analysis.fullDetails}
              onBack={() => setSelectedDay(null)}
            />
          ) : (
            renderMainView()
          )}
        </div>
      </div>
    </div>
  );
}