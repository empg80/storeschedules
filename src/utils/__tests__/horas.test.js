import { describe, expect, it } from "vitest";
import { formatoHoras, horasDiaEmpleado, horasEmpleadoEnRango, parseHoras } from "../horas";
import { enRango, lunesDeSemana, formatoFechaISO } from "../fechas";
import { migrarAusencias } from "../ausenciasColor";

const ana = { id: "e1", nombre: "Ana", baseHoraria: 40 };
const turnos = [
  { id: "t1", empleadoId: "e1", fecha: "2026-12-01", inicio: "10:00", fin: "14:00" },
  { id: "t2", empleadoId: "e1", fecha: "2026-12-02", inicio: "17:00", fin: "21:30" },
  { id: "t3", empleadoId: "e2", fecha: "2026-12-02", inicio: "10:00", fin: "14:00" },
];
const ausencias = [{ id: "a1", empleadoId: "e1", fecha: "2026-11-30", tipo: "VACACIONES" }];

describe("horas", () => {
  it("acepta medias horas con coma o punto", () => {
    expect(parseHoras("17,5")).toBe(17.5);
    expect(parseHoras("17.5")).toBe(17.5);
    expect(parseHoras("")).toBeNull();
    expect(parseHoras("abc")).toBeNull();
    expect(formatoHoras(17.5)).toBe("17,5");
  });

  it("un día de vacaciones cuenta base/5", () => {
    expect(horasDiaEmpleado(ana)).toBe(8);
    expect(horasDiaEmpleado({ baseHoraria: 17.5 })).toBe(3.5);
  });

  it("suma turnos y vacaciones de la semana (bug corregido)", () => {
    // 8 h de vacaciones el lunes + 4 h + 4,5 h de turnos
    expect(horasEmpleadoEnRango(ana, turnos, ausencias, "2026-11-30", "2026-12-06")).toBe(16.5);
  });

  it("no cuenta turnos de otros empleados ni fuera de rango", () => {
    expect(horasEmpleadoEnRango(ana, turnos, ausencias, "2026-12-02", "2026-12-02")).toBe(4.5);
  });
});

describe("fechas y migración", () => {
  it("compara fechas ISO por texto", () => {
    expect(enRango("2026-12-06", "2026-11-30", "2026-12-06")).toBe(true);
    expect(enRango("2026-12-07", "2026-11-30", "2026-12-06")).toBe(false);
  });

  it("calcula el lunes de la semana (también en domingo)", () => {
    expect(formatoFechaISO(lunesDeSemana(new Date(2026, 11, 6)))).toBe("2026-11-30");
    expect(formatoFechaISO(lunesDeSemana(new Date(2026, 11, 2)))).toBe("2026-11-30");
  });

  it("convierte BAJA_MEDICA en AUSENCIA_JUSTIFICADA", () => {
    expect(migrarAusencias([{ tipo: "BAJA_MEDICA" }])[0].tipo).toBe("AUSENCIA_JUSTIFICADA");
  });
});

import { semanasDelMes } from "../fechas";
describe("semanasDelMes", () => {
  it("diciembre 2026 empieza en martes y tiene 5 semanas", () => {
    const s = semanasDelMes(2026, 11);
    expect(s[0]).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(s.length).toBe(5);
    expect(s[4]).toEqual([28, 29, 30, 31, null, null, null]);
  });
  it("febrero 2027 empieza en lunes", () => {
    expect(semanasDelMes(2027, 1)[0][0]).toBe(1);
  });
});
