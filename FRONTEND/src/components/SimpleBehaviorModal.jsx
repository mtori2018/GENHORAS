import React, { useState, useEffect } from 'react';
import { FiX, FiUser, FiSearch, FiChevronLeft, FiChevronRight, FiEye, FiClock, FiMapPin, FiAlertTriangle, FiTrendingUp } from 'react-icons/fi';

const SimpleBehaviorModal = ({ isOpen, onClose, appliedFilters = {}, category, puntualidadData, onWorkerClick }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [workersPerPage] = useState(15);
  const [sortBy, setSortBy] = useState('impacto');
  const [sortOrder, setSortOrder] = useState('desc');

  // Procesar datos de puntualidad para obtener trabajadores por categoría
  const getWorkersByCategory = () => {
    if (!puntualidadData?.datos || !category) return [];



    // Agrupar por trabajador
    const trabajadoresMap = {};
    
    puntualidadData.datos.forEach(registro => {
      // Excluir días libres
      if (registro.dia_libre === 1) return;
      
      const key = `${registro.rut}_${registro.nombre}`;
      
      if (!trabajadoresMap[key]) {
        trabajadoresMap[key] = {
          rut: registro.rut,
          nombre: registro.nombre,
          centro_costo: registro.cod_centro_costo,
          desc_centro_costo: registro.desc_centro_costo,
          unidad_productiva: registro.unidad_productiva || 'N/A',
          negocio: registro.nivel_1 || 'N/A',
          temprano: 0,
          puntual: 0,
          tarde: 0,
          total: 0,
          minutos_tarde_total: 0,
          minutos_temprano_total: 0,
          max_minutos_tarde: 0,
          max_minutos_temprano: 0
        };
      }

      const trabajador = trabajadoresMap[key];
      trabajador.total++;

      if (registro.llego_temprano_entrada === 1) {
        trabajador.temprano++;
        trabajador.minutos_temprano_total += registro.minutos_temprano_entrada || 0;
        trabajador.max_minutos_temprano = Math.max(trabajador.max_minutos_temprano, registro.minutos_temprano_entrada || 0);
      } else if (registro.minutos_tarde_entrada > 0) {
        trabajador.tarde++;
        trabajador.minutos_tarde_total += registro.minutos_tarde_entrada;
        trabajador.max_minutos_tarde = Math.max(trabajador.max_minutos_tarde, registro.minutos_tarde_entrada);
      } else if (registro.horario_progr_entrada && registro.horario_real_entrada) {
        trabajador.puntual++;
      }
    });

    // Convertir a array y clasificar
    const trabajadores = Object.values(trabajadoresMap)
      .map(trabajador => {
        // Determinar comportamiento predominante
        let comportamiento = 'puntual';
        if (trabajador.temprano >= trabajador.tarde && trabajador.temprano >= trabajador.puntual && trabajador.temprano > 0) {
          comportamiento = 'temprano';
        } else if (trabajador.tarde >= trabajador.temprano && trabajador.tarde >= trabajador.puntual && trabajador.tarde > 0) {
          comportamiento = 'tarde';
        }

        // Calcular métricas
        const promedio_minutos_tarde = trabajador.tarde > 0 ? (trabajador.minutos_tarde_total / trabajador.tarde).toFixed(1) : '0.0';
        const promedio_minutos_temprano = trabajador.temprano > 0 ? (trabajador.minutos_temprano_total / trabajador.temprano).toFixed(1) : '0.0';
        const porcentaje_puntualidad = trabajador.total > 0 ? ((trabajador.puntual / trabajador.total) * 100).toFixed(1) : '0.0';

        // Calcular puntuación de impacto
        let impacto_score = 0;
        if (comportamiento === 'tarde') {
          impacto_score = (trabajador.tarde * 10) + parseFloat(promedio_minutos_tarde);
        } else if (comportamiento === 'temprano') {
          impacto_score = (trabajador.temprano * 5) + (parseFloat(promedio_minutos_temprano) / 2);
        } else {
          impacto_score = parseFloat(porcentaje_puntualidad);
        }

        return {
          ...trabajador,
          comportamiento_predominante: comportamiento,
          promedio_minutos_tarde,
          promedio_minutos_temprano,
          porcentaje_puntualidad,
          impacto_score: Math.round(Math.min(100, impacto_score)),
          dia_mas_problematico: 'Lunes' // Simplificado
        };
      })
      .filter(trabajador => {
        // Filtrar según categoría
        const categoriaMap = {
          'Tardíos': 'tarde',
          'Tempranos': 'temprano',
          'Puntuales': 'puntual'
        };
        return trabajador.comportamiento_predominante === categoriaMap[category];
      });


    return trabajadores;
  };

  const workers = getWorkersByCategory();

  // Función para normalizar texto (quitar acentos, convertir a minúsculas)
  const normalizeText = (text) => {
    if (!text) return '';
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Quitar acentos
      .replace(/\s+/g, ' ') // Normalizar espacios
      .trim();
  };

  // Función de búsqueda inteligente
  const matchesSearch = (worker, searchTerm) => {
    if (!searchTerm) return true;

    const normalizedSearch = normalizeText(searchTerm);
    const normalizedName = normalizeText(worker.nombre || '');
    const rut = (worker.rut || '').replace(/\D/g, ''); // Solo números del RUT
    const searchRut = searchTerm.replace(/\D/g, ''); // Solo números de la búsqueda
    const normalizedCentro = normalizeText(worker.centro_costo || '');
    const normalizedUnidad = normalizeText(worker.unidad_productiva || '');

    // 1. Búsqueda por RUT (solo números)
    if (searchRut && rut.includes(searchRut)) {
      return true;
    }

    // 2. Búsqueda por centro de costo o unidad productiva
    if (normalizedCentro.includes(normalizedSearch) || normalizedUnidad.includes(normalizedSearch)) {
      return true;
    }

    // 3. Búsqueda por nombre completo
    if (normalizedName.includes(normalizedSearch)) {
      return true;
    }

    // 4. Búsqueda por partes del nombre (palabras individuales)
    const nameParts = normalizedName.split(' ').filter(part => part.length > 0);
    const searchParts = normalizedSearch.split(' ').filter(part => part.length > 0);

    // Verificar si todas las partes de la búsqueda coinciden con alguna parte del nombre
    const allPartsMatch = searchParts.every(searchPart =>
      nameParts.some(namePart =>
        namePart.startsWith(searchPart) || namePart.includes(searchPart)
      )
    );

    if (allPartsMatch) {
      return true;
    }

    // 5. Búsqueda por combinaciones de nombre + apellido
    if (searchParts.length >= 2) {
      const firstSearchPart = searchParts[0];
      const lastSearchPart = searchParts[searchParts.length - 1];

      const hasFirstPart = nameParts.some(part => part.startsWith(firstSearchPart));
      const hasLastPart = nameParts.some(part => part.startsWith(lastSearchPart));

      if (hasFirstPart && hasLastPart) {
        return true;
      }
    }

    return false;
  };

  // Filtrar trabajadores con búsqueda inteligente
  const filteredWorkers = workers.filter(worker => matchesSearch(worker, searchTerm));

  // Ordenar trabajadores
  const sortedWorkers = [...filteredWorkers].sort((a, b) => {
    let aValue, bValue;
    
    switch (sortBy) {
      case 'impacto':
        aValue = a.impacto_score || 0;
        bValue = b.impacto_score || 0;
        break;
      case 'nombre':
        aValue = a.nombre || '';
        bValue = b.nombre || '';
        break;
      case 'centro':
        aValue = a.centro_costo || '';
        bValue = b.centro_costo || '';
        break;
      case 'dias':
        aValue = a.total || 0;
        bValue = b.total || 0;
        break;
      default:
        aValue = a.impacto_score || 0;
        bValue = b.impacto_score || 0;
    }

    if (sortOrder === 'asc') {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  // Paginación
  const indexOfLastWorker = currentPage * workersPerPage;
  const indexOfFirstWorker = indexOfLastWorker - workersPerPage;
  const currentWorkers = sortedWorkers.slice(indexOfFirstWorker, indexOfLastWorker);
  const totalPages = Math.ceil(sortedWorkers.length / workersPerPage);

  // Función para obtener color según categoría
  const getCategoryColor = () => {
    switch (category?.toLowerCase()) {
      case 'tardíos': return 'text-red-600 bg-red-50 border-red-200';
      case 'tempranos': return 'text-green-600 bg-green-50 border-green-200';
      case 'puntuales': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Función para obtener icono según categoría
  const getCategoryIcon = () => {
    switch (category?.toLowerCase()) {
      case 'tardíos': return <FiAlertTriangle className="text-red-500" />;
      case 'tempranos': return <FiTrendingUp className="text-green-500" />;
      case 'puntuales': return <FiClock className="text-blue-500" />;
      default: return <FiUser className="text-gray-500" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-7xl w-full h-[95vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-rosen-footer text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {getCategoryIcon()}
            <div>
              <h2 className="rosen-title-4 rosen-medium text-white font-inter">
                Análisis Detallado: Trabajadores {category}
              </h2>
              <p className="text-white text-sm font-inter">
                {filteredWorkers.length} trabajador{filteredWorkers.length !== 1 ? 'es' : ''} encontrado{filteredWorkers.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-rosen-gray-60 transition-colors"
          >
            <FiX className="text-2xl" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          {/* Controles superiores */}
          <div className="mb-6 flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            {/* Barra de búsqueda */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-rosen-gray-60" />
                <input
                  type="text"
                  placeholder="Buscar por nombre, RUT, centro..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-rosen w-full pl-10 pr-4 py-2 input-with-icon"
                />
              </div>
            </div>

            {/* Controles de ordenamiento */}
            <div className="flex gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input-rosen px-3 py-2 text-sm"
              >
                <option value="impacto">Ordenar por Impacto</option>
                <option value="nombre">Ordenar por Nombre</option>
                <option value="centro">Ordenar por Centro</option>
                <option value="dias">Ordenar por Días</option>
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="btn-rosen-secondary px-3 py-2 text-sm"
              >
                {sortOrder === 'asc' ? '↑' : '↓'}
              </button>
            </div>
          </div>

          {/* Lista de trabajadores */}
          {currentWorkers.length > 0 && (
            <div className="space-y-4">
              {currentWorkers.map((worker, index) => (
                <WorkerCard
                  key={`${worker.rut}-${index}`}
                  worker={worker}
                  category={category}
                  onWorkerClick={onWorkerClick}
                />
              ))}
            </div>
          )}

          {/* Sin resultados */}
          {currentWorkers.length === 0 && (
            <div className="text-center py-12">
              <FiUser className="mx-auto text-4xl text-rosen-gray-40 mb-4" />
              <p className="text-rosen-gray-60 font-medium">No se encontraron trabajadores</p>
              <p className="text-rosen-gray-40 text-sm">
                {searchTerm ? 'Intenta con otros términos de búsqueda' : 'No hay datos disponibles para esta categoría'}
              </p>
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <p className="text-sm text-rosen-gray-60">
                Mostrando {indexOfFirstWorker + 1}-{Math.min(indexOfLastWorker, sortedWorkers.length)} de {sortedWorkers.length} trabajadores
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="btn-rosen-secondary px-3 py-2 disabled:opacity-50"
                >
                  <FiChevronLeft />
                </button>
                <span className="px-3 py-2 text-sm">
                  Página {currentPage} de {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="btn-rosen-secondary px-3 py-2 disabled:opacity-50"
                >
                  <FiChevronRight />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Componente para cada tarjeta de trabajador
const WorkerCard = ({ worker, category, onWorkerClick }) => {
  const getCategoryColor = () => {
    switch (category?.toLowerCase()) {
      case 'tardíos': return 'border-l-red-500 bg-red-50';
      case 'tempranos': return 'border-l-green-500 bg-green-50';
      case 'puntuales': return 'border-l-blue-500 bg-blue-50';
      default: return 'border-l-gray-500 bg-gray-50';
    }
  };

  return (
    <div className={`border-l-4 ${getCategoryColor()} border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between">
        {/* Información principal */}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="font-semibold text-rosen-navy">{worker.nombre}</h3>
            <span className="text-sm text-rosen-gray-60 bg-white px-2 py-1 rounded border">
              {worker.rut}
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            {/* Ubicación */}
            <div className="flex items-center gap-2">
              <FiMapPin className="text-rosen-gray-60" />
              <div>
                <p className="font-medium text-rosen-gray-80">{worker.centro_costo}</p>
                <p className="text-rosen-gray-60">{worker.unidad_productiva}</p>
              </div>
            </div>

            {/* Estadísticas principales */}
            <div className="flex items-center gap-2">
              <FiClock className="text-rosen-gray-60" />
              <div>
                <p className="font-medium text-rosen-gray-80">{worker.total} días</p>
                <p className="text-rosen-gray-60">Registros analizados</p>
              </div>
            </div>

            {/* Impacto */}
            <div className="flex items-center gap-2">
              <FiTrendingUp className="text-rosen-gray-60" />
              <div>
                <p className="font-medium text-rosen-gray-80">{worker.impacto_score}/100</p>
                <p className="text-rosen-gray-60">Puntuación de impacto</p>
              </div>
            </div>

            {/* Comportamiento */}
            <div className="flex items-center gap-2">
              <FiUser className="text-rosen-gray-60" />
              <div>
                <p className="font-medium text-rosen-gray-80">{worker.comportamiento_predominante}</p>
                <p className="text-rosen-gray-60">Comportamiento</p>
              </div>
            </div>
          </div>

          {/* Métricas específicas por categoría */}
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            {category?.toLowerCase() === 'tardíos' && (
              <>
                <span className="bg-red-100 text-red-700 px-2 py-1 rounded">
                  {worker.tarde} llegadas tarde
                </span>
                <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded">
                  Promedio: {worker.promedio_minutos_tarde} min
                </span>
                <span className="bg-red-200 text-red-800 px-2 py-1 rounded">
                  Máximo: {worker.max_minutos_tarde} min
                </span>
              </>
            )}
            
            {category?.toLowerCase() === 'tempranos' && (
              <>
                <span className="bg-green-100 text-green-700 px-2 py-1 rounded">
                  {worker.temprano} llegadas tempranas
                </span>
                <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded">
                  Promedio: {worker.promedio_minutos_temprano} min
                </span>
              </>
            )}
            
            {category?.toLowerCase() === 'puntuales' && (
              <>
                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">
                  {worker.puntual} llegadas puntuales
                </span>
                <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded">
                  {worker.porcentaje_puntualidad}% puntualidad
                </span>
              </>
            )}
          </div>
        </div>

        {/* Botón de acción */}
        <button
          onClick={() => onWorkerClick && onWorkerClick(worker)}
          className="btn-rosen-primary px-4 py-2 text-sm flex items-center gap-2"
        >
          <FiEye />
          Ver Detalle
        </button>
      </div>
    </div>
  );
};

export default SimpleBehaviorModal;
