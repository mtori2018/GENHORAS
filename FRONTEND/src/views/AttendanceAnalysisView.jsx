import React, { useState, useEffect, useMemo } from 'react';
// Se importan todos los iconos necesarios para la nueva interfaz
import { FiUsers, FiBarChart2, FiPieChart, FiTrendingDown, FiFilter, FiAlertOctagon, FiStar, FiCheckCircle, FiCpu, FiX, FiSearch } from 'react-icons/fi';
// Se importan todos los componentes de Recharts necesarios para los nuevos gráficos
import { BarChart, Bar, LineChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

// --- Sub-componentes Visuales ---

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        let realValue, predictionValue, confidenceValue;
        payload.forEach(p => {
            if (p.dataKey === 'Real') realValue = p.value;
            if (p.dataKey === 'Predicción') predictionValue = p.value;
            if (p.dataKey === 'Confianza') confidenceValue = p.value;
        });

        return (
            <div className="p-3 bg-gray-900 text-white rounded-lg shadow-xl border border-gray-700 text-sm">
                <p className="font-bold mb-2 text-blue-400">{label}</p>
                {realValue !== undefined && <p style={{ color: '#e5e7eb' }}>Real: <span className="font-mono font-bold">{realValue.toFixed(1)}</span></p>}
                {predictionValue !== undefined && <p style={{ color: '#60a5fa' }}>Predicción: <span className="font-mono font-bold">{predictionValue.toFixed(1)}</span></p>}
                {confidenceValue && <p className="text-gray-400 text-xs mt-1">Intervalo: <span className="font-mono">{confidenceValue[0].toFixed(1)} - {confidenceValue[1].toFixed(1)}</span></p>}
            </div>
        );
    }
    return null;
};

const StatCard = ({ icon: Icon, title, value, color, onClick }) => (
    <div 
        className={`bg-white p-6 rounded-xl shadow-lg border-l-4 transition-all duration-300 ${onClick ? 'cursor-pointer hover:shadow-2xl hover:-translate-y-1' : ''}`}
        style={{ borderColor: color }}
        onClick={onClick}
    >
        <div className="flex items-center gap-4">
            <Icon style={{ color: color }} size={28} />
            <div>
                <p className="text-3xl font-bold text-gray-800">{value}</p>
                <h4 className="text-sm font-medium text-gray-500">{title}</h4>
            </div>
        </div>
    </div>
);

const InsightCard = ({ insight }) => {
    const styles = {
        Resumen: { icon: FiCheckCircle, color: '#3b82f6' },
        Observación: { icon: FiStar, color: '#f97316' },
        Crítico: { icon: FiAlertOctagon, color: '#ef4444' },
    };
    const { icon: Icon, color } = styles[insight.type] || styles.Resumen;

    return (
        <div className="bg-white p-4 rounded-lg shadow-sm border-t-4" style={{ borderColor: color }}>
            <h4 className="font-bold flex items-center gap-2" style={{ color: color }}><Icon/> {insight.title}</h4>
            <p className="text-sm text-gray-700 mt-2">{insight.text}</p>
            <p className="text-xs text-gray-500 mt-3 bg-gray-50 p-2 rounded-md"><strong>Recomendación:</strong> {insight.recommendation}</p>
        </div>
    );
};

// --- [NUEVO] Componente Modal para Detalles de Riesgo ---
const RiskDetailModal = ({ modalContent, onClose }) => {
    const [searchTerm, setSearchTerm] = useState('');

    if (!modalContent) return null;

    const filteredEmployees = modalContent.employees.filter(emp => 
        emp.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.departamento.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-100 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <header className="flex justify-between items-center p-4 border-b border-gray-300">
                    <h2 className="text-xl font-bold text-gray-800">{modalContent.title} ({filteredEmployees.length})</h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-200 transition-colors"><FiX size={24} /></button>
                </header>
                <div className="p-4 border-b border-gray-200">
                    <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Buscar por nombre o departamento..."
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg input-with-icon"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                <div className="p-2 overflow-y-auto">
                    {modalContent.isLoading ? (
                        <p className="text-center p-10">Cargando detalles...</p>
                    ) : (
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-200 text-gray-600 sticky top-0">
                                <tr>
                                    <th className="p-3">Nombre</th>
                                    <th className="p-3">Departamento</th>
                                    <th className="p-3 text-right">Puntaje de Riesgo</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredEmployees.map(emp => (
                                    <tr key={emp.rut} className="border-b hover:bg-white">
                                        <td className="p-3 font-medium">{emp.nombre}</td>
                                        <td className="p-3 text-gray-500">{emp.departamento}</td>
                                        <td className="p-3 text-right font-bold text-red-600">{emp.totalScore.toFixed(0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};


// --- Vista Principal ---
const getMonthDateRange = () => {
    // Usar fechas de 2025 como solicitado
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
    return { firstDay, lastDay };
};

const AttendanceAnalysisView = () => {
    // --- ESTADO COMPLETO ---
    const [analysisData, setAnalysisData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filters, setFilters] = useState({
        fechaInicio: getMonthDateRange().firstDay,
        fechaFin: getMonthDateRange().lastDay,
        nivel1: '',
        unidad: '',
        tipoCeco: '',
        codCentroCosto: '',
        rut: ''
    });
    const [filterOptionsData, setFilterOptionsData] = useState({ fullMap: {} });
    const [employeeOptions, setEmployeeOptions] = useState([]);
    
    // --- Estado para la modal ---
    const [modalContent, setModalContent] = useState(null);

    // --- Lógica de filtros en cascada ---
    const cascadingFilterOptions = useMemo(() => {
        const { fullMap } = filterOptionsData;
        if (!fullMap || Object.keys(fullMap).length === 0) return { niveles1: [], unidades: [], tiposCeco: [], centrosDeCosto: [] };
        
        const allNiveles1 = [...new Set(Object.values(fullMap).map(item => item['Nivel 1'] || 'Materias Primas'))].sort();
        if (!filters.nivel1) return { niveles1: allNiveles1, unidades: [], tiposCeco: [], centrosDeCosto: [] };
        
        const itemsInNivel1 = Object.entries(fullMap).filter(([_, item]) => (item['Nivel 1'] || 'Materias Primas') === filters.nivel1);
        const unidadesInNivel1 = [...new Set(itemsInNivel1.map(([_, item]) => item.Unidad))].sort();
        if (!filters.unidad) return { niveles1: allNiveles1, unidades: unidadesInNivel1, tiposCeco: [], centrosDeCosto: [] };

        let itemsInUnidad = itemsInNivel1.filter(([_, item]) => item.Unidad === filters.unidad);
        const tiposCecoInUnidad = [...new Set(itemsInUnidad.map(([_, item]) => item.TipoCeco).filter(Boolean))].sort();
        if (filters.tipoCeco) itemsInUnidad = itemsInUnidad.filter(([_, item]) => item.TipoCeco === filters.tipoCeco);
        
        const centrosDeCostoInSelection = itemsInUnidad.map(([code, item]) => ({ code, description: `${item['Descripcion Ceco']} (${code})` })).sort((a, b) => a.description.localeCompare(b.description));
        return { niveles1: allNiveles1, unidades: unidadesInNivel1, tiposCeco: tiposCecoInUnidad, centrosDeCosto: centrosDeCostoInSelection };
    }, [filters, filterOptionsData]);

    // --- Llamada a la API de análisis principal ---
    const handleApplyFilters = async () => {
        setIsLoading(true);
        setError(null);
        setAnalysisData(null);
        
        const queryParams = new URLSearchParams({
            fechaInicio: filters.fechaInicio,
            fechaFin: filters.fechaFin
        });

        if (filters.rut) queryParams.append('rut', filters.rut);
        else if (filters.codCentroCosto) queryParams.append('codCentroCosto', filters.codCentroCosto);
        else {
            if (filters.nivel1) queryParams.append('nivel1', filters.nivel1);
            if (filters.unidad) queryParams.append('unidad', filters.unidad);
            if (filters.tipoCeco) queryParams.append('tipoCeco', filters.tipoCeco);
        }

        try {
            const response = await fetch(`/api/risk-analysis?${queryParams.toString()}`);
            if (!response.ok) {
                const errData = await response.json().catch(() => ({ message: `Error del servidor: ${response.status}` }));
                throw new Error(errData.message || 'Error al obtener datos de análisis.');
            }
            const data = await response.json();
            setAnalysisData(data);
        } catch (e) {
            setError(e.message);
        } finally {
            setIsLoading(false);
        }
    };

    // --- Lógica para abrir la modal y buscar sus datos ---
    const handleOpenRiskDetail = async (riskLevel, title) => {
        setModalContent({ title, employees: [], isLoading: true });

        const queryParams = new URLSearchParams({
            fechaInicio: filters.fechaInicio,
            fechaFin: filters.fechaFin,
            riskLevel: riskLevel
        });
        if (filters.rut) queryParams.append('rut', filters.rut);
        else if (filters.codCentroCosto) queryParams.append('codCentroCosto', filters.codCentroCosto);
        else {
            if (filters.nivel1) queryParams.append('nivel1', filters.nivel1);
            if (filters.unidad) queryParams.append('unidad', filters.unidad);
            if (filters.tipoCeco) queryParams.append('tipoCeco', filters.tipoCeco);
        }

        try {
            const response = await fetch(`/api/risk-group-details?${queryParams.toString()}`);
            if (!response.ok) throw new Error("No se pudo cargar el detalle del grupo.");
            const employees = await response.json();
            setModalContent({ title, employees, isLoading: false });
        } catch (err) {
            console.error(err);
            setModalContent({ title: "Error", employees: [], isLoading: false, error: err.message });
        }
    };

    const handleCloseModal = () => setModalContent(null);

    // --- Hooks de Carga y Filtros ---
    useEffect(() => {
        const loadFilterOptions = async () => {
            try {
                const response = await fetch('/api/filter-options');
                if (!response.ok) throw new Error('No se pudieron cargar las opciones de filtro.');
                const optionsData = await response.json();
                setFilterOptionsData(optionsData);
            } catch (e) {
                setError(e.message);
            }
        };
        loadFilterOptions();
    }, []);

    useEffect(() => {
        const fetchEmployees = async () => {
            if (!filters.fechaInicio || !filters.fechaFin) return;
            const queryParams = new URLSearchParams({ fechaInicio: filters.fechaInicio, fechaFin: filters.fechaFin });
            if (filters.nivel1) queryParams.append('nivel1', filters.nivel1);
            if (filters.unidad) queryParams.append('unidad', filters.unidad);
            if (filters.tipoCeco) queryParams.append('tipoCeco', filters.tipoCeco);
            if (filters.codCentroCosto) queryParams.append('codCentroCosto', filters.codCentroCosto);
            try {
                const response = await fetch(`/api/employees?${queryParams.toString()}`);
                const data = await response.json();
                setEmployeeOptions(data);
            } catch (error) {
                console.error("Error al cargar empleados:", error);
                setEmployeeOptions([]);
            }
        };
        fetchEmployees();
    }, [filters.fechaInicio, filters.fechaFin, filters.nivel1, filters.unidad, filters.tipoCeco, filters.codCentroCosto]);

    useEffect(() => {
        if (filterOptionsData.fullMap && Object.keys(filterOptionsData.fullMap).length > 0) {
            handleApplyFilters();
        }
    }, [filterOptionsData]);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => {
            const newFilters = { ...prev, [name]: value };
            if (name === 'nivel1') { newFilters.unidad = ''; newFilters.tipoCeco = ''; newFilters.codCentroCosto = ''; newFilters.rut = ''; }
            if (name === 'unidad') { newFilters.tipoCeco = ''; newFilters.codCentroCosto = ''; newFilters.rut = ''; }
            if (name === 'tipoCeco') { newFilters.codCentroCosto = ''; newFilters.rut = ''; }
            if (name === 'codCentroCosto') { newFilters.rut = ''; }
            return newFilters;
        });
    };

    const COLORS_PIE = ['#ef4444', '#f97316', '#eab308', '#22c55e'];

    return (
        <div className="p-6 sm:p-8 bg-rosen-gray-50 min-h-screen">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-rosen-navy">Centro de Análisis de Riesgo Operacional</h1>
                    <p className="text-rosen-gray-600 mt-2">Evaluación integral del personal basada en comportamiento y predicción.</p>
                </div>
                <button
                    onClick={handleApplyFilters}
                    disabled={isLoading}
                    className={`btn-rosen-primary flex items-center gap-2 ${
                        isLoading ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                >
                    <FiFilter />
                    <span>{isLoading ? 'Analizando...' : 'Aplicar Filtros'}</span>
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Área principal de contenido */}
                <div className="lg:col-span-3">

            {/* Contenido principal del Dashboard */}
            {isLoading && <div className="text-center p-20 font-semibold text-blue-600 text-lg">Realizando análisis profundo de datos...</div>}
            {error && <div className="p-10 text-center bg-red-50 border border-red-200 rounded-lg text-red-600">{error}</div>}
            
            {!isLoading && !error && analysisData && (
                <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <StatCard icon={FiUsers} title="Empleados Analizados" value={analysisData.kpis.totalEmployees} color="#3b82f6" onClick={() => handleOpenRiskDetail('All', 'Listado de Empleados Analizados')} />
                        <StatCard icon={FiBarChart2} title="Puntaje de Riesgo Promedio" value={analysisData.kpis.avgRiskScore.toFixed(0)} color="#f97316" />
                        <StatCard icon={FiAlertOctagon} title="Empleados en Riesgo Alto/Crítico" value={analysisData.kpis.highRiskCount} color="#ef4444" onClick={() => handleOpenRiskDetail('HighCritical', 'Listado de Empleados en Riesgo Alto y Crítico')} />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-1 flex flex-col gap-8">
                            <div className="bg-white p-6 rounded-xl shadow-lg">
                                <h3 className="font-bold text-lg">Distribución del Riesgo</h3>
                                <p className="text-sm text-gray-500 mb-4">Clasificación de empleados según su puntaje.</p>
                                <div className="h-64 mt-4">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={Object.entries(analysisData.riskDistribution).map(([name, value]) => ({ name, Empleados: value }))}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="name" fontSize={10} interval={0} angle={-30} textAnchor="end" height={50} />
                                            <YAxis allowDecimals={false}/>
                                            <Tooltip />
                                            <Bar dataKey="Empleados" fill="#3b82f6" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-xl shadow-lg">
                                <h3 className="font-bold text-lg">Factores de Riesgo</h3>
                                <p className="text-sm text-gray-500 mb-4">Contribución de cada anomalía al riesgo total.</p>
                                <div className="h-64 mt-4">
                                   <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={analysisData.riskDrivers} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={3} label>
                                                {analysisData.riskDrivers.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS_PIE[index % COLORS_PIE.length]} />)}
                                            </Pie>
                                            <Tooltip formatter={(value) => `${value.toFixed(0)} puntos`}/>
                                            <Legend/>
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                        <div className="lg:col-span-2 flex flex-col">
                            <div className="bg-white p-6 rounded-xl shadow-lg h-full">
                                <h3 className="font-bold text-lg"><FiTrendingDown/> Pronóstico de Ausentismo</h3>
                                <p className="text-sm text-gray-500 mb-4">Proyección de ausencias con su intervalo de confianza.</p>
                                <div className="h-96 mt-4">
                                   <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={analysisData.predictiveChartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="day" fontSize={12}/>
                                            <YAxis allowDecimals={false} fontSize={12}/>
                                            <Tooltip content={<CustomTooltip/>}/>
                                            <Legend/>
                                            <Area type="monotone" dataKey="Confianza" stroke="none" fill="#3b82f6" fillOpacity={0.2} name="Intervalo de Confianza"/>
                                            <Line type="monotone" name="Ausentismo Real" dataKey="Real" stroke="#1f2937" strokeWidth={2} dot={false}/>
                                            <Line type="monotone" name="Predicción" dataKey="Predicción" stroke="#3b82f6" strokeWidth={2} strokeDasharray="3 3"/>
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 grid grid-cols-1 lg:grid-cols-5 gap-8">
                        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-lg">
                            <h3 className="font-bold text-xl mb-4 flex items-center gap-2"><FiCpu/> Centro de Inteligencia</h3>
                            <div className="space-y-4">
                                {analysisData.insights.map((insight, i) => <InsightCard key={i} insight={insight} />)}
                            </div>
                        </div>
                        <div className="lg:col-span-3 bg-white p-6 rounded-xl shadow-lg">
                            <h3 className="font-bold text-xl mb-4">Top 10 Empleados con Mayor Riesgo</h3>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-gray-50 text-gray-600">
                                        <tr>
                                            <th className="p-3">Nombre</th>
                                            <th className="p-3">Departamento</th>
                                            <th className="p-3 text-right">Puntaje de Riesgo</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {analysisData.topRiskEmployees.map(emp => (
                                            <tr key={emp.rut} className="border-b hover:bg-gray-50">
                                                <td className="p-3 font-medium">{emp.nombre}</td>
                                                <td className="p-3 text-gray-500">{emp.departamento}</td>
                                                <td className="p-3 text-right font-bold text-red-600">{emp.totalScore.toFixed(0)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

                </div>

                {/* Panel de filtros lateral */}
                <div className="lg:col-span-1">
                    <div className="bg-white p-6 rounded-xl shadow-lg sticky top-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-6">Filtros</h3>

                        {/* Fechas */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha Inicio</label>
                            <input
                                type="date"
                                name="fechaInicio"
                                value={filters.fechaInicio}
                                onChange={handleFilterChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                            />
                        </div>

                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha Fin</label>
                            <input
                                type="date"
                                name="fechaFin"
                                value={filters.fechaFin}
                                onChange={handleFilterChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                            />
                        </div>

                        {/* Filtro por Negocio (Nivel 1) */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Negocio</label>
                            <select
                                name="nivel1"
                                value={filters.nivel1}
                                onChange={handleFilterChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                            >
                                <option value="">Todos los negocios</option>
                                {cascadingFilterOptions.niveles1.map(nivel1 => (
                                    <option key={nivel1} value={nivel1}>{nivel1}</option>
                                ))}
                            </select>
                        </div>

                        {/* Filtro por Unidad */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Unidad</label>
                            <select
                                name="unidad"
                                value={filters.unidad}
                                onChange={handleFilterChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                                disabled={!filters.nivel1}
                            >
                                <option value="">Todas las unidades</option>
                                {cascadingFilterOptions.unidades.map(unidad => (
                                    <option key={unidad} value={unidad}>{unidad}</option>
                                ))}
                            </select>
                        </div>

                        {/* Filtro por Tipo Ceco */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo Ceco</label>
                            <select
                                name="tipoCeco"
                                value={filters.tipoCeco}
                                onChange={handleFilterChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                                disabled={!filters.unidad}
                            >
                                <option value="">Todos los tipos</option>
                                {cascadingFilterOptions.tiposCeco.map(tipo => (
                                    <option key={tipo} value={tipo}>{tipo}</option>
                                ))}
                            </select>
                        </div>

                        {/* Filtro por Centro de Costo */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Centro de Costo</label>
                            <select
                                name="codCentroCosto"
                                value={filters.codCentroCosto}
                                onChange={handleFilterChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                                disabled={!filters.unidad}
                            >
                                <option value="">Todos los centros</option>
                                {cascadingFilterOptions.centrosDeCosto.map(centro => (
                                    <option key={centro.code} value={centro.code}>
                                        {centro.description}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Filtro por Empleado */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Empleado</label>
                            <select
                                name="rut"
                                value={filters.rut}
                                onChange={handleFilterChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                                disabled={employeeOptions.length === 0}
                            >
                                <option value="">Todos los empleados</option>
                                {employeeOptions.map(emp => (
                                    <option key={emp.RUT_COMPLETO_TRABAJADOR} value={emp.RUT_COMPLETO_TRABAJADOR}>
                                        {`${emp.NOMBRE_COMPLETO} (${emp.RUT_COMPLETO_TRABAJADOR})`}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            {/* Renderizado de la Modal */}
            <RiskDetailModal modalContent={modalContent} onClose={handleCloseModal} />
        </div>
    );
};

export default AttendanceAnalysisView;
