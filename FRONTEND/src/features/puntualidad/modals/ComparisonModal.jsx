import React, { useState } from 'react';
import { FiX, FiTrendingUp, FiTrendingDown, FiMinusCircle, FiCalendar, FiChevronDown, FiBarChart2 } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

const WorkerInfoDetail = ({ label, value }) => (
  <div className="flex items-center">
    <span className="font-semibold text-rosen-gray-300 mr-2">{label}:</span>
    <span className="text-white">{value}</span>
  </div>
);

const StatCard = ({ title, stats, monthName, cardClasses }) => (
  <div className={`card-rosen p-6 ${cardClasses}`}>
    <h3 className="text-xl font-bold mb-4">{monthName} ({title})</h3>
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-gray-700 font-medium">Total Días Laborales:</span>
        <span className="font-semibold">{stats.totalDias}</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-gray-700 font-medium">Días Temprano:</span>
        <span className="text-green-700 font-semibold">{stats.diasTemprano} ({stats.tempranoPercent}%)</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-gray-700 font-medium">Días Puntuales:</span>
        <span className="text-blue-700 font-semibold">{stats.diasPuntuales} ({stats.puntualPercent}%)</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-gray-700 font-medium">Días Tarde:</span>
        <span className="text-red-700 font-semibold">{stats.diasTarde} ({stats.tardePercent}%)</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-gray-700 font-medium">Días Ausentes:</span>
        <span className="text-gray-700 font-semibold">{stats.diasAusentes} ({stats.ausentePercent}%)</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-gray-700 font-medium">Promedio Minutos Temprano:</span>
        <span className="text-green-700 font-semibold">{stats.promedioMinutosTemprano} min</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-gray-700 font-medium">Promedio Minutos Tarde:</span>
        <span className="text-red-700 font-semibold">{stats.promedioMinutosTarde} min</span>
      </div>
    </div>
  </div>
);

const TrendItem = ({ label, currentValue, previousValue, unit = '', isNegativeBetter = false, getTrendClass, getComparisonIcon, getTrendText, itemClasses }) => (
  <div className={`flex items-center justify-between p-3 rounded-lg ${itemClasses}`}>
    <span className="font-medium">{label}:</span>
    <div className="flex items-center gap-2">
      <span className={`font-semibold ${getTrendClass(currentValue, previousValue, isNegativeBetter)}`}>
        {currentValue} {unit} vs {previousValue} {unit}
      </span>
      {getComparisonIcon(
        isNegativeBetter ? previousValue : currentValue,
        isNegativeBetter ? currentValue : previousValue
      )}
      <span className={`text-sm ${getTrendClass(currentValue, previousValue, isNegativeBetter)}`}>
        {getTrendText(currentValue, previousValue, isNegativeBetter)}
      </span>
    </div>
  </div>
);


const ComparisonModal = ({
  isOpen,
  onClose,
  workerInfo = { nombre: 'N/A', centro: 'N/A', area: 'N/A', gerencia: 'N/A', jerarquia: 'N/A' },
  currentMonthData = [],
  previousMonthData = [],
  onDateChange
}) => {
  if (!isOpen) return null;

  const [compareYear, setCompareYear] = useState(new Date().getFullYear());
  const [compareMonth, setCompareMonth] = useState(new Date().getMonth() - 1); // Mes anterior por defecto

  const handleDateChange = (e) => {
    e.preventDefault();
    if (onDateChange) {
      onDateChange(compareYear, compareMonth + 1); // Se suma 1 al mes porque en JS es 0-11
    }
  };

  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear; i >= currentYear - 10; i--) {
      years.push(<option key={i} value={i}>{i}</option>);
    }
    return years;
  };

  const monthNames = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];
  const calculateStats = (data) => {
    if (!data || data.length === 0) {
      return {
        totalDias: 0,
        diasTemprano: 0,
        diasTarde: 0,
        diasPuntuales: 0,
        diasAusentes: 0,
        promedioMinutosTarde: 0,
        promedioMinutosTemprano: 0,
        tempranoPercent: 0,
        puntualPercent: 0,
        tardePercent: 0,
        ausentePercent: 0,
      };
    }

    const clasificarEstadoDia = (item) => {
      const esLibre = item.horario_progr_entrada === 'LIBRE' || item.horario_progr_entrada === 'FESTIVO';
      const esFinDeSemana = item.dia_semana === 'SABADO' || item.dia_semana === 'DOMINGO';
      const marcoEntrada = item.horario_real_entrada && item.horario_real_entrada !== '';
      const tieneHorarioProgramado = item.horario_progr_entrada && item.horario_progr_salida && item.horario_progr_entrada !== '' && item.horario_progr_salida !== '';

      if (esLibre || esFinDeSemana) {
        return marcoEntrada ? 'EXTRA' : 'LIBRE';
      }
      if (!tieneHorarioProgramado) {
        return 'SIN_DATOS';
      }
      if (tieneHorarioProgramado && !marcoEntrada) {
        return 'AUSENTE';
      }
      if (item.llego_temprano_entrada) {
        return 'TEMPRANO';
      } else if (item.minutos_tarde_entrada > 0) {
        return 'TARDE';
      } else {
        return 'PUNTUAL';
      }
    };

    const laborales = data.filter(item => !['LIBRE', 'SIN_DATOS'].includes(clasificarEstadoDia(item)));

    const diasTemprano = laborales.filter(item => clasificarEstadoDia(item) === 'TEMPRANO');
    const diasTarde = laborales.filter(item => clasificarEstadoDia(item) === 'TARDE');
    const diasPuntuales = laborales.filter(item => clasificarEstadoDia(item) === 'PUNTUAL');
    const diasAusentes = laborales.filter(item => clasificarEstadoDia(item) === 'AUSENTE');

    const totalDias = laborales.length;

    const promedioMinutosTemprano = diasTemprano.length > 0
      ? diasTemprano.reduce((sum, item) => sum + item.minutos_temprano_entrada, 0) / diasTemprano.length
      : 0;

    const promedioMinutosTarde = diasTarde.length > 0
      ? diasTarde.reduce((sum, item) => sum + item.minutos_tarde_entrada, 0) / diasTarde.length
      : 0;

    return {
      totalDias,
      diasTemprano: diasTemprano.length,
      diasTarde: diasTarde.length,
      diasPuntuales: diasPuntuales.length,
      diasAusentes: diasAusentes.length,
      promedioMinutosTemprano: parseFloat(promedioMinutosTemprano.toFixed(1)),
      promedioMinutosTarde: parseFloat(promedioMinutosTarde.toFixed(1)),
      tempranoPercent: totalDias > 0 ? Math.round(diasTemprano.length * 100 / totalDias) : 0,
      puntualPercent: totalDias > 0 ? Math.round(diasPuntuales.length * 100 / totalDias) : 0,
      tardePercent: totalDias > 0 ? Math.round(diasTarde.length * 100 / totalDias) : 0,
      ausentePercent: totalDias > 0 ? Math.round(diasAusentes.length * 100 / totalDias) : 0,
    };
  };

  const currentStats = calculateStats(currentMonthData);
  const previousStats = calculateStats(previousMonthData);

  const getComparisonIcon = (currentValue, previousValue) => {
    if (previousValue === 0 && currentValue === 0) return <FiMinusCircle className="text-gray-500" />;
    if (previousValue === 0) return <FiTrendingUp className="text-green-500" />; // Mejoría si antes era 0 y ahora > 0 (para positivos)
    if (currentValue === 0) return <FiTrendingDown className="text-red-500" />; // Empeoramiento si antes era > 0 y ahora 0 (para positivos)

    const diff = currentValue - previousValue;
    if (diff > 0) return <FiTrendingUp className="text-green-500" />;
    if (diff < 0) return <FiTrendingDown className="text-red-500" />;
    return <FiMinusCircle className="text-gray-500" />;
  };

  const getPercentageChange = (currentValue, previousValue) => {
    if (previousValue === 0) {
      return currentValue > 0 ? '∞%' : '0%'; // Infinito si antes era 0 y ahora no
    }
    const change = ((currentValue - previousValue) / previousValue) * 100;
    return `${change.toFixed(1)}%`;
  };

  const getTrendClass = (currentValue, previousValue, isNegativeBetter = false) => {
    if (previousValue === 0 && currentValue === 0) return 'text-gray-600';
    if (previousValue === 0) return isNegativeBetter ? 'text-red-600' : 'text-green-600'; // Si antes era 0 y ahora > 0
    if (currentValue === 0) return isNegativeBetter ? 'text-green-600' : 'text-red-600'; // Si antes era > 0 y ahora 0

    const diff = currentValue - previousValue;
    if (isNegativeBetter) { // Ej: minutos tarde, ausencias
      return diff < 0 ? 'text-green-600' : diff > 0 ? 'text-red-600' : 'text-gray-600';
    } else { // Ej: días temprano, puntuales
      return diff > 0 ? 'text-green-600' : diff < 0 ? 'text-red-600' : 'text-gray-600';
    }
  };

  const getTrendText = (currentValue, previousValue, isNegativeBetter = false) => {
    if (previousValue === 0 && currentValue === 0) return 'Sin cambios';
    if (previousValue === 0) return currentValue > 0 ? (isNegativeBetter ? 'Empeoró (antes 0)' : 'Mejoró (antes 0)') : 'Sin cambios';
    if (currentValue === 0) return previousValue > 0 ? (isNegativeBetter ? 'Mejoró (ahora 0)' : 'Empeoró (ahora 0)') : 'Sin cambios';

    const diff = currentValue - previousValue;
    if (diff === 0) return 'Sin cambios';
    const absDiff = Math.abs(diff);
    const percentChange = getPercentageChange(currentValue, previousValue);

    if (isNegativeBetter) {
      return diff < 0 ? `Mejoró en ${absDiff} (${percentChange})` : `Empeoró en ${absDiff} (${percentChange})`;
    } else {
      return diff > 0 ? `Mejoró en ${absDiff} (${percentChange})` : `Empeoró en ${absDiff} (${percentChange})`;
    }
  };

  const getMonthName = (data) => {
    if (!data || data.length === 0) return 'N/A';

    const dates = data.map(item => new Date(item.fecha));
    const minDate = new Date(Math.min.apply(null, dates));
    const maxDate = new Date(Math.max.apply(null, dates));

    const startMonth = minDate.toLocaleDateString('es-ES', { month: 'long' });
    const endMonth = maxDate.toLocaleDateString('es-ES', { month: 'long' });
    const year = maxDate.getFullYear();

    if (startMonth.toLowerCase() === endMonth.toLowerCase()) {
      return `${endMonth.charAt(0).toUpperCase() + endMonth.slice(1)} de ${year}`;
    } else {
      return `${endMonth.charAt(0).toUpperCase() + endMonth.slice(1)}-${startMonth.charAt(0).toUpperCase() + startMonth.slice(1)} de ${year}`;
    }
  };

  const currentMonthName = getMonthName(currentMonthData);
  const previousMonthName = getMonthName(previousMonthData);

  return (
    <div className="modal-rosen-overlay z-[120]">
      <div className="modal-rosen max-w-4xl">
        <div className="modal-rosen-header p-6 bg-rosen-navy">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="rosen-title-4 rosen-medium text-white font-inter mb-2">
                Comparación de Puntualidad - {workerInfo.nombre}
              </h2>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                <WorkerInfoDetail label="Centro" value={workerInfo.centro} />
                <WorkerInfoDetail label="Área" value={workerInfo.area} />
                <WorkerInfoDetail label="Gerencia" value={workerInfo.gerencia} />
                <WorkerInfoDetail label="Jerarquía" value={workerInfo.jerarquia} />
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-rosen-gray-200 transition-colors self-start"
            >
              <FiX className="text-2xl" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <p className="text-rosen-gray-600">
              Comparación entre {currentMonthName} (Actual) y {previousMonthName} (Anterior).
            </p>
            
            <form onSubmit={handleDateChange} className="flex items-center gap-2 bg-gray-100 p-2 rounded-lg">
              <FiCalendar className="text-gray-500" />
              <div className="relative">
                <select
                  value={compareMonth}
                  onChange={(e) => setCompareMonth(parseInt(e.target.value))}
                  className="input-rosen-sm pr-8"
                >
                  {monthNames.map((month, index) => (
                    <option key={index} value={index}>{month}</option>
                  ))}
                </select>
                <FiChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
              <div className="relative">
                <select
                  value={compareYear}
                  onChange={(e) => setCompareYear(parseInt(e.target.value))}
                  className="input-rosen-sm pr-8"
                >
                  {generateYearOptions()}
                </select>
                <FiChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
              <button type="submit" className="btn-rosen-primary btn-rosen-sm">
                Comparar
              </button>
            </form>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <StatCard
              title="Actual"
              stats={currentStats}
              monthName={currentMonthName}
              cardClasses="bg-blue-50 border border-blue-200 text-blue-800"
            />
            <StatCard
              title="Anterior"
              stats={previousStats}
              monthName={previousMonthName}
              cardClasses="bg-gray-50 border border-gray-200 text-gray-800"
            />
          </div>

          {/* Sección de Comparación Detallada */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
            <div className="card-rosen p-6 bg-white border border-gray-200">
              <h3 className="text-xl font-bold text-rosen-black mb-4">
                Análisis de Tendencia
              </h3>
              <div className="space-y-3">
                <TrendItem
                  label="Días Temprano"
                  currentValue={currentStats.diasTemprano}
                  previousValue={previousStats.diasTemprano}
                  unit="días"
                  getTrendClass={getTrendClass} getComparisonIcon={getComparisonIcon} getTrendText={getTrendText}
                  itemClasses="bg-green-50 text-green-800"
                />
                <TrendItem
                  label="Días Puntuales"
                  currentValue={currentStats.diasPuntuales}
                  previousValue={previousStats.diasPuntuales}
                  unit="días"
                  getTrendClass={getTrendClass} getComparisonIcon={getComparisonIcon} getTrendText={getTrendText}
                  itemClasses="bg-blue-50 text-blue-800"
                />
                <TrendItem
                  label="Días Tarde"
                  currentValue={currentStats.diasTarde}
                  previousValue={previousStats.diasTarde}
                  unit="días"
                  isNegativeBetter={true}
                  getTrendClass={getTrendClass} getComparisonIcon={getComparisonIcon} getTrendText={getTrendText}
                  itemClasses="bg-red-50 text-red-800"
                />
                <TrendItem
                  label="Días Ausentes"
                  currentValue={currentStats.diasAusentes}
                  previousValue={previousStats.diasAusentes}
                  unit="días"
                  isNegativeBetter={true}
                  getTrendClass={getTrendClass} getComparisonIcon={getComparisonIcon} getTrendText={getTrendText}
                  itemClasses="bg-gray-100 text-gray-800"
                />
              </div>
            </div>
            <div className="card-rosen p-6 bg-white border border-gray-200">
              <h3 className="text-xl font-bold text-rosen-black mb-4 flex items-center gap-2">
                <FiBarChart2 /> Gráfico Comparativo
              </h3>
              <div style={{ height: '250px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      { name: 'Temprano', [currentMonthName]: currentStats.diasTemprano, [previousMonthName]: previousStats.diasTemprano },
                      { name: 'Puntual', [currentMonthName]: currentStats.diasPuntuales, [previousMonthName]: previousStats.diasPuntuales },
                      { name: 'Tarde', [currentMonthName]: currentStats.diasTarde, [previousMonthName]: previousStats.diasTarde },
                      { name: 'Ausente', [currentMonthName]: currentStats.diasAusentes, [previousMonthName]: previousStats.diasAusentes },
                    ]}
                    margin={{ top: 5, right: 20, left: -10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey={currentMonthName} fill="#3b82f6" />
                    <Bar dataKey={previousMonthName} fill="#9ca3af" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComparisonModal;