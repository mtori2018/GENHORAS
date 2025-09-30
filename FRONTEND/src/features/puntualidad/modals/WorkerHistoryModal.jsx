import { useState, useEffect } from 'react';
import { FiX, FiClock, FiCalendar, FiUser, FiBarChart2, FiChevronLeft, FiChevronRight, FiEye, FiTrendingUp, FiTrendingDown } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend, ReferenceLine, Brush } from 'recharts';
import DetallesDiasTardeModal from './DetallesDiasTardeModal';
import ComparisonModal from './ComparisonModal'; // Importar el nuevo modal de comparación
//listo
const WorkerHistoryModal = ({ isOpen, onClose, workerData, workerName, filterType = 'temprano', appliedFilters = {}, showBackButton = false, onBackToList, dateFilters = {}, turnoFiltro = 'todos', historialDetalladoData = [] }) => {
  const [historyData, setHistoryData] = useState([]);
  const [currentMonthHistory, setCurrentMonthHistory] = useState([]); // Nuevo estado para el mes actual
  const [previousMonthHistory, setPreviousMonthHistory] = useState([]); // Nuevo estado para el mes anterior
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Estados para paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage] = useState(10);

  // Estados para modales adicionales
  const [showLateDetailsModal, setShowLateDetailsModal] = useState(false);
  const [showDayDetailModal, setShowDayDetailModal] = useState(false);
  const [selectedDayDetail, setSelectedDayDetail] = useState(null);
  const [showComparisonModal, setShowComparisonModal] = useState(false); // Nuevo estado para el modal de comparación

  // Estado para el filtro de turno interno del modal (inicializar con diurno por defecto)
  const [turnoModalFiltro, setTurnoModalFiltro] = useState(turnoFiltro !== 'todos' ? turnoFiltro : 'diurno');

  // Estado para el zoom del gráfico
  const [zoomDomain, setZoomDomain] = useState(null);

  // Cargar historial del trabajador cuando se abre el modal
  useEffect(() => {
    if (isOpen && workerName) {
      loadWorkerHistory();
    }
  }, [isOpen, workerName, dateFilters?.fechaInicio, dateFilters?.fechaFin]);

  const loadWorkerHistory = async (currentDateFilters = dateFilters) => {

    setIsLoading(true);
    setError(null);

    try {
      // Determinar el rango de fechas para el mes actual
      let currentMonthStartDate, currentMonthEndDate;

      // Helper para asegurar que la fecha se interprete en la zona horaria local
      const parseDateAsLocal = (dateString) => {
        const [year, month, day] = dateString.split('T').split('-').map(Number);
        return new Date(year, month - 1, day);
      };

      if (currentDateFilters.fechaInicio && currentDateFilters.fechaFin) {
        currentMonthStartDate = parseDateAsLocal(currentDateFilters.fechaInicio);
        currentMonthEndDate = parseDateAsLocal(currentDateFilters.fechaFin);
      } else {
        const today = new Date();
        currentMonthStartDate = new Date(today.getFullYear(), today.getMonth(), 1);
        currentMonthEndDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      }

      // Cálculo robusto para el mes anterior
      const previousMonthStartDate = new Date(currentMonthStartDate);
      previousMonthStartDate.setMonth(previousMonthStartDate.getMonth() - 1);

      const previousMonthEndDate = new Date(currentMonthStartDate);
      previousMonthEndDate.setDate(previousMonthEndDate.getDate() - 1);

      // Función auxiliar para obtener datos de la API
      const fetchData = async (startDate, endDate) => {
        const searchParams = {};
        if (workerData?.rut) {
          searchParams.rut = workerData.rut; // Añadir RUT a los parámetros de búsqueda
        }
        searchParams.nombre = workerName; // Siempre incluir el nombre

        const params = new URLSearchParams({
          fechaInicio: startDate.toISOString().split('T')[0],
          fechaFin: endDate.toISOString().split('T')[0],
          ...searchParams
        });

        const response = await fetch(`/api/analisis-puntualidad?${params}`);
        if (!response.ok) throw new Error('Error al cargar historial del trabajador');
        const data = await response.json();

        return (data.datos || [])
          .filter(item => {
            const itemRut = item.rut?.toLowerCase();
            const itemNombre = item.nombre?.toLowerCase();
            const workerRutLower = workerData?.rut?.toLowerCase();
            const workerNameLower = workerName?.toLowerCase();

            const rutMatch = workerRutLower ? itemRut === workerRutLower : true;
            const nameMatch = workerNameLower ? itemNombre === workerNameLower || itemNombre.includes(workerNameLower) : true;

            return rutMatch && nameMatch;
          })
          .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
          .map(item => ({
            ...item,
            fecha_formateada: new Date(item.fecha).toLocaleDateString('es-ES', {
              weekday: 'short',
              day: '2-digit',
              month: '2-digit'
            })
          }));
      };

      // Cargar datos para el mes actual
      const currentMonthData = await fetchData(currentMonthStartDate, currentMonthEndDate);
      setCurrentMonthHistory(currentMonthData);
      setHistoryData(currentMonthData); // Mantener historyData para la visualización principal

      // Cargar datos para el mes anterior
      const previousMonthData = await fetchData(previousMonthStartDate, previousMonthEndDate);
      setPreviousMonthHistory(previousMonthData);

    } catch (err) {
      console.error('❌ Error cargando historial del trabajador:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadComparisonData = async (year, month) => {
    setIsLoading(true);
    setError(null);
    try {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);

      const params = new URLSearchParams({
        fechaInicio: startDate.toISOString().split('T')[0],
        fechaFin: endDate.toISOString().split('T')[0],
        nombre: workerName
      });

      const response = await fetch(`/api/analisis-puntualidad?${params}`);
      if (!response.ok) throw new Error('Error al cargar datos de comparación');
      const data = await response.json();

      const comparisonData = (data.datos || [])
        .filter(item => {
          const itemRut = item.rut?.toLowerCase();
          const itemNombre = item.nombre?.toLowerCase();
          const workerRutLower = workerData?.rut?.toLowerCase();
          const workerNameLower = workerName?.toLowerCase();

          const rutMatch = workerRutLower ? itemRut === workerRutLower : true;
          const nameMatch = workerNameLower ? itemNombre === workerNameLower || itemNombre.includes(workerNameLower) : true;

          return rutMatch && nameMatch;
        })
        .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
      
      setPreviousMonthHistory(comparisonData);

    } catch (err) {
      console.error('❌ Error cargando datos de comparación:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };
  const detectarTipoTurno = (horario_progr_entrada) => {
    if (!horario_progr_entrada || horario_progr_entrada === 'LIBRE' || horario_progr_entrada === 'FESTIVO') {
      return null;
    }

    // Convertir horario a formato comparable
    const hora = horario_progr_entrada.replace(':', '');
    return hora < '1530' ? 'diurno' : 'vespertino';
  };

  // Función para convertir horario HH:MM a minutos desde medianoche
  const horarioAMinutos = (horario) => {
    if (!horario || horario === 'LIBRE' || horario === 'FESTIVO') return null;
    // Remove '@' if present before splitting and converting
    const cleanedHorario = horario.startsWith('@') ? horario.substring(1) : horario;
    const [horas, minutos] = cleanedHorario.split(':').map(Number);
    return horas * 60 + minutos;
  };

  // Función para convertir minutos a horario HH:MM
  const minutosAHorario = (minutos) => {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return `${horas.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  // Función para clasificar el estado de un día
  const clasificarEstadoDia = (item) => {
    // Verificar si es día libre
    const esLibre = item.horario_progr_entrada === 'LIBRE' ||
                   item.horario_progr_entrada === 'libre' ||
                   item.horario_progr_entrada === 'FESTIVO' ||
                   item.horario_progr_entrada === 'festivo' ||
                   (item.horario_progr_entrada && item.horario_progr_entrada.toLowerCase().includes('libre')) ||
                   (item.horario_progr_entrada && item.horario_progr_entrada.toLowerCase().includes('festivo'));

    // Verificar si es fin de semana
    const esFinDeSemana = item.dia_semana === 'SABADO' ||
                         item.dia_semana === 'DOMINGO' ||
                         item.dia_semana === 'Sábado' ||
                         item.dia_semana === 'Domingo';

    // MODIFICADO: Verificar si marcó al menos la entrada
    const marcoEntrada = item.horario_real_entrada && item.horario_real_entrada !== '';

    // Verificar si tiene horario programado
    const tieneHorarioProgramado = item.horario_progr_entrada &&
                                  item.horario_progr_salida &&
                                  item.horario_progr_entrada !== '' &&
                                  item.horario_progr_salida !== '';

    // Clasificación de estados
    if (esLibre || esFinDeSemana) {
      if (marcoEntrada) { // Si marcó entrada en día libre, es EXTRA
        return 'EXTRA';
      } else {
        return 'LIBRE'; // Día libre sin trabajo
      }
    }

    // Para días laborales
    if (!tieneHorarioProgramado) {
      return 'SIN_DATOS'; // Sin horarios programados
    }

    if (tieneHorarioProgramado && !marcoEntrada) {
      return 'AUSENTE'; // Tenía que trabajar pero no marcó ni la entrada
    }

    // Si marcó entrada en día laboral, analizar puntualidad
    if (item.llego_temprano_entrada) {
      return 'TEMPRANO';
    } else if (item.minutos_tarde_entrada > 0) {
      return 'TARDE';
    } else {
      return 'PUNTUAL';
    }
  };

  // Calcular estadísticas del trabajador con todos los estados
  const workerStats = {
    totalDias: historyData.filter(item => clasificarEstadoDia(item) !== 'LIBRE').length,
    diasTemprano: historyData.filter(item => clasificarEstadoDia(item) === 'TEMPRANO').length,
    diasTarde: historyData.filter(item => clasificarEstadoDia(item) === 'TARDE').length,
    diasPuntuales: historyData.filter(item => clasificarEstadoDia(item) === 'PUNTUAL').length,
    diasAusentes: historyData.filter(item => clasificarEstadoDia(item) === 'AUSENTE').length,
    diasExtras: historyData.filter(item => clasificarEstadoDia(item) === 'EXTRA').length,
    diasLibres: historyData.filter(item => clasificarEstadoDia(item) === 'LIBRE').length,
    diasSinDatos: historyData.filter(item => clasificarEstadoDia(item) === 'SIN_DATOS').length,
    promedioMinutosTemprano: 0,
    promedioMinutosTarde: 0
  };

  const diasTemprano = historyData.filter(item => item.llego_temprano_entrada);
  const diasTarde = historyData.filter(item => item.minutos_tarde_entrada > 0);

  if (diasTemprano.length > 0) {
    workerStats.promedioMinutosTemprano = 
      diasTemprano.reduce((sum, item) => sum + item.minutos_temprano_entrada, 0) / diasTemprano.length;
  }

  if (diasTarde.length > 0) {
    workerStats.promedioMinutosTarde = 
      diasTarde.reduce((sum, item) => sum + item.minutos_tarde_entrada, 0) / diasTarde.length;
  }

  // Preparar datos para gráfico de tendencia
  const trendData = historyData.map(item => ({
    fecha: item.fecha_formateada,
    minutos_temprano: item.llego_temprano_entrada ? item.minutos_temprano_entrada : 0,
    minutos_tarde: item.minutos_tarde_entrada || 0,
    diferencia: item.diferencia_entrada_minutos || 0
  }));

  // Calcular estadísticas con todos los estados
  const calculateStats = () => {
    const laborales = historyData.filter(item => !['LIBRE', 'SIN_DATOS'].includes(clasificarEstadoDia(item)));
      const modificados = historyData.filter(item => item.horario_real_entrada && item.horario_real_entrada.startsWith('@'));
    return {
      total: laborales.length,
      temprano: laborales.filter(item => clasificarEstadoDia(item) === 'TEMPRANO').length,
      puntual: laborales.filter(item => clasificarEstadoDia(item) === 'PUNTUAL').length,
      tarde: laborales.filter(item => clasificarEstadoDia(item) === 'TARDE').length,
      ausente: laborales.filter(item => clasificarEstadoDia(item) === 'AUSENTE').length,
      modificados: modificados.length,
      libre: historyData.filter(item => clasificarEstadoDia(item) === 'LIBRE').length,
      sinDatos: historyData.filter(item => clasificarEstadoDia(item) === 'SIN_DATOS').length,
      tempranoPercent: laborales.length > 0 ? Math.round(laborales.filter(item => clasificarEstadoDia(item) === 'TEMPRANO').length * 100 / laborales.length) : 0,
      puntualPercent: laborales.length > 0 ? Math.round(laborales.filter(item => clasificarEstadoDia(item) === 'PUNTUAL').length * 100 / laborales.length) : 0,
      tardePercent: laborales.length > 0 ? Math.round(laborales.filter(item => clasificarEstadoDia(item) === 'TARDE').length * 100 / laborales.length) : 0,
      ausentePercent: laborales.length > 0 ? Math.round(laborales.filter(item => clasificarEstadoDia(item) === 'AUSENTE').length * 100 / laborales.length) : 0,
      modificadosPercent: historyData.length > 0 ? Math.round(modificados.length * 100 / historyData.length) : 0,
      librePercent: historyData.length > 0 ? Math.round(historyData.filter(item => clasificarEstadoDia(item) === 'LIBRE').length * 100 / historyData.length) : 0,
      sinDatosPercent: historyData.length > 0 ? Math.round(historyData.filter(item => clasificarEstadoDia(item) === 'SIN_DATOS').length * 100 / historyData.length) : 0,
    };
  };

  // Obtener días tarde para el modal de detalles
  const getLateDetails = () => {
    return historyData.filter(item => item.minutos_tarde_entrada > 0);
  };

  // Función para preparar datos del modal de días tarde
  const prepareWorkerLateDetails = () => {
    const lateDetails = getLateDetails();
    return {
      nombre: workerName,
      rut: workerData?.rut || 'N/A',
      centro_costo: workerData?.centro_costo || 'N/A',
      diasTarde: lateDetails,
      totalDiasTarde: lateDetails.length,
      peorRetraso: lateDetails.length > 0 ? Math.max(...lateDetails.map(d => d.minutos_tarde_entrada)) : 0,
      totalMinutosTarde: lateDetails.reduce((sum, d) => sum + d.minutos_tarde_entrada, 0)
    };
  };

  // Paginación
  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = historyData.slice(indexOfFirstRecord, indexOfLastRecord);
  const totalPages = Math.ceil(historyData.length / recordsPerPage);

  // Obtener horarios reales del trabajador considerando el filtro de turno activo
  const obtenerHorariosReales = () => {

    // Usar siempre el filtro del modal (ya no hay opción 'todos')
    if (turnoModalFiltro === 'diurno') {
        return {
          entrada: '07:30',
          salida: '15:30',  // Hora real de salida diurno
          minimo: '06:30',  // 1 hora antes de la entrada
          maximo: '12:00',  // Límite fijo simple
          entradaMinutos: 450,  // 07:30 en minutos
          salidaMinutos: 930,   // 15:30 en minutos (hora real)
          minimoMinutos: 390,   // 06:30 en minutos
          maximoMinutos: 720,   // 12:00 en minutos
          tipoTurno: 'diurno'
        };
    } else if (turnoModalFiltro === 'nocturno') {
      return {
        entrada: '15:30',
        salida: '23:30',  // Hora real de salida vespertino
        minimo: '14:30',  // 1 hora antes de la entrada
        maximo: '20:00',  // Límite fijo simple
        entradaMinutos: 930,  // 15:30 en minutos
        salidaMinutos: 1410,  // 23:30 en minutos (hora real)
        minimoMinutos: 870,   // 14:30 en minutos
        maximoMinutos: 1200,  // 20:00 en minutos
        tipoTurno: 'vespertino'
      };
    }

    // Si no hay filtro específico o es 'todos', usar los datos reales del trabajador
    if (historyData.length === 0) {
      return {
        entrada: '07:30',
        salida: '15:30',
        minimo: '06:30',
        entradaMinutos: 450,
        salidaMinutos: 930,
        minimoMinutos: 390,
        tipoTurno: 'diurno'
      };
    }

    // Buscar el horario programado más común del trabajador
    const horariosEntrada = historyData
      .filter(item => item.horario_progr_entrada &&
                     item.horario_progr_entrada !== 'LIBRE' &&
                     item.horario_progr_entrada !== 'FESTIVO')
      .map(item => item.horario_progr_entrada);

    const horariosSalida = historyData
      .filter(item => item.horario_progr_salida &&
                     item.horario_progr_salida !== 'LIBRE' &&
                     item.horario_progr_salida !== 'FESTIVO')
      .map(item => item.horario_progr_salida);


    if (horariosEntrada.length === 0 || horariosSalida.length === 0) {
      return {
        entrada: '07:30',
        salida: '15:30',
        minimo: '06:30',
        entradaMinutos: 450,
        salidaMinutos: 930,
        minimoMinutos: 390,
        tipoTurno: 'diurno'
      };
    }

    // Obtener el horario más frecuente
    const horarioEntradaMasFrecuente = horariosEntrada
      .sort((a,b) => horariosEntrada.filter(v => v === a).length - horariosEntrada.filter(v => v === b).length)
      .pop();

    const horarioSalidaMasFrecuente = horariosSalida
      .sort((a,b) => horariosSalida.filter(v => v === a).length - horariosSalida.filter(v => v === b).length)
      .pop();

    const entradaMinutos = horarioAMinutos(horarioEntradaMasFrecuente);
    const salidaMinutos = horarioAMinutos(horarioSalidaMasFrecuente);
    const minimoMinutos = entradaMinutos - 60; // 1 hora antes
    const tipoTurno = detectarTipoTurno(horarioEntradaMasFrecuente);


    return {
      entrada: horarioEntradaMasFrecuente,
      salida: horarioSalidaMasFrecuente,
      minimo: minutosAHorario(minimoMinutos),
      entradaMinutos: entradaMinutos,
      salidaMinutos: salidaMinutos,
      minimoMinutos: minimoMinutos,
      tipoTurno: tipoTurno
    };
  };

  const rango = obtenerHorariosReales();
  const tipoTurno = rango.tipoTurno;




  // Preparar datos para el gráfico mostrando HORAS REALES y filtrando por turno
  const chartData = historyData
    .filter(item => {
      // 1. Filtrar solo días laborales
      const estado = clasificarEstadoDia(item);
      if (!['TEMPRANO', 'PUNTUAL', 'TARDE'].includes(estado)) {
        return false;
      }

      // 2. Filtrar por turno (siempre activo)
      const horarioEntrada = item.horario_progr_entrada;
      if (!horarioEntrada || horarioEntrada === 'LIBRE' || horarioEntrada === 'FESTIVO') {
        return false;
      }

      const tipoTurnoDia = detectarTipoTurno(horarioEntrada);
      const turnoEsperado = turnoModalFiltro === 'diurno' ? 'diurno' : 'vespertino';

      // Solo incluir días que coincidan con el turno filtrado
      if (tipoTurnoDia !== turnoEsperado) {
        return false;
      }

      return true;
    })
    .map(item => {
      // Convertir horario real de entrada a minutos
      const horarioRealMinutos = horarioAMinutos(item.horario_real_entrada);
      const horarioProgMinutos = horarioAMinutos(item.horario_progr_entrada);

      return {
        fecha: item.fecha.split('T')[0],
        fechaCompleta: item.fecha,
        horarioReal: horarioRealMinutos, // Hora real en minutos para el gráfico
        horarioRealTexto: item.horario_real_entrada, // Texto para mostrar
        horarioProg: horarioProgMinutos, // Hora programada en minutos
        horarioProgTexto: item.horario_progr_entrada, // Texto para mostrar
        diferencia: horarioRealMinutos - horarioProgMinutos, // Mantener para compatibilidad
        temprano: item.llego_temprano_entrada ? item.minutos_temprano_entrada : 0,
        tarde: item.minutos_tarde_entrada > 0 ? item.minutos_tarde_entrada : 0,
        tipoTurnoDia: detectarTipoTurno(item.horario_progr_entrada), // Para debugging
        ...item
      };
    })
    .filter(item => item.horarioReal !== null) // Filtrar items sin horario real válido
    .sort((a, b) => {
      // Ordenar por fecha de forma ascendente (más antigua a más reciente)
      const fechaA = new Date(a.fechaCompleta);
      const fechaB = new Date(b.fechaCompleta);
      return fechaA - fechaB;
    });

  // Configurar límites del gráfico con límites fijos simples
  const limitesGrafico = {
    min: rango.minimoMinutos,     // 1 hora antes de la entrada
    max: rango.maximoMinutos,     // Límite fijo simple (12:00 o 20:00)
    entrada: rango.entradaMinutos // Línea de referencia (hora de entrada programada)
  };


  const stats = calculateStats();

  // Estilos CSS personalizados para las filas de la tabla
  const getRowBackgroundClass = (estado, esLibre, esAusente, esExtra) => {
    if (esLibre) return 'bg-purple-50 hover:bg-purple-100'; // Cambiado a morado para días libres
    if (esAusente) return 'bg-red-50 hover:bg-red-100';
    if (esExtra) return 'bg-purple-50 hover:bg-purple-100';
    if (estado === 'TARDE') return 'bg-red-50 hover:bg-red-100';
    if (estado === 'TEMPRANO') return 'bg-green-50 hover:bg-green-100';
    if (estado === 'PUNTUAL') return 'bg-blue-50 hover:bg-blue-100';
    if (estado === 'SIN_DATOS') return 'bg-yellow-50 hover:bg-yellow-100';
    return 'hover:bg-gray-50';
  };

  if (!isOpen) return null;

  return (
    <>
    <div className="modal-rosen-overlay z-[110]">
      <div className="modal-rosen">
        {/* Header */}
        <div className="modal-rosen-header p-6 flex items-center justify-between">
          <div className="flex items-center gap-6 flex-1">
            <FiUser className="text-2xl" />
            <div className="flex items-center gap-8 flex-1">
              <div>
                <h2 className="rosen-title-4 rosen-medium text-white font-inter">Historial de Puntualidad</h2>
                <p className="text-white rosen-medium font-inter">{workerName}</p>
                {dateFilters.fechaInicio && dateFilters.fechaFin && (
                  <p className="text-gray-300 text-sm font-inter">
                    Período: {dateFilters.fechaInicio} al {dateFilters.fechaFin}
                  </p>
                )}
              </div>
              {/* Información del trabajador - a la derecha del nombre */}
              {historyData && historyData.length > 0 && (
                <div className="text-sm text-rosen-gray-60">
                  <p className="rosen-medium text-white mb-2 font-inter">Información del Trabajador:</p>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                    {historyData[0].centro_costo && (
                      <div className="flex items-center gap-1">
                        <span className="text-gray-300">• Centro:</span>
                        <span className="text-white font-medium">{historyData[0].centro_costo}</span>
                      </div>
                    )}
                    {historyData[0].area && historyData[0].area !== 'No especificado' && (
                      <div className="flex items-center gap-1">
                        <span className="text-gray-300">• Área:</span>
                        <span className="text-white font-medium">{historyData[0].area}</span>
                      </div>
                    )}
                    {historyData[0].gerencia && historyData[0].gerencia !== 'No especificado' && (
                      <div className="flex items-center gap-1">
                        <span className="text-gray-300">• Gerencia:</span>
                        <span className="text-white font-medium">{historyData[0].gerencia}</span>
                      </div>
                    )}
                    {historyData[0].jerarquia && historyData[0].jerarquia !== 'No especificado' && (
                      <div className="flex items-center gap-1">
                        <span className="text-gray-300">• Jerarquía:</span>
                        <span className="text-white font-medium">{historyData[0].jerarquia}</span>
                      </div>
                    )}
                    {historyData[0].negocio && historyData[0].negocio !== 'No especificado' && (
                      <div className="flex items-center gap-1">
                        <span className="text-gray-300">• Negocio:</span>
                        <span className="text-white font-medium">{historyData[0].negocio}</span>
                      </div>
                    )}
                    {historyData[0].unidad && historyData[0].unidad !== 'No especificado' && (
                      <div className="flex items-center gap-1">
                        <span className="text-gray-300">• Unidad:</span>
                        <span className="text-white font-medium">{historyData[0].unidad}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Botón de Comparación de Meses */}
            <button
              onClick={() => setShowComparisonModal(true)}
              className="flex items-center gap-2 px-3 py-2 bg-white bg-opacity-20 text-white rounded-lg hover:bg-opacity-30 transition-colors"
              title="Comparar con el mes anterior"
            >
              <FiBarChart2 className="text-lg" />
              <span className="text-sm font-medium">Comparar Meses</span>
            </button>

            {showBackButton && onBackToList && (
              <button
                onClick={onBackToList}
                className="flex items-center gap-2 px-3 py-2 bg-white bg-opacity-20 text-white rounded-lg hover:bg-opacity-30 transition-colors"
              >
                <FiChevronLeft className="text-lg" />
                <span className="text-sm font-medium">Volver a la lista</span>
              </button>
            )}
            {showBackButton && !onBackToList && (
              <button
                onClick={onClose}
                className="flex items-center gap-2 px-3 py-2 bg-white bg-opacity-20 text-white rounded-lg hover:bg-opacity-30 transition-colors"
              >
                <FiChevronLeft className="text-lg" />
                <span className="text-sm font-medium">Volver al Historial</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="text-white hover:text-rosen-gray-200 transition-colors"
            >
              <FiX className="text-2xl" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {isLoading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-rosen-navy mx-auto"></div>
              <p className="mt-4 text-rosen-gray-600">Cargando historial...</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-red-600">Error: {error}</p>
            </div>
          )}

          {!isLoading && !error && historyData.length > 0 && (
            <div className="space-y-6">
              {/* Estadísticas Resumen */}
              <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-8 gap-4">
                <div className="card-rosen p-4 text-center">
                  <div className="text-2xl rosen-medium text-rosen-black">{stats.total}</div>
                  <div className="text-sm text-rosen-gray">Total Días Laborales</div>
                </div>
                <div className="card-rosen success-rosen p-4 text-center">
                  <div className="text-2xl rosen-medium text-rosen-green">{stats.temprano}</div>
                  <div className="text-sm text-rosen-green">🟢 Temprano</div>
                  <div className="text-xs text-rosen-green">{stats.tempranoPercent}%</div>
                </div>
                <div className="card-rosen p-4 text-center">
                  <div className="text-2xl rosen-medium text-rosen-blue">{stats.puntual}</div>
                  <div className="text-sm text-rosen-blue">🔵 Puntual</div>
                  <div className="text-xs text-rosen-blue">{stats.puntualPercent}%</div>
                </div>
                <div
                  className="card-rosen error-rosen p-4 text-center cursor-pointer hover:bg-red-100 transition-colors"
                  onClick={() => setShowLateDetailsModal(true)}
                  title="Click para ver detalles de días tarde"
                >
                  <div className="text-2xl rosen-medium text-rosen-red">{stats.tarde}</div>
                  <div className="text-sm text-rosen-red">🔴 Tarde</div>
                  <div className="text-xs text-rosen-red flex items-center justify-center gap-1">
                    {stats.tardePercent}% <FiEye className="text-xs" />
                  </div>
                </div>
                <div className="card-rosen p-4 text-center bg-gray-50">
                  <div className="text-2xl rosen-medium text-gray-700">{stats.ausente}</div>
                  <div className="text-sm text-gray-700">⚫ Ausente</div>
                  <div className="text-xs text-gray-600">{stats.ausentePercent}%</div>
                </div>
                <div className="card-rosen p-4 text-center bg-yellow-100">
                  <div className="text-2xl rosen-medium text-yellow-700">{stats.modificados}</div>
                  <div className="text-sm text-yellow-700">🟡 Modificados</div>
                  <div className="text-xs text-yellow-600">{stats.modificadosPercent}%</div>
                </div>
                <div className="card-rosen p-4 text-center bg-purple-50">
                  <div className="text-2xl rosen-medium text-purple-700">{stats.libre}</div>
                  <div className="text-sm text-purple-700">🟣 Libre</div>
                  <div className="text-xs text-purple-600">{stats.librePercent}%</div>
                </div>
                <div className="card-rosen p-4 text-center bg-slate-50">
                  <div className="text-2xl rosen-medium text-slate-700">{stats.sinDatos}</div>
                  <div className="text-sm text-slate-700">⚪ Sin Datos</div>
                  <div className="text-xs text-slate-600">{stats.sinDatosPercent}%</div>
                </div>
              </div>

              {/* Gráfico de Tendencia */}
              <div className="card-rosen p-6">
                <h3 className="rosen-title-5 rosen-medium text-rosen-black mb-4 flex items-center gap-2 font-inter">
                  <FiBarChart2 /> Horarios Reales vs Programados - Turno {tipoTurno === 'diurno' ? 'Diurno' : 'Vespertino'}
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded ml-2">
                    {turnoModalFiltro === 'diurno' ? 'Turno Diurno' : 'Turno Vespertino'}
                  </span>
                  {dateFilters.fechaInicio && dateFilters.fechaFin ? (
                    <span className="text-sm font-normal text-rosen-gray font-inter">
                      ({dateFilters.fechaInicio} al {dateFilters.fechaFin})
                    </span>
                  ) : (
                    <span className="text-sm font-normal text-rosen-gray font-inter">(Período consultado)</span>
                  )}
                  <span className="text-sm font-normal text-rosen-gray font-inter">
                    - {chartData.length} días {turnoModalFiltro === 'diurno' ? 'diurnos' : 'vespertinos'}
                  </span>
                </h3>

                {/* Selector de turno y información del rango */}
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-sm">
                      <span className="font-medium text-blue-800">Horario del Trabajador:</span>
                      <span className="text-blue-700">{rango.entrada} - {rango.salida}</span>
                      <span className="text-blue-600">|</span>
                      <span className="font-medium text-blue-800">Escala del Gráfico:</span>
                      <span className="text-blue-700">{rango.minimo} → {rango.entrada} → {rango.maximo}</span>
                    </div>

                    {/* Controles de turno y zoom */}
                    <div className="flex items-center gap-4">
                      {/* Selector de turno */}
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-blue-800">Filtrar por turno:</span>
                        <select
                          value={turnoModalFiltro}
                          onChange={(e) => setTurnoModalFiltro(e.target.value)}
                          className="px-3 py-1 text-sm border border-blue-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="diurno">☀️ Turno Diurno</option>
                          <option value="nocturno">🌙 Turno Vespertino</option>
                        </select>
                      </div>

                      {/* Botones de zoom */}
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-blue-800">Zoom:</span>
                        <button
                          onClick={() => setZoomDomain([limitesGrafico.entrada - 30, limitesGrafico.entrada + 60])}
                          className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200 transition-colors"
                          title="Zoom a zona de puntualidad (±30 min)"
                        >
                          🔍 Puntualidad
                        </button>
                        <button
                          onClick={() => setZoomDomain(null)}
                          className="px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded hover:bg-gray-200 transition-colors"
                          title="Ver todo el rango"
                        >
                          🔍 Todo
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      onClick={(data) => {
                        if (data && data.activePayload && data.activePayload[0]) {
                          const dayData = data.activePayload[0].payload;
                          setSelectedDayDetail(dayData);
                          setShowDayDetailModal(true);
                        }
                      }}
                    >
                      {/* Gradientes para puntos modificados */}
                      <defs>
                        <linearGradient id="grad-amarillo-verde" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#FFD600" />
                          <stop offset="100%" stopColor="#009845" />
                        </linearGradient>
                        <linearGradient id="grad-amarillo-azul" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#FFD600" />
                          <stop offset="100%" stopColor="#3b82f6" />
                        </linearGradient>
                        <linearGradient id="grad-amarillo-rojo" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#FFD600" />
                          <stop offset="100%" stopColor="#ef4444" />
                        </linearGradient>
                        <linearGradient id="grad-amarillo-amarillo" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#FFD600" />
                          <stop offset="100%" stopColor="#FFD600" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="fecha"
                        fontSize={11}
                        stroke="#64748b"
                        tickFormatter={(tick) => {
                          if (!tick || typeof tick !== 'string') return '';
                          const parts = tick.split('-');
                          if (parts.length !== 3) return tick;
                          const [year, month, day] = parts;
                          return `${day}-${month}-${year.slice(-2)}`;
                        }}
                      />
                      <YAxis
                        stroke="#64748b"
                        label={{ value: 'Hora', angle: -90, position: 'insideLeft' }}
                        domain={zoomDomain || [limitesGrafico.min, limitesGrafico.max]}
                        ticks={zoomDomain ? undefined : [limitesGrafico.min, limitesGrafico.entrada, limitesGrafico.max]}
                        tickFormatter={(value) => minutosAHorario(value)}
                        type="number"
                      />
                      {/* Línea de referencia en la hora de entrada programada */}
                      <ReferenceLine
                        y={limitesGrafico.entrada}
                        stroke="#3b82f6"
                        strokeDasharray="3 3"
                        strokeWidth={2}
                        label={{ value: `Entrada: ${rango.entrada}`, position: 'topRight' }}
                      />
                      {/* Línea de tolerancia amarilla (+10 minutos) */}
                      <ReferenceLine
                        y={limitesGrafico.entrada + 10}
                        stroke="#F39C12"
                        strokeDasharray="2 2"
                        strokeWidth={1}
                        label={{ value: `+10 min: ${minutosAHorario(limitesGrafico.entrada + 10)}`, position: 'topLeft' }}
                      />
                      {/* Línea de referencia en el límite superior */}
                      <ReferenceLine
                        y={limitesGrafico.max}
                        stroke="#ef4444"
                        strokeDasharray="3 3"
                        strokeWidth={1}
                        label={{ value: `Límite: ${rango.maximo}`, position: 'topRight' }}
                      />
                      <Tooltip
                        formatter={(value, name) => [
                          minutosAHorario(value),
                          'Hora Real de Llegada'
                        ]}
                        labelFormatter={(label) => {
                          // Encuentra la fecha completa para mostrar en el tooltip
                          const dataPoint = chartData.find(d => d.fecha === label);
                          if (dataPoint) {
                            const isModified = dataPoint.horarioRealTexto?.includes('@');
                            const diferencia = dataPoint.diferencia;

                            const estado = diferencia > 0 ? 'TARDE' : diferencia < 0 ? 'TEMPRANO' : 'PUNTUAL';

                            let estadoTexto = diferencia > 0 ? `${diferencia} min tarde` :
                                              diferencia < 0 ? `${Math.abs(diferencia)} min temprano` : 'Puntual';

                            if (isModified) {
                              estadoTexto = `${estadoTexto} (Modificado)`;
                            }

                            const [year, month, day] = dataPoint.fechaCompleta.split('T')[0].split('-');
                            const formattedDate = `${day}-${month}-${year}`;
                            return `${formattedDate} - ${estado} (${estadoTexto})`;
                          }
                          return `Fecha: ${label}`;
                        }}
                        contentStyle={{
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          cursor: 'pointer'
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="horarioReal"
                        stroke="#64748b"
                        strokeWidth={2}
                        name="Hora Real de Llegada"
                        connectNulls={false}
                        dot={(props) => {
                          const { cx, cy, payload } = props;
                          const diferencia = payload?.diferencia || 0;
                          const isModified = payload?.horarioRealTexto?.includes('@');
                          let color = '#3b82f6';
                          if (!isModified) {
                            color = diferencia > 10 ? '#ef4444' : (diferencia > 0 && diferencia <= 10) ? '#F39C12' : diferencia < 0 ? '#009845' : '#3b82f6';
                            return (
                              <circle
                                key={`dot-${payload.fechaCompleta}`}
                                cx={cx}
                                cy={cy}
                                r={6}
                                fill={color}
                                stroke={color}
                                strokeWidth={2}
                                style={{ cursor: 'pointer' }}
                              />
                            );
                          } else {
                            // Círculo amarillo puro con contorno negro, sin signo de exclamación
                            return (
                              <circle
                                key={`dot-modified-${payload.fechaCompleta}`}
                                cx={cx}
                                cy={cy}
                                r={6}
                                fill="#FFD600"
                                stroke="#222"
                                strokeWidth={3}
                                style={{ cursor: 'pointer' }}
                              />
                            );
                          }
                        }}
                        activeDot={(props) => {
                          const { cx, cy, payload } = props;
                          const diferencia = payload?.diferencia || 0;
                          const isModified = payload?.horarioRealTexto?.includes('@');
                          let color = '#3b82f6';
                          if (!isModified) {
                            color = diferencia > 10 ? '#ef4444' : (diferencia > 0 && diferencia <= 10) ? '#F39C12' : diferencia < 0 ? '#009845' : '#3b82f6';
                            return (
                              <circle
                                key={`active-dot-${payload.fechaCompleta}`}
                                cx={cx}
                                cy={cy}
                                r={6}
                                fill={color}
                                stroke={color}
                                strokeWidth={2}
                                style={{ cursor: 'pointer' }}
                              />
                            );
                          } else {
                            // Círculo amarillo puro con contorno negro, sin signo de exclamación también en hover
                            return (
                              <circle
                                key={`active-dot-modified-${payload.fechaCompleta}`}
                                cx={cx}
                                cy={cy}
                                r={6}
                                fill="#FFD600"
                                stroke="#222"
                                strokeWidth={3}
                                style={{ cursor: 'pointer' }}
                              />
                            );
                          }
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Nota informativa sobre el filtrado y gráfico */}
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-start gap-2">
                    <span className="text-yellow-600 text-lg">🕐</span>
                    <div>
                      <div className="text-sm font-medium text-yellow-800 mb-1">
                        Gráfico de Horarios Reales con Filtro Dinámico
                        <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          Mostrando: {turnoModalFiltro === 'diurno' ? 'Turno Diurno' : 'Turno Vespertino'}
                        </span>
                      </div>
                      <div className="text-xs text-yellow-700">
                        <strong>Horario completo:</strong> {rango.entrada} - {rango.salida} |
                        <strong>Escala del gráfico:</strong> {rango.minimo} → {rango.entrada} → {rango.maximo}.
                        <strong>Línea azul:</strong> Hora de entrada programada ({rango.entrada}).
                        <strong>Línea amarilla:</strong> Tolerancia +10 min ({minutosAHorario(limitesGrafico.entrada + 10)}).
                        <strong>Línea roja:</strong> Límite superior del gráfico ({rango.maximo}).
                        <strong>Puntos verdes:</strong> Llegadas tempranas. <strong>Puntos azules:</strong> Puntuales. <strong>Puntos rojos:</strong> Tardías.
                        <div className="mt-1 text-blue-700">
                          <strong>💡 Tips:</strong> Usa el selector de turno para cambiar entre diurno y vespertino.
                          <strong>🔍 Zoom:</strong> Usa "Puntualidad" para ver detalles cerca de la hora de entrada, o "Todo" para ver el rango completo.
                          <span className="ml-1">La línea amarilla marca 10 minutos después de la hora de entrada.</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabla de Historial Detallado */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    📋 Historial Completo del Período - Todos los Días
                  </h4>
                  <div className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                    {historyData.length} registros totales
                  </div>
                </div>

                {/* Resumen de tipos de días */}
                <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start gap-2">
                    <span className="text-green-600 text-lg">✅</span>
                    <div>
                      <div className="text-sm font-medium text-green-800 mb-1">Datos Completos Disponibles</div>
                      <div className="text-xs text-green-700 flex flex-wrap gap-4">
                        <span>📅 {historyData.filter(d => ['TEMPRANO', 'PUNTUAL', 'TARDE'].includes(clasificarEstadoDia(d))).length} días laborales</span>
                        <span>🟣 {historyData.filter(d => clasificarEstadoDia(d) === 'EXTRA').length} días extras</span>
                        <span>⚪ {historyData.filter(d => clasificarEstadoDia(d) === 'LIBRE').length} días libres</span>
                        <span>❌ {historyData.filter(d => clasificarEstadoDia(d) === 'AUSENTE').length} ausencias</span>
                        {historyData.filter(d => clasificarEstadoDia(d) === 'SIN_DATOS').length > 0 && (
                          <span>❓ {historyData.filter(d => clasificarEstadoDia(d) === 'SIN_DATOS').length} sin datos</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Leyenda expandida */}
                <div className="mb-4 p-4 bg-gray-50 rounded-lg border">
                  <div className="text-sm font-medium text-gray-700 mb-2">Leyenda de Estados:</div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">🟢 Temprano</span>
                      <span className="text-gray-600">Llegó antes</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">🔵 Puntual</span>
                      <span className="text-gray-600">A tiempo exacto</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">🔴 Tarde</span>
                      <span className="text-gray-600">Llegó tarde</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">🟣 Libre</span>
                      <span className="text-gray-600">Día libre trabajado</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">🏛️ Feriado</span>
                      <span className="text-gray-600">Día festivo</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">❌ Ausente</span>
                      <span className="text-gray-600">No trabajó</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700 border border-yellow-300">🟡 Modificado</span>
                      <span className="text-gray-600">Horario real modificado (@)</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <div className="max-h-96 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-4 py-3 text-left font-medium text-gray-700 border-b">Fecha</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700 border-b">Día</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700 border-b">Horario Programado</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700 border-b">Horario Real</th>
                          <th className="px-4 py-3 text-center font-medium text-gray-700 border-b">Estado</th>
                          <th className="px-4 py-3 text-center font-medium text-gray-700 border-b">Dif. Entrada</th>
                          <th className="px-4 py-3 text-center font-medium text-gray-700 border-b">Dif. Salida</th>
                          <th className="px-4 py-3 text-center font-medium text-gray-700 border-b">Observaciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historyData.map((day, index) => {
                          const estado = clasificarEstadoDia(day);
                          const esLibre = estado === 'LIBRE';
                          const esAusente = estado === 'AUSENTE';
                          const esExtra = estado === 'EXTRA';
                          const esSinDatos = estado === 'SIN_DATOS';

                          // Calcular diferencia salida (en minutos)
                          let minutosSalida = 0;
                          if (
                            day.horario_progr_salida &&
                            day.horario_real_salida &&
                            day.horario_progr_salida !== 'N/A' &&
                            day.horario_real_salida !== 'N/A'
                          ) {
                            // Parsear horas a minutos
                            const [hps, mps] = day.horario_progr_salida.split(':').map(Number);
                            const [hrs, mrs] = day.horario_real_salida.split(':').map(Number);
                            if (!isNaN(hps) && !isNaN(mps) && !isNaN(hrs) && !isNaN(mrs)) {
                              minutosSalida = (hrs * 60 + mrs) - (hps * 60 + mps);
                            }
                          }

                          return (
                            <tr key={index} className={`border-b transition-colors ${
                              getRowBackgroundClass(estado, esLibre, esAusente, esExtra)
                            }`}>
                              <td className="px-4 py-3">
                                <div className="font-medium">
                                  {new Date(day.fecha).toLocaleDateString('es-ES', {
                                    weekday: 'short',
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: '2-digit'
                                  })}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className="font-medium">{day.dia_semana}</span>
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-xs">
                                  <div className="font-medium">E: {day.horario_progr_entrada || 'N/A'}</div>
                                  <div className="text-gray-500">S: {day.horario_progr_salida || 'N/A'}</div>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-xs">
                                  <div className="font-medium">E: {day.horario_real_entrada || 'N/A'}</div>
                                  <div className="text-gray-500">S: {day.horario_real_salida || 'N/A'}</div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-center">
                                {(() => {
                                  // Si es PUNTUAL y tiene arroba en el horario real, mostrar círculo amarillo
                                  if (estado === 'PUNTUAL' && day.horario_real_entrada && day.horario_real_entrada.includes('@')) {
                                    return (
                                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium" style={{background: '#FFD600', color: '#222', border: '2px solid #222'}}>
                                        ● Puntual
                                      </span>
                                    );
                                  }
                                  // ...estados normales...
                                  if (estado === 'TEMPRANO') {
                                    return (
                                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                        <span className="inline-block w-4 h-4 rounded-full mr-1" style={{ background: '#22c55e', border: '2px solid #16a34a' }}></span>
                                        Temprano
                                      </span>
                                    );
                                  }
                                  if (estado === 'TARDE') {
                                    return (
                                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">🔴 Tarde</span>
                                    );
                                  }
                                  if (estado === 'EXTRA') {
                                    return (
                                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-200 text-purple-900 border border-purple-300">🟣 Extra</span>
                                    );
                                  }
                                  if (estado === 'PUNTUAL') {
                                    return (
                                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">🔵 Puntual</span>
                                    );
                                  }
                                  if (estado === 'LIBRE') {
                                    return (
                                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
                                        <span className="inline-block w-4 h-4 rounded-full mr-1" style={{ background: '#a78bfa', border: '2px solid #7c3aed' }}></span>
                                        Libre
                                      </span>
                                    );
                                  }
                                  if (estado === 'AUSENTE') {
                                    return (
                                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                                        ❌ Ausente
                                      </span>
                                    );
                                  }
                                  if (estado === 'SIN_DATOS') {
                                    return (
                                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
                                        ❓ Sin Datos
                                      </span>
                                    );
                                  }
                                  return null;
                                })()}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className={`font-medium ${
                                  estado === 'TARDE' ? 'text-red-600' :
                                  estado === 'TEMPRANO' ? 'text-green-600' :
                                  estado === 'AUSENTE' ? 'text-red-600' :
                                  estado === 'LIBRE' ? 'text-purple-600' :
                                  estado === 'SIN_DATOS' ? 'text-yellow-600' :
                                  'text-gray-600'
                                }`}>
                                  {estado === 'TARDE' ? `+${day.minutos_tarde_entrada || 0} min` :
                                   estado === 'TEMPRANO' ? `-${day.minutos_temprano_entrada || 0} min` :
                                   estado === 'EXTRA' ? 'Día Extra' :
                                   estado === 'LIBRE' ? 'Día Libre' :
                                   estado === 'AUSENTE' ? 'Ausente' :
                                   estado === 'SIN_DATOS' ? 'Sin Datos' : '0 min'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className={`font-medium ${
                                  minutosSalida > 5 ? 'text-green-600' :
                                  minutosSalida < -5 ? 'text-red-600' :
                                  'text-gray-600'
                                }`}>
                                  {minutosSalida > 0 ? `+${minutosSalida}` : minutosSalida} min
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <div className="text-xs text-gray-500">
                                  {estado === 'LIBRE' ? 'Excluido del análisis' :
                                   estado === 'AUSENTE' ? 'No incluido en puntualidad' :
                                   estado === 'EXTRA' ? 'Trabajo voluntario' :
                                   estado === 'TARDE' ? 'Afecta puntualidad negativamente' :
                                   estado === 'TEMPRANO' || estado === 'PUNTUAL' ? 'Suma a puntualidad' :
                                   estado === 'SIN_DATOS' ? 'Información incompleta' :
                                   'Normal'}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Resumen del historial */}
                  <div className="bg-gray-50 px-4 py-3 border-t">
                    <div className="text-xs text-gray-600 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                      <span>
                        📊 Mostrando {historyData.length} registros completos:
                        {historyData.filter(d => ['TEMPRANO', 'PUNTUAL', 'TARDE'].includes(clasificarEstadoDia(d))).length} laborales,
                        {historyData.filter(d => clasificarEstadoDia(d) === 'EXTRA').length} extras,
                        {historyData.filter(d => clasificarEstadoDia(d) === 'LIBRE').length} libres,
                        {historyData.filter(d => clasificarEstadoDia(d) === 'AUSENTE').length} ausencias
                      </span>
                      <span>
                        ✅ Datos completos disponibles - Sin limitaciones
                      </span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {!isLoading && !error && historyData.length === 0 && (
            <div className="text-center py-8">
              <FiClock className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No hay datos</h3>
              <p className="mt-1 text-sm text-gray-500">
                No se encontró historial para este trabajador.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Detalles de Días Tarde - Usando el componente unificado */}
      <DetallesDiasTardeModal
        isOpen={showLateDetailsModal}
        onClose={() => setShowLateDetailsModal(false)}
        workerLateDetails={showLateDetailsModal ? prepareWorkerLateDetails() : null}
        filters={{
          ...appliedFilters,
          fechaInicio: dateFilters.fechaInicio,
          fechaFin: dateFilters.fechaFin
        }}
      />

      {/* Modal de Comparación de Meses */}
      <ComparisonModal
        isOpen={showComparisonModal}
        onClose={() => setShowComparisonModal(false)}
        workerInfo={{
          nombre: workerName,
          centro: appliedFilters.centroCosto || 'N/A',
          area: appliedFilters.area || 'N/A',
          gerencia: appliedFilters.gerencia || 'N/A',
          jerarquia: appliedFilters.jerarquia || 'N/A',
        }}
        currentMonthData={currentMonthHistory}
        previousMonthData={previousMonthHistory}
        onDateChange={loadComparisonData}
      />

      {/* Modal de Detalle de Día Específico */}
      {showDayDetailModal && selectedDayDetail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden">
            <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold">
                Detalle del {selectedDayDetail.fecha} - {selectedDayDetail.dia_semana}
              </h2>
              <button
                onClick={() => setShowDayDetailModal(false)}
                className="text-white hover:text-gray-200"
              >
                <FiX className="text-2xl" />
              </button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Información de Entrada</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Horario Programado:</span>
                      <span className="font-medium">{selectedDayDetail.horario_progr_entrada || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Horario Real:</span>
                      <span className="font-medium">{selectedDayDetail.horario_real_entrada || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Estado:</span>
                      <span className={(() => {
                        const estado = clasificarEstadoDia(selectedDayDetail);
                        switch (estado) {
                          case 'TEMPRANO':
                            return 'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-600 text-white';
                          case 'TARDE':
                            return 'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-600 text-white';
                          case 'PUNTUAL':
                            return 'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-600 text-white';
                          case 'AUSENTE':
                            return 'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-600 text-white';
                          case 'EXTRA':
                            return 'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-600 text-white';
                          case 'LIBRE':
                            return 'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-600 text-white';
                          case 'SIN_DATOS':
                          default:
                            return 'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-slate-400 text-white';
                        }
                      })()}>
                        {(() => {
                          const estado = clasificarEstadoDia(selectedDayDetail);
                          switch (estado) {
                            case 'TEMPRANO':
                              return '🟢 Temprano';
                            case 'TARDE':
                              return '🔴 Tarde';
                            case 'PUNTUAL':
                              return '🔵 Puntual';
                            case 'AUSENTE':
                              return '⚫ Ausente';
                            case 'EXTRA':
                              return '🟣 Extra';
                            case 'LIBRE':
                              return '🟡 Libre';
                            case 'SIN_DATOS':
                            default:
                              return '⚪ Sin Datos';
                          }
                        })()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Diferencia:</span>
                      <span className={(() => {
                        const estado = clasificarEstadoDia(selectedDayDetail);
                        switch (estado) {
                          case 'TEMPRANO':
                            return 'font-medium text-green-600';
                          case 'TARDE':
                            return 'font-medium text-red-600';
                          case 'PUNTUAL':
                            return 'font-medium text-blue-600';
                          case 'AUSENTE':
                            return 'font-medium text-gray-600';
                          case 'EXTRA':
                            return 'font-medium text-purple-600';
                          case 'LIBRE':
                            return 'font-medium text-yellow-600';
                          case 'SIN_DATOS':
                          default:
                            return 'font-medium text-slate-600';
                        }
                      })()}>
                        {(() => {
                          const estado = clasificarEstadoDia(selectedDayDetail);
                          switch (estado) {
                            case 'TEMPRANO':
                              return `-${selectedDayDetail.minutos_temprano_entrada} min`;
                            case 'TARDE':
                              return `+${selectedDayDetail.minutos_tarde_entrada} min`;
                            case 'PUNTUAL':
                              return '0 min';
                            case 'AUSENTE':
                              return 'Ausente';
                            case 'EXTRA':
                              return 'Día Extra';
                            case 'LIBRE':
                              return 'Día Libre';
                            case 'SIN_DATOS':
                            default:
                              return 'Sin Datos';
                          }
                        })()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Información Adicional</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Centro de Costo:</span>
                      <span className="font-medium">{selectedDayDetail.centro_costo || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Trabajador:</span>
                      <span className="font-medium">{selectedDayDetail.nombre || workerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">RUT:</span>
                      <span className="font-medium">{selectedDayDetail.rut || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
};

export default WorkerHistoryModal;
