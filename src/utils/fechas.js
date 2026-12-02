// Utilidades de fechas. Trabajamos con fechas locales y cadenas "YYYY-MM-DD"
// para no depender de la zona horaria (new Date("YYYY-MM-DD") se interpreta en UTC).

export function formatoFechaISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isoDesdePartes(anio, mes0, dia) {
  return `${anio}-${String(mes0 + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

export function parseISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Lunes de la semana de `fecha` (Date local a las 00:00). */
export function lunesDeSemana(fecha) {
  const d = new Date(fecha);
  d.setHours(0, 0, 0, 0);
  const dia = d.getDay(); // 0 = domingo
  d.setDate(d.getDate() + (dia === 0 ? -6 : 1 - dia));
  return d;
}

/** Comparación por texto: válida porque "YYYY-MM-DD" ordena igual que las fechas. */
export function enRango(iso, desdeISO, hastaISO) {
  return iso >= desdeISO && iso <= hastaISO;
}

export function getISOWeekNumber(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

export const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export const DIAS_CORTOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

/** Semanas del mes (lunes a domingo) con el número de día o null en los huecos. */
export function semanasDelMes(anio, mes0) {
  const numDias = new Date(anio, mes0 + 1, 0).getDate();
  const offset = (new Date(anio, mes0, 1).getDay() + 6) % 7; // 0 = lunes
  const semanas = [];
  let dia = 1 - offset;
  while (dia <= numDias) {
    semanas.push(Array.from({ length: 7 }, (_, i) => (dia + i >= 1 && dia + i <= numDias ? dia + i : null)));
    dia += 7;
  }
  return semanas;
}

/** Fechas ISO entre dos fechas (incluidas), opcionalmente sin fines de semana ni festivos. */
export function fechasEnRango(desdeISO, hastaISO, { saltarFinDeSemana = false, festivos = [] } = {}) {
  if (!desdeISO || !hastaISO || hastaISO < desdeISO) return [];
  const res = [];
  const d = parseISO(desdeISO);
  const fin = parseISO(hastaISO);
  while (d <= fin && res.length < 400) {
    const iso = formatoFechaISO(d);
    const dia = d.getDay();
    const esFinde = dia === 0 || dia === 6;
    if (!(saltarFinDeSemana && esFinde) && !festivos.includes(iso)) res.push(iso);
    d.setDate(d.getDate() + 1);
  }
  return res;
}
