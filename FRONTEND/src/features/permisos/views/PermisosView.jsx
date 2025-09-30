import React, { useState, useEffect, useMemo, useRef } from 'react';
import { FiFilter, FiBarChart2, FiUsers, FiFileText, FiClock, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Legend } from 'recharts';
import OrganizationFiltersPanel from '../../../GraficosView/utils/OrganizationFiltersPanel';
import usePuntualidadData from '../../../hooks/usePuntualidadData';
import useNombreSuggestions from '../../../GraficosView/hooks/useNombreSuggestions';
import { API_BASE_URL } from '../../../GraficosView/utils/constants';
import PermisosDetalleModal from '../components/PermisosDetalleModal';

const KpiCard = ({ icon, title, value, onClick }) => (
  <button onClick={onClick} className="bg-white p-6 rounded-lg shadow-md text-left w-full hover:shadow-xl hover:scale-105 transition-all duration-300">
    <div className="flex items-center">
      <div className="p-3 bg-blue-500 text-white rounded-full mr-4">
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className="text-2xl font-bold text-gray-800">{value}</p>
      </div>
    </div>
  </button>
);

const PermisosView = () => {
  const { filterOptions: precargadasFilterOptions, allEmployees: precargadosAllEmployees } = usePuntualidadData();
  const [filters, setFilters] = useState(() => {
    const today = new Date();
    const thirtyOneDaysAgo = new Date(today);
    thirtyOneDaysAgo.setDate(today.getDate() - 31);
    return {
      fechaInicio: thirtyOneDaysAgo.toISOString().split('T')[0],
      fechaFin: today.toISOString().split('T')[0],
      negocio: '',
      unidadProd: '',
      codCentroCosto: '',
      turno: 'todos',
      rut: '',
      nombre: '',
    };
  });

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(true);
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: '',
    data: [],
    columns: [],
    isLoading: false,
    error: null,
  });

  const allWorkers = useMemo(() => precargadosAllEmployees, [precargadosAllEmployees]);
  const { suggestions: nameSuggestions, findSuggestions } = useNombreSuggestions(allWorkers);
  const [showNameSuggestions, setShowNameSuggestions] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const nameInputRef = useRef(null);

  const handleAdvancedNameSearch = (e) => {
    const { value } = e.target;
    setFilters(prev => ({ ...prev, nombre: value, rut: '' }));
    findSuggestions(value);
    if (nameInputRef.current) {
      const rect = nameInputRef.current.getBoundingClientRect();
      setDropdownPosition({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
    }
    setShowNameSuggestions(true);
  };

  const selectNameSuggestion = (suggestion) => {
    setFilters(prev => ({ ...prev, nombre: suggestion.nombre, rut: suggestion.rut }));
    setShowNameSuggestions(false);
  };

  const clearNameSearch = () => {
    setFilters(prev => ({ ...prev, nombre: '', rut: '' }));
    setShowNameSuggestions(false);
  };

  useEffect(() => {
    const loadPermisosData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams(filters);
        const response = await fetch(`${API_BASE_URL}/api/permisos-analysis?${params}`);
        if (!response.ok) {
          throw new Error('Error al cargar los datos de permisos');
        }
        const result = await response.json();
        setData(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    if (filters.fechaInicio && filters.fechaFin) {
      loadPermisosData();
    }
  }, [filters]);

  const handleKpiClick = async (kpiType) => {
    setModalState({ ...modalState, isOpen: true, isLoading: true, error: null, data: [] });

    let url = '';
    let title = '';
    let columns = [];
    let summaryData = null;

    switch (kpiType) {
      case 'totalPermisos':
        title = 'Detalle de Todos los Permisos';
        url = `${API_BASE_URL}/api/permisos-detalle/todos`;
        columns = [
          { header: 'Justificación', key: 'justificacion' },
          { header: 'Nombre', key: 'nombre' },
          { header: 'RUT', key: 'rut' },
          { header: 'Fecha', key: 'fecha' },
          { header: 'Hora Permiso', key: 'horaPermiso' },
          { header: 'Tipo Permiso', key: 'tipoPermiso' },
        ];
        break;
      case 'trabajadoresUnicos':
        title = 'Trabajadores Únicos con Permisos';
        url = `${API_BASE_URL}/api/permisos-detalle/trabajadores-unicos`;
        columns = [
          { header: 'RUT', key: 'RUT_COMPLETO_TRABAJADOR' },
          { header: 'Nombre', key: 'NOMBRE_COMPLETO' },
          { header: 'Centro Costo', key: 'DESC_CENTRO_COSTO' },
          { header: 'N° Permisos', key: 'TOTAL_PERMISOS' },
        ];
        break;
      case 'permisosConSueldo':
        title = 'Detalle de Permisos con Goce de Sueldo';
        url = `${API_BASE_URL}/api/permisos-detalle/tipo-sueldo?tipo=con`;
        columns = [
          { header: 'Justificación', key: 'justificacion' },
          { header: 'Nombre', key: 'nombre' },
          { header: 'RUT', key: 'rut' },
          { header: 'Fecha', key: 'fecha' },
          { header: 'Horas', key: 'horas' },
        ];
        break;
      case 'permisosSinSueldo':
        title = 'Detalle de Permisos sin Goce de Sueldo';
        url = `${API_BASE_URL}/api/permisos-detalle/tipo-sueldo?tipo=sin`;
        columns = [
          { header: 'Justificación', key: 'justificacion' },
          { header: 'Nombre', key: 'nombre' },
          { header: 'RUT', key: 'rut' },
          { header: 'Fecha', key: 'fecha' },
          { header: 'Horas', key: 'horas' },
        ];
        break;
      default:
        setModalState({ ...modalState, isOpen: false });
        return;
    }

    setModalState(prev => ({ ...prev, title, columns, summaryData: null }));

    try {
      const params = new URLSearchParams(filters);
      const finalUrl = url.includes('?') ? `${url}&${params}` : `${url}?${params}`;
      const response = await fetch(finalUrl);
      if (!response.ok) throw new Error('No se pudo cargar el detalle.');
      const detailData = await response.json();

      if (kpiType === 'trabajadoresUnicos') {
        const totalTrabajadores = detailData.length;
        const totalPermisos = detailData.reduce((sum, item) => sum + item.TOTAL_PERMISOS, 0);
        summaryData = [
          { label: 'Total Trabajadores', value: totalTrabajadores },
          { label: 'Total Permisos', value: totalPermisos },
          { label: 'Permisos por Trabajador', value: (totalPermisos / totalTrabajadores).toFixed(2) }
        ];
      }

      setModalState(prev => ({ ...prev, data: detailData, summaryData, isLoading: false }));
    } catch (err) {
      setModalState(prev => ({ ...prev, error: err.message, isLoading: false }));
    }
  };

  const closeModal = () => setModalState({ ...modalState, isOpen: false });

  return (
    <div className="p-6 sm:p-8 bg-gray-50 min-h-screen">
       <PermisosDetalleModal
        isOpen={modalState.isOpen}
        onClose={closeModal}
        title={modalState.title}
        data={modalState.data}
        columns={modalState.columns}
        isLoading={modalState.isLoading}
        error={modalState.error}
        summaryData={modalState.summaryData}
      />
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Análisis de Permisos</h1>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition duration-300"
        >
          <FiFilter className="inline mr-2" />
          {showFilters ? 'Ocultar Filtros' : 'Mostrar Filtros'}
        </button>
      </div>

      {showFilters && (
        <div className="bg-white p-6 rounded-xl shadow-lg mb-6">
          <OrganizationFiltersPanel
            filters={filters}
            setFilters={setFilters}
            allFilterOptions={precargadasFilterOptions?.fullMap || {}}
            nameSearch={{
              nameInputRef,
              nameSuggestions,
              showNameSuggestions,
              dropdownPosition,
              setShowNameSuggestions,
              setDropdownPosition,
              handleAdvancedNameSearch,
              selectNameSuggestion,
              clearNameSearch,
            }}
          />
        </div>
      )}

      {isLoading && <p>Cargando...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {data && (
        <div className="space-y-8">
          {/* KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
            <KpiCard icon={<FiFileText size={24} />} title="Total Permisos" value={data.kpis.totalPermisos} onClick={() => handleKpiClick('totalPermisos')} />
            <KpiCard icon={<FiUsers size={24} />} title="Trabajadores Únicos" value={data.kpis.trabajadoresUnicos} onClick={() => handleKpiClick('trabajadoresUnicos')} />
            <KpiCard icon={<FiClock size={24} />} title="Total Horas Justificadas" value={data.kpis.totalHorasJustificadas} onClick={() => {}} />
            <KpiCard icon={<FiCheckCircle size={24} />} title="Con Goce de Sueldo" value={data.kpis.permisosConSueldo} onClick={() => handleKpiClick('permisosConSueldo')} />
            <KpiCard icon={<FiXCircle size={24} />} title="Sin Goce de Sueldo" value={data.kpis.permisosSinSueldo} onClick={() => handleKpiClick('permisosSinSueldo')} />
            <KpiCard icon={<FiBarChart2 size={24} />} title="Promedio Horas" value={`${data.kpis.promedioHorasPorPermiso} h`} onClick={() => {}} />
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-lg font-semibold text-gray-700 mb-4">Distribución por Tipo de Permiso</h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={data.graficos.distribucionPorTipo} layout="vertical" margin={{ left: 150 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="NOMBRE" width={150} />
                  <Tooltip />
                  <Bar dataKey="CANTIDAD" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-lg font-semibold text-gray-700 mb-4">Tendencia Diaria de Permisos</h3>
               <ResponsiveContainer width="100%" height={400}>
                <LineChart data={data.graficos.tendenciaDiaria}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="FECHA" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="CANTIDAD" stroke="#8884d8" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
           <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-lg font-semibold text-gray-700 mb-4">Distribución Semanal de Permisos</h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={data.graficos.distribucionSemanal}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="DIA" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="CANTIDAD" fill="#82ca9d" />
                </BarChart>
              </ResponsiveContainer>
            </div>


          {/* Tabla de Detalle */}
          <div className="bg-white p-6 rounded-lg shadow-md mt-8">
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Detalle de Registros</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                  <tr>
                    <th className="px-4 py-2">Justificación</th>
                    <th className="px-4 py-2">Nombre</th>
                    <th className="px-4 py-2">RUT</th>
                    <th className="px-4 py-2">Fecha</th>
                    <th className="px-4 py-2">Hora Permiso</th>
                    <th className="px-4 py-2">Tipo Permiso</th>
                  </tr>
                </thead>
                <tbody>
                  {data.tablas.todosLosRegistros.map((row, index) => (
                    <tr key={index} className="bg-white border-b hover:bg-gray-50">
                      <td className="px-4 py-2">{row.justificacion}</td>
                      <td className="px-4 py-2">{row.nombre}</td>
                      <td className="px-4 py-2">{row.rut}</td>
                      <td className="px-4 py-2">{row.fecha}</td>
                      <td className="px-4 py-2">{row.horaPermiso}</td>
                      <td className="px-4 py-2">{row.tipoPermiso}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PermisosView;