import React from 'react';
import { FiDownload, FiFileText, FiCalendar, FiFilter } from 'react-icons/fi';

const ReportsView = () => {
    return (
        <main className="p-6 sm:p-8 bg-gray-100 min-h-screen font-sans">
            <header className="mb-8">
                <h1 className="text-3xl font-bold text-gray-800">Generador de Reportes</h1>
                <p className="text-gray-500">Crea y descarga reportes personalizados en formato Excel o PDF.</p>
            </header>

            <div className="bg-white p-8 rounded-xl shadow-md max-w-2xl mx-auto">
                <h2 className="text-xl font-semibold text-gray-800 mb-6 border-b pb-4">Configura tu Reporte</h2>
                
                <form className="space-y-6">
                    {/* Tipo de Reporte */}
                    <div>
                        <label htmlFor="report-type" className="block text-sm font-medium text-gray-700 mb-1">
                            Tipo de Reporte
                        </label>
                        <select id="report-type" className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500">
                            <option>Resumen de Asistencia</option>
                            <option>Detalle de Horas Extra</option>
                            <option>Consolidado por Centro de Costo</option>
                            <option>Registro de Atrasos y Ausencias</option>
                        </select>
                    </div>

                    {/* Rango de Fechas */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Rango de Fechas
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <input type="date" className="w-full p-2 border border-gray-300 rounded-md shadow-sm"/>
                            <input type="date" className="w-full p-2 border border-gray-300 rounded-md shadow-sm"/>
                        </div>
                    </div>

                    {/* Filtros Adicionales */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Filtros Adicionales (Opcional)
                        </label>
                        <select id="filter-cc" className="w-full p-2 border border-gray-300 rounded-md shadow-sm">
                            <option>Todos los Centros de Costo</option>
                            <option>CD BUENAVENTURA</option>
                            <option>PLANTA PRODUCTIVA</option>
                        </select>
                    </div>
                    
                    {/* Formato de Salida */}
                     <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                           Formato de Salida
                        </label>
                        <div className="flex items-center space-x-4">
                            <label className="flex items-center">
                                <input type="radio" name="format" value="excel" className="h-4 w-4 text-blue-600 border-gray-300" defaultChecked/>
                                <span className="ml-2 text-sm text-gray-700">Excel (.xlsx)</span>
                            </label>
                             <label className="flex items-center">
                                <input type="radio" name="format" value="pdf" className="h-4 w-4 text-blue-600 border-gray-300"/>
                                <span className="ml-2 text-sm text-gray-700">PDF (.pdf)</span>
                            </label>
                        </div>
                    </div>


                    {/* Botón de Acción */}
                    <div className="pt-4 border-t">
                        <button type="submit" className="w-full flex items-center justify-center gap-2 p-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-colors">
                            <FiDownload />
                            Generar y Descargar Reporte
                        </button>
                    </div>
                </form>
            </div>
        </main>
    );
};

export default ReportsView;