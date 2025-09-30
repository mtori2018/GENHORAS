import React from 'react';

// Helper function to calculate duration and format it.
// It's defined here to be self-contained.
const calculateHours = (startStr, endStr) => {
  const parseTimeToMinutes = (timeStr) => {
    if (typeof timeStr !== 'string') return null;
    const trimmedTime = timeStr.trim();
    const match = trimmedTime.match(/^(\d{2}):(\d{2})(?::\d{2})?$/);
    if (!match) return null;
    const hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    return hours * 60 + minutes;
  };

  const startMinutes = parseTimeToMinutes(startStr);
  const endMinutes = parseTimeToMinutes(endStr);

  if (startMinutes === null || endMinutes === null) {
    return 'N/A';
  }

  let duration = endMinutes - startMinutes;
  if (duration < 0) {
    duration += 24 * 60; // Handle overnight shifts
  }

  return `${(duration / 60).toFixed(1)} hrs`;
};


export default function DetailsModal({ show, onClose, data }) {
  if (!show) {
    return null;
  }

  // Calculate totals for the footer
  const totals = (data || []).reduce((acc, row) => {
    const parseTimeToMinutes = (timeStr) => {
      if (typeof timeStr !== 'string') return null;
      const trimmedTime = timeStr.trim();
      const match = trimmedTime.match(/^(\d{2}):(\d{2})(?::\d{2})?$/);
      if (!match) return null;
      const hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      return hours * 60 + minutes;
    };

    const startProg = parseTimeToMinutes(row.horario_progr_entrada);
    const endProg = parseTimeToMinutes(row.horario_progr_salida);
    if (startProg !== null && endProg !== null) {
      let duration = endProg - startProg;
      if (duration < 0) duration += 24 * 60;
      acc.progMinutes += duration;
    }

    const startReal = parseTimeToMinutes(row.horario_real_entrada);
    const endReal = parseTimeToMinutes(row.horario_real_salida);
    if (startReal !== null && endReal !== null) {
      let duration = endReal - startReal;
      if (duration < 0) duration += 24 * 60;
      acc.realMinutes += duration;
    }

    return acc;
  }, { progMinutes: 0, realMinutes: 0 });

  const totalProgHours = (totals.progMinutes / 60).toFixed(1);
  const totalRealHours = (totals.realMinutes / 60).toFixed(1);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">Registros Detallados</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800 text-2xl font-bold"
          >
            &times;
          </button>
        </div>
        <div className="overflow-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">RUT</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Entrada Prog.</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Salida Prog.</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hrs Prog.</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Entrada Real</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Salida Real</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hrs Real.</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {data && data.map((row, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">{row.nombre}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{row.rut}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{row.horario_progr_entrada}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{row.horario_progr_salida}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-gray-800">{calculateHours(row.horario_progr_entrada, row.horario_progr_salida)}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{row.horario_real_entrada}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{row.horario_real_salida}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-gray-800">{calculateHours(row.horario_real_entrada, row.horario_real_salida)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-100">
              <tr>
                <td colSpan="4" className="px-4 py-3 text-right text-sm font-bold text-gray-800">Total:</td>
                <td className="px-4 py-3 text-left text-sm font-bold text-gray-900">{totalProgHours} hrs</td>
                <td colSpan="2"></td>
                <td className="px-4 py-3 text-left text-sm font-bold text-gray-900">{totalRealHours} hrs</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
