import React, { useState, useEffect } from 'react';
import { FiHelpCircle, FiEdit, FiSave, FiLoader, FiClock, FiTrash2 } from 'react-icons/fi';
import { formatNumber } from '../../utils/numberFormatter';
import { fetchOkrData, updateOkrData, deleteOkrHistory } from '../../api/okrApi';

const KpiValue = ({ value, unit = "%" }) => {
  const isLoading = value === null || value === undefined;
  return (
    <span className={`font-bold ${isLoading ? 'text-gray-400 animate-pulse' : 'text-green-700'}`}>
      {isLoading ? 'Cargando...' : `${value}${unit}`}
    </span>
  );
};

const OkrCascadePlaceholder = ({ kpiValues = {}, testJson }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [fullOkrData, setFullOkrData] = useState({ current: null, history: [] });
  const [editableData, setEditableData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const data = await fetchOkrData();
        setFullOkrData(data);
        setEditableData(data.current);
        setError(null);
      } catch (err) {
        setError('No se pudieron cargar los datos OKR.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditableData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    try {
      setIsEditing(false);
      setLoading(true);
      await updateOkrData(editableData);
      // Recargar datos para obtener el historial actualizado
      const data = await fetchOkrData();
      setFullOkrData(data);
      setEditableData(data.current);
      setError(null);
    } catch (err) {
      setError('Error al guardar los cambios.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteHistoryEntry = async (timestamp) => {
    if (window.confirm('¿Está seguro de que desea borrar esta entrada del historial?')) {
      try {
        setLoading(true);
        await deleteOkrHistory(timestamp);
        // Recargar datos para reflejar el cambio en el historial
        const data = await fetchOkrData();
        setFullOkrData(data);
        setError(null);
      } catch (err) {
        setError('Error al borrar la entrada del historial.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  const isLoading = !testJson;

  const totalNoPareados = testJson?.no_pareados_detalle 
    ? Object.values(testJson.no_pareados_detalle).reduce((sum, val) => sum + val, 0)
    : null;

  const DataValue = ({ value }) => (
    <span className={`font-bold ${isLoading || value === null ? 'text-gray-400 animate-pulse' : 'text-yellow-700'}`}>
      {isLoading || value === null ? '...' : formatNumber(value)}
    </span>
  );

  return (
    <div className="p-4 border border-gray-200 rounded-lg bg-gray-50 text-sm">
      <h3 className="text-base font-semibold text-gray-700 mb-4 text-center">Cascada OKR</h3>
      
      <div className="flex flex-col items-center space-y-4">
        {/* Nivel 3: Objetivo Estratégico (OKR) - Más estrecho */}
        <div className="w-full md:w-2/3 lg:w-1/2 p-3 bg-blue-50 border-t-4 border-blue-400 rounded-lg shadow-md">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center">
              <h4 className="text-sm font-bold text-blue-800">Nivel 3: Objetivo Estratégico (OKR)</h4>
              <div className="relative ml-2 group">
                <FiHelpCircle className="text-gray-500 cursor-pointer" />
                <div className="absolute bottom-full mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                  <strong>Nivel Estratégico (OKR):</strong> Representa el objetivo de más alto nivel. Los Resultados Clave (KR) son las metas cuantificables que determinan el éxito del objetivo. Este nivel establece la dirección estratégica para toda la organización.
                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button onClick={() => setShowHistory(!showHistory)} className="p-1 rounded-full hover:bg-blue-100 transition-colors" disabled={loading || fullOkrData.history.length === 0}>
                <FiClock className={`transition-colors ${showHistory ? 'text-blue-700' : 'text-blue-600'} ${fullOkrData.history.length === 0 ? 'text-gray-400' : ''}`} />
              </button>
              <button onClick={isEditing ? handleSave : () => setIsEditing(true)} className="p-1 rounded-full hover:bg-blue-100 transition-colors" disabled={loading}>
                {loading ? <FiLoader className="animate-spin text-blue-600" /> : (isEditing ? <FiSave className="text-blue-600" /> : <FiEdit className="text-blue-600" />)}
              </button>
            </div>
          </div>
          {error && <p className="text-red-500 text-xs mt-2">{error}</p>}
          {loading && !editableData ? (
            <div className="text-center text-gray-500">Cargando datos OKR...</div>
          ) : editableData && (
            <div className="text-gray-700 text-xs space-y-1">
              <div className="flex items-start">
                <span className="font-semibold w-16">Objetivo:</span>
                {isEditing ? (
                  <input type="text" name="objetivo" value={editableData.objetivo} onChange={handleInputChange} className="w-full px-1 border rounded-md bg-white" />
                ) : (
                  <span>{editableData.objetivo}</span>
                )}
              </div>
              <div className="flex items-start">
                <span className="font-semibold w-16">KR1:</span>
                {isEditing ? (
                  <input type="text" name="kr1" value={editableData.kr1} onChange={handleInputChange} className="w-full px-1 border rounded-md bg-white" />
                ) : (
                  <span>{editableData.kr1}</span>
                )}
              </div>
              <div className="flex items-start">
                <span className="font-semibold w-16">KR2:</span>
                {isEditing ? (
                  <input type="text" name="kr2" value={editableData.kr2} onChange={handleInputChange} className="w-full px-1 border rounded-md bg-white" />
                ) : (
                  <span>{editableData.kr2}</span>
                )}
              </div>
              <div className="flex items-start">
                <span className="font-semibold w-16">KR3:</span>
                {isEditing ? (
                  <input type="text" name="kr3" value={editableData.kr3} onChange={handleInputChange} className="w-full px-1 border rounded-md bg-white" />
                ) : (
                  <span>{editableData.kr3}</span>
                )}
              </div>
            </div>
          )}
          {showHistory && (
            <div className="mt-4 pt-3 border-t border-blue-200">
              <h5 className="text-xs font-bold text-blue-700 mb-2">Historial de Cambios</h5>
              {fullOkrData.history.length > 0 ? (
                <ul className="space-y-3 text-xs text-gray-600 max-h-40 overflow-y-auto">
                  {fullOkrData.history.slice().reverse().map((entry) => (
                    <li key={entry.timestamp} className="p-2 bg-blue-50/50 rounded-md border border-blue-100">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-blue-800">
                            {new Date(entry.timestamp).toLocaleString('es-CL')}
                          </p>
                          <ul className="list-disc list-inside pl-2 mt-1">
                            <li><span className="font-medium">Objetivo:</span> {entry.data.objetivo}</li>
                            <li><span className="font-medium">KR1:</span> {entry.data.kr1}</li>
                            <li><span className="font-medium">KR2:</span> {entry.data.kr2}</li>
                            <li><span className="font-medium">KR3:</span> {entry.data.kr3}</li>
                          </ul>
                        </div>
                        <button onClick={() => handleDeleteHistoryEntry(entry.timestamp)} className="p-1 rounded-full hover:bg-red-100 transition-colors" disabled={loading}>
                          <FiTrash2 className="text-red-500 hover:text-red-700 text-xs" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-gray-500">No hay historial de cambios.</p>
              )}
            </div>
          )}
        </div>

        {/* Nivel 2: Indicadores Clave (KPIs) - Ancho intermedio */}
        <div className="w-full md:w-5/6 lg:w-3/4 p-3 bg-green-50 border-t-4 border-green-400 rounded-lg shadow-md">
          <div className="flex items-center justify-center mb-2">
            <h4 className="text-sm font-bold text-green-800">Nivel 2: Indicadores Clave (KPIs)</h4>
            <div className="relative ml-2 group">
              <FiHelpCircle className="text-gray-500 cursor-pointer" />
              <div className="absolute bottom-full mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                <strong>Nivel Táctico (KPIs):</strong> Son los Indicadores Clave de Rendimiento que miden la eficiencia de los procesos críticos. Estos KPIs están directamente alineados con los KRs del Nivel 3 y muestran cómo el rendimiento táctico contribuye a los objetivos estratégicos.
                <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
              </div>
            </div>
          </div>
          <ul className="list-disc list-inside text-gray-700 grid grid-cols-1 md:grid-cols-3 gap-x-4 text-xs">
            <li className="text-center flex flex-col"><span className="font-semibold">Tasa de Puntualidad:</span> <KpiValue value={kpiValues.puntualidad} /></li>
            <li className="text-center flex flex-col"><span className="font-semibold">Adherencia de Horas:</span> <KpiValue value={kpiValues.adherencia} /></li>
            <li className="text-center flex flex-col"><span className="font-semibold">Índice de Integridad de Datos (IID):</span> <KpiValue value={kpiValues.integridad} /></li>
          </ul>
        </div>

        {/* Nivel 1: Indicadores de Impacto - Ancho completo */}
        <div className="w-full p-3 bg-yellow-50 border-t-4 border-yellow-400 rounded-lg shadow-md">
          <div className="flex items-center justify-center mb-2">
            <h4 className="text-sm font-bold text-yellow-800">Nivel 1: Indicadores de Impacto</h4>
            <div className="relative ml-2 group">
              <FiHelpCircle className="text-gray-500 cursor-pointer" />
              <div className="absolute bottom-full mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                <strong>Nivel Operativo (Indicadores de Impacto):</strong> Corresponden a las métricas operativas del día a día. Estos datos brutos son la base para calcular los KPIs del Nivel 2. Monitorear este nivel es crucial para detectar problemas y oportunidades de mejora en tiempo real.
                <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
              </div>
            </div>
          </div>
          <ul className="list-disc list-inside text-gray-700 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 text-xs">
            <li><span className="font-semibold">N° Personas:</span> <DataValue value={testJson?.total_trabajadores} /></li>
            <li><span className="font-semibold">N° Personas Atrasadas:</span> <DataValue value={testJson?.total_atrasos_dias} /></li>
            <li><span className="font-semibold">Hora Extras:</span> [Valor]</li>
            <li><span className="font-semibold">Total Marcas Modificadas:</span> <DataValue value={testJson?.modificados} /></li>
            <li>
              <span className="font-semibold">N° Eventos No Pareados:</span> <DataValue value={totalNoPareados} />
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default OkrCascadePlaceholder;
