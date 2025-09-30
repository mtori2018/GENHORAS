// src/GraficosView/utils/DateFiltersPanel.jsx
import { FiCalendar } from 'react-icons/fi';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format, parseISO } from 'date-fns';

export default function DateFiltersPanel({ filters, onChange }) {
  const handleDateChange = (date, name) => {
    const formattedDate = date ? format(date, 'yyyy-MM-dd') : '';
    onChange({ target: { name, value: formattedDate } });
  };

  const parseDate = (dateString) => {
    if (!dateString) return null;
    // Extraer solo la parte de la fecha (yyyy-MM-dd)
    const dateOnly = dateString.split(',')[0].split('T')[0];
    return parseISO(dateOnly);
  };

  return (
    <div className="p-0">
      <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-6 flex items-center gap-2">
        <FiCalendar /> Filtros de Fecha
      </h3>

      {/* Fecha Inicio */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-rosen-gray-700 mb-2">Fecha Inicio</label>
        <DatePicker
          selected={parseDate(filters?.fechaInicio)}
          onChange={(date) => handleDateChange(date, 'fechaInicio')}
          dateFormat="dd-MM-yyyy"
          className="input-rosen w-full text-sm"
          placeholderText="dd-mm-aaaa"
        />
      </div>

      {/* Fecha Fin */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-rosen-gray-700 mb-2">Fecha Fin</label>
        <DatePicker
          selected={parseDate(filters?.fechaFin)}
          onChange={(date) => handleDateChange(date, 'fechaFin')}
          dateFormat="dd-MM-yyyy"
          className="input-rosen w-full text-sm"
          placeholderText="dd-mm-aaaa"
        />
      </div>
    </div>
  );
}
