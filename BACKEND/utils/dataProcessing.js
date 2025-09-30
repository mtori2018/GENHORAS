const toMinutes = (v) => {
    if (v === null || v === undefined || v === "") return null;
    const s = String(v).trim();

    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(s)) {
        const [hh, mm, ss = "0"] = s.split(":").map((n) => parseInt(n, 10) || 0);
        return hh * 60 + mm + (ss ? Math.floor(ss / 60) : 0);
    }

    const n = parseFloat(s.replace(",", "."));
    if (Number.isFinite(n)) {
        if (n > 24) return Math.round(n);
        return Math.round(n * 60);
    }
    return null;
};

const clampNN = (n) => Math.max(0, (Number.isFinite(n) ? n : 0) | 0);

const pick = (obj, keys) => {
    for (const k of keys) {
        const v = obj?.[k];
        if (v !== null && v !== undefined && v !== "") return v;
    }
    return undefined;
};

const getTurnoFromHorario = (horarioProgr) => {
    if (!horarioProgr && horarioProgr !== 0) return null;
    const m = toMinutes(horarioProgr);
    if (m == null) return null;
    return m >= (15 * 60) ? 'vespertino' : 'diurno';
};

const normDia = (v) => {
    const s = String(v || "").trim().toLowerCase();
    const map = {
        "lunes": "Lunes",
        "martes": "Martes",
        "miercoles": "Miércoles",
        "miércoles": "Miércoles",
        "jueves": "Jueves",
        "viernes": "Viernes",
    };
    return map[s] || null;
};

const diaDesdeFecha = (v) => {
    if (!v) return null;
    const d = new Date(v);
    const m = {1: "Lunes", 2: "Martes", 3: "Miércoles", 4: "Jueves", 5: "Viernes"};
    return m[d.getDay()] || null;
};

const processRowWithNulls = (row) => {
    const processedRow = { ...row };

    const numericFields = [
        'HORAS_PROG_TRABAJO', 'TOTAL_HORAS_TRABAJADAS_H_H', 'TOTAL_HE_H_H',
        'HE_SIN_AUTORIZAR_H_H', 'TOTAL_HORAS_PERMANENCIA_H_H', 'PERMANENCIA_ENTRADA_H_H',
        'PERMANENCIA_SALIDA_H_H', 'ATRASO_H_H', 'AUSENCIA_H_H', 'AUSENCIA_COLACION_H_H',
        'TOTAL_AUSENCIA_H_H', 'HE_ENTRADA_H_H', 'HE_SALIDA_H_H', 'MINUTOS_ATRASO',
        'HORAS_REAL_TRABAJO', 'HORAS_REAL_COLACION', 'TOTAL_HORAS_ATRASO',
        'TOTAL_HORAS_AUSENCIA_COLACION', 'TOTAL_HORAS_AUSENCIA', 'TOTAL_HORAS_NO_TRABAJADAS',
        'TOTAL_HORAS_JUSTIFICADAS', 'TOTAL_HORAS_SIN_JUSTIFICAR', 'TOTAL_HORAS_PERMANENCIA',
        'TOTAL_HORAS_AUSENCIA_REAL', 'TOTAL_HORAS_TRABAJADAS_DOM_H_H',
        'CONT_DIA_TRABAJADO', 'CONT_DIA_AUSENCIA', 'CONT_DIA_LICENCIA',
        'DIA_TRABAJADO', 'DIA_INASISTENCIA', 'DIA_CON_ATRASO', 'DIA_CON_AUSENCIA'
    ];

    numericFields.forEach(field => {
        if (processedRow[field] !== null && processedRow[field] !== undefined) {
            if (typeof processedRow[field] === 'string') {
                processedRow[field] = processedRow[field].replace(',', '.');
            }
        }
    });

    const textFields = [
        'HORARIO_REAL_ENTRADA', 'HORARIO_REAL_SALIDA', 'JUSTIFICACION_TIPO',
        'JUSTIFICACION_NOMBRE', 'DIA_SEMANA', 'CODIGO_TURNO', 'DESCRIPCION_TIPO_JORNADA'
    ];

    textFields.forEach(field => {
        if (processedRow[field] !== null && processedRow[field] !== undefined) {
            processedRow[field] = String(processedRow[field]).trim();
        }
    });

    if (processedRow.FECHA_ANALISIS_PLA_FECHA) {
        try {
            if (typeof processedRow.FECHA_ANALISIS_PLA_FECHA === 'string') {
                processedRow.FECHA_ANALISIS_PLA_FECHA = new Date(processedRow.FECHA_ANALISIS_PLA_FECHA).toISOString();
            } else if (processedRow.FECHA_ANALISIS_PLA_FECHA instanceof Date) {
                processedRow.FECHA_ANALISIS_PLA_FECHA = processedRow.FECHA_ANALISIS_PLA_FECHA.toISOString();
            }
        } catch (e) {
            // Mantener valor original si no se puede convertir
        }
    }

    return processedRow;
};

const timeToMinutes = (timeStr) => {
    if (!timeStr || timeStr === null) return null;
    try {
        const timeString = String(timeStr).trim();
        if (timeString.includes(':')) {
            const [hours, minutes] = timeString.split(':').map(Number);
            return (hours * 60) + minutes;
        }
        return null;
    } catch (e) {
        return null;
    }
};

const minutesToTime = (minutes) => {
    if (minutes === null || minutes === undefined) return null;
    const hours = Math.floor(Math.abs(minutes) / 60);
    const mins = Math.abs(minutes) % 60;
    const sign = minutes < 0 ? '-' : '';
    return `${sign}${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

module.exports = {
    toMinutes,
    clampNN,
    pick,
    getTurnoFromHorario,
    normDia,
    diaDesdeFecha,
    processRowWithNulls,
    timeToMinutes,
    minutesToTime
};