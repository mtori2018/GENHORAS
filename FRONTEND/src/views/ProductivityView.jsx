import React from 'react';
// Importamos iconos y gráficos
import { FiTrendingUp, FiDollarSign, FiClock, FiBarChart2, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// --- Componente para un Tooltip Personalizado ---
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-3 bg-gray-800 text-white rounded-lg shadow-xl border border-gray-700">
        <p className="font-bold">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.fill }}>{`${p.name}: ${p.value} hrs`}</p>
        ))}
      </div>
    );
  }
  return null;
};

const ProductivityView = () => {
    // === DATOS DE EJEMPLO PARA ANÁLISIS DE PRODUCTIVIDAD ===

    // 1. KPIs principales
    const kpisProductividad = [
        { title: 'Eficiencia de Horas', value: '95%', description: 'Reales vs. Programadas', icon: <FiCheckCircle className="text-green-500" /> },
        { title: 'Costo Total Sobretiempo', value: '$8.6M', description: 'En el período seleccionado', icon: <FiDollarSign className="text-blue-500" /> },
        { title: 'HHEE No Autorizadas', value: '75 hrs', description: 'Potencial de ahorro', icon: <FiAlertCircle className="text-red-500" /> },
        { title: 'Área con más HHEE', value: 'PLANTA', description: '600 hrs en el período', icon: <FiTrendingUp className="text-orange-500" /> },
    ];

    // 2. Datos para el gráfico principal
    const productivityChartData = [
        { name: 'PLANTA', 'Horas Programadas': 4000, 'Horas Reales': 3900, 'Sobretiempo': 600 },
        { name: 'CD BNV', 'Horas Programadas': 3500, 'Horas Reales': 3500, 'Sobretiempo': 450 },
        { name: 'LOGÍSTICA', 'Horas Programadas': 2000, 'Horas Reales': 2100, 'Sobretiempo': 110 },
        { name: 'CONTACTO', 'Horas Programadas': 1500, 'Horas Reales': 1500, 'Sobretiempo': 80 },
        { name: 'ADMIN', 'Horas Programadas': 1800, 'Horas Reales': 1800, 'Sobretiempo': 30 },
    ];

    // 3. Tabla de desglose
    const productivityDetail = [
        { area: 'PLANTA', eficiencia: '97.5%', hhee_auth: 550, hhee_no_auth: 50, costo_hhee: '$4.5M' },
        { area: 'CD BUENAVENTURA', eficiencia: '100%', hhee_auth: 420, hhee_no_auth: 30, costo_hhee: '$3.0M' },
        { area: 'LOGÍSTICA', eficiencia: '95.2%', hhee_auth: 100, hhee_no_auth: 10, costo_hhee: '$0.8M' },
        { area: 'CONTACT CENTER', eficiencia: '100%', hhee_auth: 80, hhee_no_auth: 0, costo_hhee: '$0.2M' },
        { area: 'ADMINISTRACIÓN', eficiencia: '100%', hhee_auth: 25, hhee_no_auth: 5, costo_hhee: '$0.1M' },
    ];

    return (
        <main className="p-6 sm:p-8 bg-gray-100 min-h-screen font-sans">
            <header className="mb-8">
                <h1 className="text-3xl font-bold text-gray-800">Análisis de Productividad y Sobretiempo</h1>
                <p className="text-gray-500">Evaluación de la eficiencia horaria y costos asociados.</p>
            </header>

            {/* KPIs de Productividad */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {kpisProductividad.map(kpi => (
                    <div key={kpi.title} className="bg-white p-5 rounded-xl shadow-md">
                        <div className="flex items-center justify-between">
                            <h2 className="text-gray-500 font-medium">{kpi.title}</h2>
                            <span className="text-2xl">{kpi.icon}</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900 mt-2">{kpi.value}</p>
                        <p className="text-sm text-gray-400 mt-1">{kpi.description}</p>
                    </div>
                ))}
            </div>

            {/* Gráfico Principal */}
            <div className="bg-white p-6 rounded-xl shadow-md mb-8">
                <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                    <FiBarChart2 />
                    Comparativo de Horas por Área
                </h3>
                <div className="h-96 mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={productivityChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis label={{ value: 'Horas', angle: -90, position: 'insideLeft' }} />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend />
                            <Bar dataKey="Horas Programadas" fill="#a3a3a3" />
                            <Bar dataKey="Horas Reales" fill="#3b82f6" />
                            <Bar dataKey="Sobretiempo" fill="#f97316" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Tabla de Desglose Detallado */}
            <div className="bg-white p-6 rounded-xl shadow-md">
                <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2 mb-4">
                    <FiClock />
                    Desglose de Productividad por Área
                </h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                            <tr>
                                <th className="px-6 py-3">Área</th>
                                <th className="px-6 py-3 text-center">Eficiencia</th>
                                <th className="px-6 py-3 text-center">HHEE Autorizadas</th>
                                <th className="px-6 py-3 text-center">HHEE No Autorizadas</th>
                                <th className="px-6 py-3 text-right">Costo Sobretiempo (Est.)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {productivityDetail.map(item => (
                                <tr key={item.area} className="bg-white border-b hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium text-gray-900">{item.area}</td>
                                    <td className="px-6 py-4 text-center font-semibold text-green-600">{item.eficiencia}</td>
                                    <td className="px-6 py-4 text-center">{item.hhee_auth} hrs</td>
                                    <td className="px-6 py-4 text-center font-bold text-red-600">{item.hhee_no_auth} hrs</td>
                                    <td className="px-6 py-4 text-right font-semibold">{item.costo_hhee}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </main>
    );
};

export default ProductivityView;
