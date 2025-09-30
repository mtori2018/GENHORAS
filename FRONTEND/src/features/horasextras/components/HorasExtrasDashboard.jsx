import React, { useEffect, useState, useRef } from "react";
import HorasExtrasPorNegocioPie from "../../../components/HorasExtrasPorNegocioPie.jsx";
import HorasExtrasPorNegocioBar from "../../../components/HorasExtrasPorNegocioBar.jsx";
import HorasExtrasPermanenciaAnualChart from "./HorasExtrasPermanenciaAnualChart.jsx"; // Nuevo componente de gráfico
import { HorasExtrasKPICards } from "./HorasExtrasKPICards.jsx";
import HorasExtrasFiltersPanel from "./HorasExtrasFiltersPanel.jsx"; // Importar el panel de filtros
import centroCostosData from '../../../../../centro_costos.json'; // Importar el JSON de centros de costo
import useNombreSuggestions from '../../../GraficosView/hooks/useNombreSuggestions.js';
import { highlightMatch } from '../../../GraficosView/utils/textSearch.js';

import { fetchHorasExtraPermanenciaAnual } from "../../../api/horasExtrasApi.js"; // Nueva función de API

import ResumenHorasAutorizadas from "./TotalRegistrosKPI.jsx";
import HorasExtrasMensualTable from "./HorasExtrasMensualTable.jsx"; // Importar el nuevo componente de tabla


// Componentes de UI básicos para simular Card de Figma
const Card = ({ children, className }) => (
  <div className={`bg-white p-4 rounded-lg shadow-md ${className}`}>
    {children}
  </div>
);

const CardContent = ({ children, className }) => (
  <div className={`pt-0 ${className}`}>
    {children}
  </div>
);

const HorasExtraDashboard = () => {
  const [data, setData] = useState({
    absolutos: { horasExtraAut: 0 },
    topNegocios: [],
    pieData: { totalBase: 0, items: [] },
    kpis: { heAut_pct: 0 },
  });
  const [horasExtraPermanenciaAnualData, setHorasExtraPermanenciaAnualData] = useState([]); // Nuevo estado para el gráfico de líneas

  // Definir la función getLineChartTitle
  const getLineChartTitle = (negocio, unidadProd, codCentroCosto) => {
    let title = "Horas Extra vs Permanencia por Año";
    if (negocio) {
      title += ` : ${negocio}`;
    }
    if (unidadProd) {
      title += ` / ${unidadProd}`;
    }
    if (codCentroCosto) {
      const cecoInfo = centroCostosData[codCentroCosto];
      const cecoDesc = cecoInfo ? cecoInfo['Descripcion Ceco'] : codCentroCosto;
      title += ` / ${cecoDesc}`;
    }
    return title;
  };

  const [filters, setFilters] = useState({
    fechaInicio: '',
    fechaFin: '',
    negocio: '', // Revertir a vacío para que no filtre por un negocio específico por defecto
    unidadProd: '',
    codCentroCosto: '',
    turno: 'todos',
    nombre: '',
    rut: '',
    incluirFinesDeSemana: true, // Default a true para igualar Qlik
    reglaDiezMin: 'todos',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [allWorkers, setAllWorkers] = useState([]); // Estado para allWorkers
  const [filterOptionsData, setFilterOptionsData] = useState({ fullMap: centroCostosData }); // Estado para filterOptionsData

  // Lógica de nameSearch movida desde HorasExtrasFiltersPanel.jsx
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
    handleApplyFilters(); // Dispara recarga de datos
  };

  const clearNameSearch = () => {
    setFilters(prev => ({ ...prev, nombre: '', rut: '' }));
    setShowNameSuggestions(false);
  };

  const nameSearch = {
    nameInputRef,
    nameSuggestions,
    showNameSuggestions,
    dropdownPosition,
    setShowNameSuggestions,
    setDropdownPosition,
    handleAdvancedNameSearch,
    selectNameSuggestion,
    clearNameSearch,
    highlightMatch
  };



  const normalize = (s='') => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toUpperCase().trim().replace(/\s+/g,' ');
  const isTodos = (s) => ['TODOS','TODAS','TODOS LOS NEGOCIOS','TODAS LAS AREAS','TODAS LAS ÁREAS']
    .includes(normalize(s));

  const fetchDashboardData = async (currentFilters) => {
    setIsLoading(true);
    try {
      const qs = new URLSearchParams();
      if (currentFilters.fechaInicio) qs.append('fechaInicio', currentFilters.fechaInicio);
      if (currentFilters.fechaFin) qs.append('fechaFin', currentFilters.fechaFin);

      let cecosCalculados = [];
      const negocioEf = isTodos(currentFilters.negocio) ? '' : currentFilters.negocio;
      const unidadEf  = isTodos(currentFilters.unidadProd) ? '' : currentFilters.unidadProd;
      const allCentroCostos = Object.values(centroCostosData);

      if (currentFilters.codCentroCosto) {
        cecosCalculados = [currentFilters.codCentroCosto];
      } else if (unidadEf) {
        // *** CLAVE: si hay Unidad Productiva ⇒ enviar todos sus CECOs ***
        cecosCalculados = allCentroCostos
          .filter(item =>
            item['UnidadProd'] === unidadEf &&
            (!negocioEf || item['Nivel 1'] === negocioEf)
          )
          .map(item => String(item.CentroCosto));
      } else if (negocioEf) {
        // Solo negocio (sin unidad) ⇒ NO mandar CECOs (backend agrupa por Unidad Prod)
        cecosCalculados = [];
      } else {
        // Todos los negocios (sin unidad ni CECO) ⇒ NO mandar CECOs
        cecosCalculados = [];
      }

      if (cecosCalculados.length > 0) {
        cecosCalculados.forEach(ceco => qs.append('cecos', ceco));
      } else if (negocioEf) {
        qs.append('negocio', negocioEf);
      }
      // Opcional pero útil: enviar nombre de unidad para logging/backend
      if (unidadEf) qs.append('unidadProd', unidadEf);

      if (currentFilters.turno && currentFilters.turno !== 'todos') qs.append('turno', currentFilters.turno);
      if (currentFilters.rut) qs.append('rut', currentFilters.rut);
      if (currentFilters.nombre) qs.append('nombre', currentFilters.nombre);
      qs.append('incluirFinesDeSemana', currentFilters.incluirFinesDeSemana ? 'true' : 'false');
      qs.append('reglaDiezMin', currentFilters.reglaDiezMin);

      console.log('Llamando a fetchHorasExtraPermanenciaAnual con filtros:', {
        fechaInicio: currentFilters.fechaInicio,
        fechaFin: currentFilters.fechaFin,
        negocio: negocioEf || undefined,
        unidadProd: unidadEf || undefined,
        codCentroCosto: cecosCalculados.length === 1 ? cecosCalculados[0] : undefined,
        cecos: cecosCalculados.length > 1 ? cecosCalculados : undefined,
        incluirFinesDeSemana: currentFilters.incluirFinesDeSemana,
      });

      const [dashboardResponse, anualResponse] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_BASE_URL}/api/horas-extra/dashboard?${qs.toString()}`),
        fetchHorasExtraPermanenciaAnual({
          fechaInicio: currentFilters.fechaInicio,
          fechaFin: currentFilters.fechaFin,
          negocio: negocioEf || undefined,
          unidadProd: unidadEf || undefined,
          codCentroCosto: cecosCalculados.length === 1 ? cecosCalculados[0] : undefined,
          cecos: cecosCalculados.length > 1 ? cecosCalculados : undefined,
          incluirFinesDeSemana: currentFilters.incluirFinesDeSemana,
        }),
      ]);
      console.log('Respuesta de anualResponse:', anualResponse);

      const dashboardResult = await dashboardResponse.json();
      console.log('Dashboard API Result:', dashboardResult); // Añadir console.log para depuración
      setData(dashboardResult);
      setHorasExtraPermanenciaAnualData(anualResponse); // Actualizar el estado con los datos del gráfico de líneas
    } catch (error) {
      console.error("Error en fetchDashboardData (general):", error); // Error más explícito
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        console.error("Error de red: Asegúrate de que el servidor backend esté corriendo en http://localhost:3001.");
      } else if (error.message.includes('horas extra y permanencia anual')) {
        console.error("Error específico de fetchHorasExtraPermanenciaAnual:", error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Estado para los filtros que se aplican realmente (disparan la carga de datos)
  const [appliedFilters, setAppliedFilters] = useState(filters);

  // Efecto para la carga inicial de datos con filtros por defecto
  useEffect(() => {
    console.log('useEffect de carga inicial en HorasExtraDashboard ejecutado');
    const today = new Date();
    const defaultFechaInicio = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0];
    const defaultFechaFin = today.toISOString().split('T')[0]; // Fecha actual

    const initialFilters = {
      ...filters,
      fechaInicio: defaultFechaInicio,
      fechaFin: defaultFechaFin,
      negocio: '',
    };
    setFilters(initialFilters); // Establecer los filtros en el panel
    setAppliedFilters(initialFilters); // Aplicar estos filtros para la carga inicial
  }, []); // Se ejecuta solo una vez al montar el componente

  // Efecto para cargar datos cuando cambian los filtros aplicados
  useEffect(() => {
    if (appliedFilters.fechaInicio && appliedFilters.fechaFin) { // Asegurarse de que las fechas estén definidas
      console.log('useEffect de appliedFilters en HorasExtraDashboard ejecutado con:', appliedFilters);
      fetchDashboardData(appliedFilters);
    }
  }, [
    appliedFilters.fechaInicio,
    appliedFilters.fechaFin,
    appliedFilters.negocio,
    appliedFilters.unidadProd,
    appliedFilters.codCentroCosto,
    appliedFilters.incluirFinesDeSemana,
    appliedFilters.reglaDiezMin,
  ]);

  const handleApplyFilters = () => {
    // Cascada: si negocio = "Todos", limpiar hijos
    const negocioEf = isTodos(filters.negocio) ? '' : filters.negocio;
    const unidadEf  = isTodos(filters.unidadProd) ? '' : filters.unidadProd;
    if (!negocioEf && (filters.unidadProd || filters.codCentroCosto)) {
      setFilters(f => ({ ...f, unidadProd: '', codCentroCosto: '' }));
    } else if (!unidadEf && filters.codCentroCosto) {
      setFilters(f => ({ ...f, codCentroCosto: '' }));
    }
    setAppliedFilters(filters); // Actualizar los filtros aplicados para disparar la carga de datos
  };

  return (
    <div className="space-y-6">
      <HorasExtrasFiltersPanel
        filters={filters}
        setFilters={setFilters}
        handleApplyFilters={handleApplyFilters}
        isLoading={isLoading}
        allWorkers={allWorkers}
        getHistorialPeriodInfo={() => {}}
        data={data}
        chartData={{}}
        filterOptionsData={filterOptionsData}
      />
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <p className="text-lg font-semibold text-gray-600">Generando gráficos...</p>
        </div>
      ) : (
        <>
          <HorasExtrasKPICards
            data={data}
            filters={appliedFilters}
            dataNegocios={data?.topNegocios ?? []}
            setFilters={setFilters}
            allFilterOptions={filterOptionsData.fullMap}
            nameSearch={nameSearch}
            handleApplyFilters={handleApplyFilters}
            allWorkers={allWorkers}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardContent>
                <HorasExtrasPorNegocioPie data={data?.pieData?.items ?? []} />
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <HorasExtrasPorNegocioBar data={data?.topNegocios ?? []} />
              </CardContent>
            </Card>
          </div>
          {/* Gráfico provisional de Horas Extras Mensual */}
          <Card>
            <CardContent>
              <h2 className="text-xl font-semibold mb-2">Horas Extras Mensual</h2>
              <HorasExtrasMensualTable />
            </CardContent>
          </Card>
          {/* Gráfico Comparativo Anual de Horas Autorizadas */}
          <Card>
            <CardContent>
              <h2 className="text-xl font-semibold mb-2">Comparativo Anual de Horas Autorizadas</h2>
              <ResumenHorasAutorizadas filters={appliedFilters} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default HorasExtraDashboard;
