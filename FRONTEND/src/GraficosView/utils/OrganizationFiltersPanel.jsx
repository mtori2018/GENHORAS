import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FiFilter, FiX, FiSearch } from 'react-icons/fi';

const OrganizationFiltersPanel = ({
  filters = {},
  setFilters,
  allFilterOptions = {},
  nameSearch,
  handleApplyFilters = () => {},
  handleFilterChange: handleFilterChangeProp,  // ← alias
}) => {
  // Wrapped filter change handler to reset dependent filters
  const onFilterChange = (e) => {
    const { name, value } = e.target;

    // If a custom handler is provided, let it manage the state.
    // We'll call it for the main change and then for the dependent resets.
    if (handleFilterChangeProp) {
      handleFilterChangeProp(e); // Handle the original change
      if (name === 'negocio' && value === '') {
        // Create synthetic events for dependent filter resets
        handleFilterChangeProp({ target: { name: 'unidadProd', value: '' } });
        handleFilterChangeProp({ target: { name: 'codCentroCosto', value: '' } });
      } else if (name === 'unidadProd' && value === '') {
        handleFilterChangeProp({ target: { name: 'codCentroCosto', value: '' } });
      }
      return;
    }

    // Fallback to using setFilters if no custom handler is provided
    if (typeof setFilters === 'function') {
      setFilters(prev => {
        const newFilters = { ...prev, [name]: value };
        if (name === 'negocio' && value === '') {
          newFilters.unidadProd = '';
          newFilters.codCentroCosto = '';
        } else if (name === 'unidadProd' && value === '') {
          newFilters.codCentroCosto = '';
        }
        return newFilters;
      });
    }
  };
  const {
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
  } = nameSearch;

  // Lógica para generar opciones de filtros en cascada
  const [negocioOptions, setNegocioOptions] = useState([]);
  const [unidadProdOptions, setUnidadProdOptions] = useState([]);
  const [ccOptions, setCcOptions] = useState([]);

  useEffect(() => {
    if (Object.keys(allFilterOptions).length > 0) {
      const allNegocios = new Set();
      const filteredUnidadesProd = new Set();
      const filteredCc = [];

      Object.values(allFilterOptions).forEach(item => {
        if (item['Nivel 1']) {
          allNegocios.add(item['Nivel 1']);
        }

        if (!filters.negocio || item['Nivel 1'] === filters.negocio) {
          if (item.UnidadProd) {
            filteredUnidadesProd.add(item.UnidadProd);
          }
        }

        if ((!filters.negocio || item['Nivel 1'] === filters.negocio) &&
            (!filters.unidadProd || item.UnidadProd === filters.unidadProd)) {
          if (item.CentroCosto && item['Descripcion Ceco']) {
            filteredCc.push({
              code: String(item.CentroCosto),
              description: `${item['Descripcion Ceco']} (${item.CentroCosto})`
            });
          }
        }
      });

      setNegocioOptions(Array.from(allNegocios).sort());
      setUnidadProdOptions(Array.from(filteredUnidadesProd).sort());
      setCcOptions(filteredCc.sort((a, b) => a.description.localeCompare(b.description)));
    }
  }, [allFilterOptions, filters.negocio, filters.unidadProd]);


  return (
    <div className="card-rosen p-6 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4"> {/* Usar grid para organizar los filtros */}
        {/* Negocio */}
        <div>
          <label className="block text-sm font-medium text-rosen-gray-700 mb-2">Negocio</label>
          <select
            name="negocio"
            value={filters?.negocio ?? ""}
            onChange={onFilterChange}
            className="select-rosen w-full text-sm"
          >
            <option value="">Todos los negocios</option>
            {negocioOptions.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>

        {/* Unidad Productiva */}
        <div>
          <label className="block text-sm font-medium text-rosen-gray-700 mb-2">Unidad Productiva</label>
          <select
            name="unidadProd"
            value={filters?.unidadProd ?? ""}
            onChange={onFilterChange}
            className="select-rosen w-full text-sm"
            disabled={!filters.negocio}
          >
            <option value="">Todas las unidades productivas</option>
            {unidadProdOptions.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>

        {/* Centro de Costo */}
        <div>
          <label className="block text-sm font-medium text-rosen-gray-700 mb-2">Centro de Costo</label>
          <select
            name="codCentroCosto"
            value={filters?.codCentroCosto ?? ""}
            onChange={onFilterChange}
            className="select-rosen w-full text-sm"
            disabled={!filters.negocio}
          >
            <option value="">Todos los centros de costo</option>
            {ccOptions.map(option => (
              <option key={option.code} value={option.code}>{option.description}</option>
            ))}
          </select>
        </div>

        {/* Turno */}
        <div>
          <label className="block text-sm font-medium text-rosen-gray-700 mb-2">Turno</label>
          <select
            name="turno"
            value={filters?.turno ?? "todos"}
            onChange={onFilterChange}
            className="select-rosen w-full text-sm"
          >
            <option value="todos">Todos los turnos</option>
            <option value="diurno">Diurno</option>
            <option value="nocturno">Vespertino</option>
          </select>
        </div>

        {/* Buscar por Nombre */}
        <div className="relative z-50">
          <label className="block text-sm font-medium text-rosen-gray-700 mb-2">Buscar por Nombre</label>
          <div className="relative">
            <input
              ref={nameInputRef}
              type="text"
              name="nombre"
              value={filters?.nombre ?? ""}
              onChange={handleAdvancedNameSearch}
              onFocus={() => {
                if (filters.nombre && nameSuggestions.length > 0) {
                  if (nameInputRef.current) {
                    const rect = nameInputRef.current.getBoundingClientRect();
                    setDropdownPosition({
                      top: rect.bottom + window.scrollY,
                      left: rect.left + window.scrollX,
                      width: rect.width
                    });
                  }
                  setShowNameSuggestions(true);
                }
              }}
              placeholder="Nombre, apellido o nombre completo..."
              className="input-rosen w-full text-sm pl-4 pr-10"
              autoComplete="off"
            />
            <div className="absolute inset-y-0 right-0 flex items-center pr-3">
              {filters.nombre ? (
                <button
                  onClick={clearNameSearch}
                  className="text-rosen-gray-400 hover:text-rosen-gray-600"
                  title="Limpiar búsqueda"
                >
                  <FiX size={16} />
                </button>
              ) : (
                <FiSearch className="text-rosen-gray-400" size={16} />
              )}
            </div>
          </div>

          {/* Lista de sugerencias usando Portal */}
          {showNameSuggestions && nameSuggestions.length > 0 && createPortal(
            <div
              data-dropdown="name-suggestions"
              className="fixed bg-white border border-gray-300 rounded-md shadow-2xl max-h-60 overflow-y-auto"
              style={{ top: dropdownPosition.top, left: dropdownPosition.left, width: dropdownPosition.width, zIndex: 999999 }}
            >
              {nameSuggestions.slice(0, 10).map((suggestion, index) => (
                <div
                  key={index}
                  onClick={() => selectNameSuggestion(suggestion)}
                  className="px-3 py-2 hover:bg-rosen-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                >
                  <div className="font-medium text-sm text-rosen-gray-800">
                    <span dangerouslySetInnerHTML={{ __html: highlightMatch(suggestion.nombre, filters.nombre) }} />
                  </div>
                  <div className="text-xs text-rosen-gray-500">
                    {suggestion.rut} • {suggestion.centro_costo}
                  </div>
                </div>
              ))}
              {nameSuggestions.length > 10 && (
                <div className="px-3 py-2 text-xs text-rosen-gray-500 bg-rosen-gray-25">
                  ... y {nameSuggestions.length - 10} más resultados
                </div>
              )}
            </div>,
            document.body
          )}

          {/* Indicador de resultados */}
          {filters.nombre && (
            <div className="mt-1 text-xs text-rosen-gray-500">
              {nameSuggestions.length > 0
                ? `${nameSuggestions.length} trabajador${nameSuggestions.length !== 1 ? 'es' : ''} encontrado${nameSuggestions.length !== 1 ? 's' : ''}`
                : 'No se encontraron trabajadores'}
            </div>
          )}
        </div>

        {/* Contenedor para Fecha Inicio y Fecha Fin */}
        <div className="col-span-1"> {/* Asegura que ocupe una columna en el grid principal */}
          <div>
            <label className="block text-sm font-medium text-rosen-gray-700 mb-2">Fecha Inicio</label>
            <input
              type="date"
              name="fechaInicio"
              value={filters?.fechaInicio ?? ""}
              onChange={onFilterChange}
              className="input-rosen w-full text-sm"
            />
          </div>
          <div className="mt-4"> {/* Añade un margen superior para separar Fecha Fin de Fecha Inicio */}
            <label className="block text-sm font-medium text-rosen-gray-700 mb-2">Fecha Fin</label>
            <input
              type="date"
              name="fechaFin"
              value={filters?.fechaFin ?? ""}
              onChange={onFilterChange}
              className="input-rosen w-full text-sm"
            />
          </div>
        </div>
      </div>
      <div className="flex justify-end mt-4">
        <button
          onClick={handleApplyFilters} // Llamar a handleApplyFilters del padre
          className="btn-rosen-primary"
        >
          Aplicar Filtros
        </button>
      </div>
    </div>
  );
};

export default OrganizationFiltersPanel;
