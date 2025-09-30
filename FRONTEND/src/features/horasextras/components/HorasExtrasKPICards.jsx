import React, { useState, useEffect } from "react";
import { FiClock, FiTrendingUp, FiBarChart2, FiChevronDown, FiTrendingDown, FiAward, FiArrowDown, FiPercent } from "react-icons/fi";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { AuthorizedExtraHoursModal } from "./AuthorizedExtraHoursModal";
import { fetchAuthorizedExtraHoursWorkers } from "@/api/horasExtrasWorkersApi";

// Componentes de UI básicos para simular Card de Figma
const Card = React.forwardRef(({ children, className, onClick, disablePadding = false }, ref) => (
  <div ref={ref} className={`${disablePadding ? '' : 'p-4'} rounded-lg shadow-md ${className}`} onClick={onClick}>
    {children}
  </div>
));

const CardHeader = ({ children, className }) => (
  <div className={`flex flex-col space-y-1.5 p-4 ${className}`}>
    {children}
  </div>
);

const CardTitle = ({ children, className }) => (
  <h4 className={`text-lg font-bold text-gray-800 ${className}`}>{children}</h4>
);

const CardContent = ({ children, className }) => (
  <div className={`p-4 pt-0 ${className}`}>
    {children}
  </div>
);

// Formateador seguro para números
const fmt = (v, opts={ minimumFractionDigits:1, maximumFractionDigits:1 }, showSign = false) => {
  const n = v === "" ? NaN : Number(v);
  if (!Number.isFinite(n)) return "0";

  const formatted = n.toLocaleString(undefined, opts);
  if (showSign && n > 0) {
    return `+${formatted}`;
  }
  return formatted;
};

export function HorasExtrasKPICards({ data, filters, dataNegocios = [] }) {
  // dataNegocios: mismo array que usa HorasExtrasPorNegocioBar [{ negocio, permanenciaAutorizadaHoras }, ...]
  const negociosValidos = Array.isArray(dataNegocios)
    ? dataNegocios.filter(n => (n?.permanenciaAutorizadaHoras || 0) > 0 && n?.negocio !== 'Desconocido')
    : [];
  const totalHrs = negociosValidos.reduce((acc, n) => acc + (Number(n.permanenciaAutorizadaHoras) || 0), 0);
  const ordenados = [...negociosValidos].sort((a,b)=> (b.permanenciaAutorizadaHoras||0)-(a.permanenciaAutorizadaHoras||0));
  const top = ordenados[0] || null;
  const bottom = ordenados[ordenados.length-1] || null;

  // Lógica para el Top 3 negocios
  const top3Negocios = ordenados.slice(0, 3);
  const totalHorasTop3 = top3Negocios.reduce((acc, n) => acc + (Number(n.permanenciaAutorizadaHoras) || 0), 0);
  const porcentajeTop3 = totalHrs > 0 ? (totalHorasTop3 * 100) / totalHrs : 0;
  const nombresTop3 = top3Negocios.map(n => n.negocio).join(', ');

  const totalHoras = data?.absolutos?.horasExtraAut;
  const deltaMesAnterior = data?.absolutos?.deltaMesAnterior;
  const deltaPorcentaje = data?.absolutos?.deltaPorcentaje;
  const deltaLabel = data?.absolutos?.deltaLabel ?? "vs Mes Anterior";

  const totalActual = data?.meses?.totalActual;
  const totalAnterior = data?.meses?.totalAnterior;
  const mesActualNombre = data?.meses?.mesActualNombre;
  const mesAnteriorNombre = data?.meses?.mesAnteriorNombre;

  const anioActual = new Date().getFullYear().toString(); // Obtener el año actual dinámicamente
  const rangoMeses = "Ene–" + (mesActualNombre ? mesActualNombre.substring(0, 3) : "Actual"); // Rango de meses dinámico

  // Datos para la mini-sparkline (simulados)
  const sparklineData = [
    { month: "Ene", value: 500 },
    { month: "Feb", value: 600 },
    { month: "Mar", value: 700 },
    { month: "Abr", value: 650 },
    { month: "May", value: 750 },
    { month: "Jun", value: 800 },
    { month: "Jul", value: 900 },
    { month: "Ago", value: totalHoras ?? 0 }, // Último mes
  ];

  // Sin fetch: la “Información Clave” se deriva del mismo dataset del gráfico.
   console.log('KPI Data - totalHoras:', totalHoras);
   console.log('KPI Data - deltaMesAnterior:', deltaMesAnterior);
   console.log('KPI Data - deltaPorcentaje:', deltaPorcentaje);
   // console.log('Key Info:', keyInfo); // Eliminado ya que keyInfo ya no existe

  const deltaColorClass = Number.isFinite(Number(deltaMesAnterior))
    ? (Number(deltaMesAnterior) >= 0 ? "text-green-500" : "text-red-500")
    : "text-gray-700"; // Default a gris si no hay delta

  const deltaArrowIcon = Number.isFinite(Number(deltaMesAnterior))
    ? (Number(deltaMesAnterior) >= 0 ? <FiTrendingUp className="h-5 w-5" /> : <FiTrendingDown className="h-5 w-5" />)
    : null; // No mostrar icono si no hay delta

  const [showAuthorizedHoursModal, setShowAuthorizedHoursModal] = useState(false);
  const [authorizedWorkersData, setAuthorizedWorkersData] = useState([]);
  const [loadingWorkers, setLoadingWorkers] = useState(false);
  const [errorWorkers, setErrorWorkers] = useState(null);

  useEffect(() => {
    if (showAuthorizedHoursModal) {
      const getWorkersData = async () => {
        setLoadingWorkers(true);
        setErrorWorkers(null);
        console.log("Filters being sent to API:", filters); // Añadir console.log para filtros
        try {
          const data = await fetchAuthorizedExtraHoursWorkers(filters);
          console.log("Data received from API:", data); // Añadir console.log para la data
          setAuthorizedWorkersData(data);
        } catch (err) {
          console.error("Error fetching authorized extra hours workers:", err);
          setErrorWorkers("Error al cargar los datos de los trabajadores.");
        } finally {
          setLoadingWorkers(false);
        }
      };
      getWorkersData();
    }
  }, [showAuthorizedHoursModal, filters]);

  return (
    <div className="flex flex-wrap gap-4 mb-6 justify-items-center">
      <Dialog open={showAuthorizedHoursModal} onOpenChange={setShowAuthorizedHoursModal}>
        <DialogTrigger asChild>
          <React.Fragment>
            <Card className="bg-white rounded-lg shadow-md overflow-hidden cursor-pointer text-gray-800 flex flex-col w-[340px]" disablePadding onClick={() => setShowAuthorizedHoursModal(true)}>
              {/* Zona superior */}
              <div className="pt-3 px-4 pb-0 flex-shrink-0">
                <div className="flex flex-col items-center justify-center">
                  <span className="text-[11px] uppercase tracking-wide text-gray-500">Horas Autorizadas</span>
                  <div className="text-xl font-bold text-gray-800">
                    {fmt(totalHoras ?? 0, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </div>
                </div>
              </div>
              {/* Franja gris compacta */}
              <div className="text-xs text-white bg-gray-600 px-4 py-3 rounded-b-lg">
                <div className="grid grid-cols-[1fr_auto] items-center gap-y-2">
                  <span>Mes Actual ({mesActualNombre ?? "Actual"}-{anioActual})</span>
                  <span className="font-semibold">{fmt(totalActual ?? 0, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} h</span>
                  <span>Mes Anterior ({mesAnteriorNombre ?? "Anterior"}-{anioActual})</span>
                  <span className="font-semibold">{fmt(totalAnterior ?? 0, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} h</span>
                  {Number.isFinite(Number(deltaMesAnterior)) && (
                    <React.Fragment>
                      <span className={`${deltaColorClass}`}>
                        {mesActualNombre ?? "Actual"}-{anioActual} vs {mesAnteriorNombre ?? "Anterior"}-{anioActual}
                      </span>
                      <span className={`flex items-center gap-1 justify-end ${deltaColorClass}`}>
                        <span className="font-semibold">
                          {fmt(deltaMesAnterior, { minimumFractionDigits: 0, maximumFractionDigits: 0 }, true)} h
                        </span>
                        <span className="opacity-75">
                          ({fmt(deltaPorcentaje, { minimumFractionDigits: 0, maximumFractionDigits: 0 }, true)}%)
                        </span>
                        {deltaArrowIcon}
                      </span>
                    </React.Fragment>
                  )}
                </div>
              </div>
            </Card>
          </React.Fragment>
        </DialogTrigger>
        <AuthorizedExtraHoursModal
          isOpen={showAuthorizedHoursModal}
          onClose={() => setShowAuthorizedHoursModal(false)}
          data={authorizedWorkersData}
          loading={loadingWorkers}
          error={errorWorkers}
        />
      </Dialog>
      <Card className="bg-gradient-to-br from-gray-50 to-gray-200 border border-gray-300 shadow-lg rounded-xl p-3 w-[700px]">
        <CardHeader className="p-0 mb-1">
          <CardTitle className="text-base font-extrabold text-gray-900">Información Clave</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {ordenados.length === 0 ? (
            <p className="text-sm text-gray-600">No hay información clave disponible para los filtros seleccionados.</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.05">
              {top && (
                <div className="flex items-start space-x-3">
                  <FiAward className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[11px] text-gray-700 font-medium">Top Negocio en HHEE</p>
                    <p className="text-lg font-extrabold text-blue-800">{fmt(top.permanenciaAutorizadaHoras)}h</p>
                    <p className="text-xs text-blue-700">{top.negocio}</p>
                  </div>
                </div>
              )}
              {bottom && bottom !== top && (
                <div className="flex items-start space-x-3">
                  <FiArrowDown className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[11px] text-gray-700 font-medium">Menor Participación HHEE</p>
                    <p className="text-lg font-extrabold text-red-800">{fmt(bottom.permanenciaAutorizadaHoras)}h</p>
                    <p className="text-xs text-red-700">{bottom.negocio}</p>
                  </div>
                </div>
              )}
              {top3Negocios.length > 0 && totalHrs > 0 && (
                <div className="flex items-start space-x-3">
                  <FiBarChart2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-shrink-0 w-auto"> {/* Contenedor con ancho fijo para el bloque del Top 3 */}
                    <p className="text-[11px] text-gray-700 font-medium">Top 3 negocios concentran</p>
                    <p className="text-lg font-extrabold text-green-800">{fmt(porcentajeTop3, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</p>
                    <p className="text-[10px] text-gray-600" title={nombresTop3}>
                      {nombresTop3}
                    </p>
                    <div className="w-full"> {/* Contenedor con ancho fijo para la barra de progreso */}
                      <Progress value={porcentajeTop3} className="h-2 mt-2 bg-green-200 w-full" indicatorClassName="bg-green-600" />
                    </div>
                  </div>
                </div>
              )}
              {top && totalHrs > 0 && (
                <div className="flex items-start space-x-3">
                  <FiPercent className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[11px] text-gray-700 font-medium">Participación Top Negocio</p>
                    <p className="text-lg font-extrabold text-green-800">{fmt((top.permanenciaAutorizadaHoras * 100) / totalHrs, {minimumFractionDigits:1, maximumFractionDigits:1})}%</p>
                    <p className="text-xs text-green-700 truncate">{top.negocio}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}