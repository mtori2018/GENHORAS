import React, { useState, useEffect, useRef, useMemo } from 'react';
import { FiFilter, FiSearch } from 'react-icons/fi';
import OrganizationFiltersPanel from '../../../GraficosView/utils/OrganizationFiltersPanel.jsx';
import { API_BASE_URL } from '../../../GraficosView/utils/constants.js';
import useNombreSuggestions from '../../../GraficosView/hooks/useNombreSuggestions.js';
import { highlightMatch } from '../../../GraficosView/utils/textSearch.js';
import centroCostosData from '../../../../../centro_costos.json'; // Importar el JSON de centros de costo

const HorasExtrasFiltersPanel = ({
  filters,
  setFilters,
  handleApplyFilters,
  isLoading,
  allWorkers, // Pasar allWorkers como prop
  getHistorialPeriodInfo, // Pasar getHistorialPeriodInfo como prop
  data, // Pasar data para PdfGenerator
  chartData, // Pasar chartData para PdfGenerator
  filterOptionsData // Mantener filterOptionsData para pasarlo a OrganizationFiltersPanel
}) => {
  const [showFilters, setShowFilters] = useState(false);

  // Inicializar fechaInicio y fechaFin si no están presentes
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      fechaInicio: prev.fechaInicio || '',
      fechaFin: prev.fechaFin || ''
    }));
  }, []); // Solo se ejecuta una vez al montar el componente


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

  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    setFilters((prev) => {
      let newFilters = { ...prev, [name]: value };

      // Lógica de cascada para filtros de organización
      if (name === 'negocio') {
        newFilters.unidadProd = ''; // Resetear unidad productiva si cambia el negocio
        newFilters.codCentroCosto = ''; // Resetear centro de costo si cambia el negocio
      } else if (name === 'unidadProd') {
        newFilters.codCentroCosto = ''; // Resetear centro de costo si cambia la unidad productiva
      }

      if (name === 'rut') newFilters.nombre = '';
      if (name === 'nombre') newFilters.rut = '';
      return newFilters;
    });
  };

  return (
    <>
      <div className="relative mb-6 flex justify-between items-center">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="bg-rosen-blue hover:bg-rosen-blue-dark text-white font-bold py-2 px-4 rounded-lg shadow-md transition duration-300 ease-in-out flex items-center gap-2"
        >
          <FiFilter /> Mostrar/Cerrar Filtros
        </button>
      </div>
      {/* Contenedor de filtros con transición */}
      <div
        className={`transition-all duration-300 ease-in-out overflow-hidden ${
          showFilters ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
          <div className="bg-white p-6 rounded-xl shadow-lg mb-6 border border-gray-200/80">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">Filtros de Búsqueda</h3>
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <OrganizationFiltersPanel
                  filters={filters}
                  setFilters={setFilters}
                  allFilterOptions={filterOptionsData.fullMap} // Pasar el mapa completo de opciones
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
                    highlightMatch
                  }}
                  handleApplyFilters={handleApplyFilters}   // <-- pásala aquí también
                  handleFilterChange={handleFilterChange} // <-- nombre exacto
                />
              </div>
            </div>
          </div>
      </div>
    </>
  );
};

export default HorasExtrasFiltersPanel;
