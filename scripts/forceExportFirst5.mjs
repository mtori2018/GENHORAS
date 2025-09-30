import fs from 'fs';
import path from 'path';
import { parse as csvParse } from 'csv-parse/sync';
import { computeDetailForWorkers } from '../FRONTEND/src/VistaGeneral/utils/impactoAtraso.js';

const csvPath = path.resolve(process.cwd(), 'impacto_entradas_salidas_reales.csv');
const outDir = path.resolve(process.cwd(), 'exports');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'materias_primas_impacto.csv');

const text = fs.readFileSync(csvPath, 'utf8');
const rows = csvParse(text, { columns: true, skip_empty_lines: true });

// If there's a Negocio column, filter rows for Materias primas
const negocioKeys = ['Negocio','negocio','NEGOCIO','Area','area','AREA','DEPARTAMENTO','departamento'];
const rowsMp = rows.filter(r => {
  for (const k of negocioKeys) {
    const v = r[k];
    if (!v) continue;
    if (typeof v === 'string' && /materias\s*primas/i.test(v)) return true;
  }
  return false;
});

const rowsToUse = rowsMp.length ? rowsMp : rows;

// Take first 5 distinct workers from the file
const first5Ids = [];
for (const r of rowsToUse) {
  const id = r.workerId || r.RUT || r.rut || r.id || r.workerid || r.WorkerId;
  if (!id) continue;
  if (!first5Ids.includes(id)) first5Ids.push(id);
  if (first5Ids.length >= 5) break;
}

if (first5Ids.length === 0) {
  process.exit(1);
}

// Filter rows to only those workers
const filtered = rows.filter(r => first5Ids.includes(r.workerId || r.RUT || r.rut || r.id || r.workerid || r.WorkerId));

// Use computeDetailForWorkers to compute
const detail = computeDetailForWorkers(filtered);

// CSV header
const header = ['workerId','workerName','fecha','dia','minIn','minInRaw','maxOut','maxOutRaw','turno','atrasoMin','beforeRefMin','afterRefMin','atrasoMinV','beforeRefMinV','afterRefMinV'];
const lines = [header.join(',')];
for (const r of detail) {
  const vals = header.map(h => {
    const v = r[h] ?? '';
    // escape double quotes
    const s = String(v).replace(/"/g, '""');
    return `"${s}"`;
  });
  lines.push(vals.join(','));
}
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
