// src/features/puntualidad/selectors/getMarcasAlteradas.js
export function getMarcasAlteradas(jornadas = []) {
  const porTrabajador = new Map();

  for (const j of jornadas) {
    if (!j || !j.userId) continue;
    if (!porTrabajador.has(j.userId)) {
      porTrabajador.set(j.userId, {
        userId: j.userId,
        nombre: j.nombre || j.nombreCompleto || j.userName || `ID ${j.userId}`,
        soloSalida: 0,
        soloEntrada: 0,
      });
    }
    const acc = porTrabajador.get(j.userId);
    if (j.estado_dia === 'SOLO_SALIDA') acc.soloSalida += 1;
    if (j.estado_dia === 'SOLO_ENTRADA') acc.soloEntrada += 1;
  }

  const arr = [...porTrabajador.values()];
  const topSoloSalida = arr
    .filter(x => x.soloSalida > 0)
    .sort((a, b) => b.soloSalida - a.soloSalida)
    .map(x => ({ nombre: x.nombre, conteo: x.soloSalida }));

  const topSoloEntrada = arr
    .filter(x => x.soloEntrada > 0)
    .sort((a, b) => b.soloEntrada - a.soloEntrada)
    .map(x => ({ nombre: x.nombre, conteo: x.soloEntrada }));

  return {
    totalSoloSalida: topSoloSalida.reduce((s, x) => s + x.conteo, 0),
    totalSoloEntrada: topSoloEntrada.reduce((s, x) => s + x.conteo, 0),
    topSoloSalida,
    topSoloEntrada,
  };
}
