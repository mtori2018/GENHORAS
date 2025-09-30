import React from 'react';
import { FiX } from 'react-icons/fi';

const PermisosDetalleModal = ({ isOpen, onClose, title, data, columns, isLoading, error, summaryData }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4 sm:p-6 md:p-8">
      <div className="bg-gray-50 rounded-2xl shadow-2xl w-full h-full flex flex-col">
        <header className="flex justify-between items-center p-5 border-b border-gray-200 bg-white rounded-t-2xl">
          <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-gray-500 hover:bg-gray-200 hover:text-gray-800 transition-colors"
            aria-label="Cerrar modal"
          >
            <FiX size={24} />
          </button>
        </header>

        <main className="p-6 overflow-y-auto flex-grow">
          {isLoading && <div className="flex justify-center items-center h-full"><p className="text-lg text-gray-600">Cargando datos...</p></div>}
          {error && <div className="flex justify-center items-center h-full"><p className="text-lg text-red-600 bg-red-100 p-4 rounded-md">Error: {error}</p></div>}
          
          {!isLoading && !error && data && (
            <>
              {summaryData && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  {summaryData.map(item => (
                    <div key={item.label} className="bg-white p-4 rounded-lg shadow">
                      <p className="text-sm text-gray-500">{item.label}</p>
                      <p className="text-2xl font-bold text-blue-600">{item.value}</p>
                    </div>
                  ))}
                </div>
              )}
              <div className="overflow-auto h-[calc(100vh-220px)] bg-white rounded-lg shadow">
                <table className="w-full text-sm text-left text-gray-600">
                  <thead className="text-xs text-gray-700 uppercase bg-gray-100 sticky top-0">
                    <tr>
                      {columns.map((col) => (
                        <th key={col.key} className="px-4 py-3 font-semibold">
                          {col.header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.length > 0 ? (
                      data.map((row, rowIndex) => (
                        <tr key={rowIndex} className="hover:bg-gray-50 transition-colors">
                          {columns.map((col) => (
                            <td key={`${col.key}-${rowIndex}`} className="px-4 py-3 whitespace-nowrap">
                              {row[col.key] || '-'}
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={columns.length} className="text-center py-8 text-gray-500">
                          No se encontraron registros para los filtros seleccionados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default PermisosDetalleModal;