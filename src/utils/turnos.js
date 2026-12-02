import { formatoFechaISO, parseISO } from "./fechas";
import { horaToMinutos } from "./horas";
import { bloqueoQueChoca } from "./bloqueos";

/** Plantillas por defecto. Cada una tiene 1 o 2 tramos (jornada partida). */
export const PLANTILLAS_POR_DEFECTO = [
  { id: "manana", nombre: "Mañana", tramos: [{ inicio: "10:00", fin: "14:00" }] },
  { id: "tarde", nombre: "Tarde", tramos: [{ inicio: "17:00", fin: "21:00" }] },
  {
    id: "partida",
    nombre: "Partida",
    tramos: [
      { inicio: "10:00", fin: "14:00" },
      { inicio: "17:00", fin: "21:00" },
    ],
  },
];

export const textoTramos = (plantilla) => plantilla.tramos.map((t) => `${t.inicio}–${t.fin}`).join(" / ");

const solapan = (a, b) =>
  horaToMinutos(a.inicio) < horaToMinutos(b.fin) && horaToMinutos(a.fin) > horaToMinutos(b.inicio);

/**
 * Comprueba si se puede añadir un turno. Devuelve null si es válido o un código de error:
 * "HORAS" | "FESTIVO" | "AUSENCIA" | "BLOQUEO" | "SOLAPE".
 */
export function validarTurno(turno, { turnos, ausencias, festivos, bloqueos = [] }) {
  if (horaToMinutos(turno.fin) <= horaToMinutos(turno.inicio)) return "HORAS";
  if (festivos.includes(turno.fecha)) return "FESTIVO";
  if (ausencias.some((a) => a.empleadoId === turno.empleadoId && a.fecha === turno.fecha)) return "AUSENCIA";
  if (bloqueoQueChoca(turno, bloqueos)) return "BLOQUEO";
  const mismos = turnos.filter((t) => t.empleadoId === turno.empleadoId && t.fecha === turno.fecha);
  if (mismos.some((t) => solapan(t, turno))) return "SOLAPE";
  return null;
}

export const MENSAJES_ERROR = {
  HORAS: "La hora de fin debe ser posterior al inicio.",
  FESTIVO: "Este día es festivo. No se pueden añadir turnos.",
  AUSENCIA: "Este empleado tiene vacaciones/permiso/ausencia este día. No se pueden añadir turnos.",
  BLOQUEO: "El colaborador tiene esas horas bloqueadas (no disponible).",
  SOLAPE: "Este turno se solapa con otro del mismo empleado ese día.",
};

/**
 * Copia los turnos de la semana que empieza en `desdeLunesISO` a la que empieza en `haciaLunesISO`
 * (mismo día de la semana). Salta festivos, ausencias, horas bloqueadas y solapes con turnos ya existentes.
 * Devuelve { nuevos, saltados } donde saltados es [{ turno, motivo }].
 */
export function copiarSemana({ turnos, ausencias, festivos, empleados, bloqueos = [] }, desdeLunesISO, haciaLunesISO) {
  const desde = parseISO(desdeLunesISO);
  const hacia = parseISO(haciaLunesISO);
  const idsEmpleados = new Set(empleados.map((e) => e.id));
  const fechasOrigen = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(desde);
    d.setDate(desde.getDate() + i);
    return formatoFechaISO(d);
  });

  const nuevos = [];
  const saltados = [];
  const acumulado = [...turnos];

  for (const t of turnos) {
    const idx = fechasOrigen.indexOf(t.fecha);
    if (idx === -1 || !idsEmpleados.has(t.empleadoId)) continue;
    const d = new Date(hacia);
    d.setDate(hacia.getDate() + idx);
    const nuevo = { id: crypto.randomUUID(), empleadoId: t.empleadoId, fecha: formatoFechaISO(d), inicio: t.inicio, fin: t.fin };
    const error = validarTurno(nuevo, { turnos: acumulado, ausencias, festivos, bloqueos });
    if (error) {
      saltados.push({ turno: nuevo, motivo: error });
    } else {
      nuevos.push(nuevo);
      acumulado.push(nuevo);
    }
  }
  return { nuevos, saltados };
}
