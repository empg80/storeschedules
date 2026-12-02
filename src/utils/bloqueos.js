import { parseISO } from "./fechas";
import { horaToMinutos } from "./horas";

export const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

/** Día de la semana de una fecha ISO con lunes = 0. */
export const diaSemanaISO = (fechaISO) => (parseISO(fechaISO).getDay() + 6) % 7;

/**
 * Bloqueos (horas en las que un colaborador no está disponible) que aplican a un día.
 * Un bloqueo es { id, empleadoId, tipo: "semanal" | "fecha", diaSemana (0 = lunes), fecha,
 * inicio, fin, motivo }. Todo el día = 00:00–24:00.
 */
export function bloqueosDelDia(bloqueos, empleadoId, fechaISO) {
  const dia = diaSemanaISO(fechaISO);
  return bloqueos.filter(
    (b) =>
      b.empleadoId === empleadoId &&
      ((b.tipo === "semanal" && b.diaSemana === dia) || (b.tipo === "fecha" && b.fecha === fechaISO))
  );
}

/** Bloqueo que choca con un turno, o null. */
export function bloqueoQueChoca(turno, bloqueos) {
  const ini = horaToMinutos(turno.inicio);
  const fin = horaToMinutos(turno.fin);
  return (
    bloqueosDelDia(bloqueos, turno.empleadoId, turno.fecha).find(
      (b) => ini < horaToMinutos(b.fin) && fin > horaToMinutos(b.inicio)
    ) || null
  );
}

export const esTodoElDia = (b) => b.inicio === "00:00" && b.fin === "24:00";

export function textoBloqueo(b) {
  const cuando = b.tipo === "semanal" ? `Cada ${DIAS_SEMANA[b.diaSemana].toLowerCase()}` : parseISO(b.fecha).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const horas = esTodoElDia(b) ? "todo el día" : `${b.inicio}–${b.fin}`;
  return `${cuando}, ${horas}${b.motivo ? ` (${b.motivo})` : ""}`;
}
