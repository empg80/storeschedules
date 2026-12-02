import { enRango } from "./fechas";

// Días laborables que se usan para repartir la base semanal en horas/día
// (p. ej. un día de vacaciones de alguien con 40 h/semana cuenta 8 h).
export const DIAS_LABORABLES_SEMANA = 5;

export function horaToMinutos(h) {
  const [hh, mm] = h.split(":").map(Number);
  return hh * 60 + mm;
}

export function duracionTurnoHoras(turno) {
  return Math.max(0, (horaToMinutos(turno.fin) - horaToMinutos(turno.inicio)) / 60);
}

/** Convierte "17,5", "17.5" o 17.5 en número. Devuelve null si está vacío o no es válido. */
export function parseHoras(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  const n = Number(String(valor).replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** 17.5 -> "17,5"; 40 -> "40" */
export function formatoHoras(n) {
  if (n === null || n === undefined || n === "") return "";
  return Number(n).toLocaleString("es-ES", { maximumFractionDigits: 2 });
}

export function horasDiaEmpleado(emp) {
  const base = parseHoras(emp.baseHoraria);
  return base ? base / DIAS_LABORABLES_SEMANA : 0;
}

/** Horas trabajadas + vacaciones de un empleado entre dos fechas ISO (incluidas). */
export function horasEmpleadoEnRango(emp, turnos, ausencias, desdeISO, hastaISO) {
  const horasTurnos = turnos
    .filter((t) => t.empleadoId === emp.id && enRango(t.fecha, desdeISO, hastaISO))
    .reduce((total, t) => total + duracionTurnoHoras(t), 0);

  const diasVacaciones = ausencias.filter(
    (a) => a.empleadoId === emp.id && a.tipo === "VACACIONES" && enRango(a.fecha, desdeISO, hastaISO)
  ).length;

  return horasTurnos + diasVacaciones * horasDiaEmpleado(emp);
}
