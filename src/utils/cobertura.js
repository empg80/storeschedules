import { horaToMinutos } from "./horas";

const PASO = 30; // minutos

const aHora = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/**
 * Cobertura de un día en tramos de 30 min dentro del horario de apertura.
 * Devuelve [{ inicio, fin, personas }] y los huecos por debajo del mínimo agrupados.
 * Un empleado cuenta en un tramo si su turno cubre el tramo entero.
 */
export function calcularCobertura(turnosDia, { apertura, cierre, minimo }) {
  const ini = horaToMinutos(apertura);
  const fin = horaToMinutos(cierre);
  if (!(fin > ini)) return { tramos: [], huecos: [] };

  const tramos = [];
  for (let m = ini; m < fin; m += PASO) {
    const hasta = Math.min(m + PASO, fin);
    const personas = new Set(
      turnosDia
        .filter((t) => horaToMinutos(t.inicio) <= m && horaToMinutos(t.fin) >= hasta)
        .map((t) => t.empleadoId)
    ).size;
    tramos.push({ inicio: aHora(m), fin: aHora(hasta), personas, desde: m, hasta });
  }

  // Agrupar tramos consecutivos por debajo del mínimo
  const huecos = [];
  for (const t of tramos) {
    if (t.personas >= minimo) continue;
    const ultimo = huecos[huecos.length - 1];
    if (ultimo && ultimo.hastaMin === t.desde && ultimo.personas === t.personas) {
      ultimo.fin = t.fin;
      ultimo.hastaMin = t.hasta;
    } else {
      huecos.push({ inicio: t.inicio, fin: t.fin, personas: t.personas, hastaMin: t.hasta });
    }
  }
  return { tramos, huecos: huecos.map((h) => ({ inicio: h.inicio, fin: h.fin, personas: h.personas })) };
}
