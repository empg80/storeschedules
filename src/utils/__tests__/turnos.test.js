import { describe, expect, it } from "vitest";
import { copiarSemana, validarTurno } from "../turnos";
import { horasDiaEmpleado } from "../horas";

const empleados = [{ id: "e1", nombre: "Ana" }, { id: "e2", nombre: "Luis" }];
const turnos = [
  { id: "t1", empleadoId: "e1", fecha: "2026-11-30", inicio: "10:00", fin: "14:00" }, // lunes
  { id: "t2", empleadoId: "e1", fecha: "2026-12-01", inicio: "17:00", fin: "21:00" }, // martes
  { id: "t3", empleadoId: "e2", fecha: "2026-12-02", inicio: "10:00", fin: "14:00" }, // miércoles
  { id: "t4", empleadoId: "e2", fecha: "2026-12-09", inicio: "12:00", fin: "15:00" }, // ya existe en la semana destino
];

describe("validarTurno", () => {
  const ctx = { turnos, ausencias: [], festivos: ["2026-12-08"] };
  it("detecta horas al revés, festivos y solapes", () => {
    expect(validarTurno({ empleadoId: "e1", fecha: "2026-12-03", inicio: "14:00", fin: "10:00" }, ctx)).toBe("HORAS");
    expect(validarTurno({ empleadoId: "e1", fecha: "2026-12-08", inicio: "10:00", fin: "14:00" }, ctx)).toBe("FESTIVO");
    expect(validarTurno({ empleadoId: "e1", fecha: "2026-11-30", inicio: "13:00", fin: "15:00" }, ctx)).toBe("SOLAPE");
    expect(validarTurno({ empleadoId: "e1", fecha: "2026-11-30", inicio: "14:00", fin: "15:00" }, ctx)).toBeNull();
  });
});

describe("copiarSemana", () => {
  it("copia al mismo día de la semana siguiente saltando festivos, ausencias y solapes", () => {
    const ausencias = [{ empleadoId: "e1", fecha: "2026-12-07", tipo: "VACACIONES" }]; // lunes destino
    const festivos = [];
    const { nuevos, saltados } = copiarSemana({ turnos, ausencias, festivos, empleados }, "2026-11-30", "2026-12-07");
    expect(nuevos.map((t) => `${t.empleadoId} ${t.fecha} ${t.inicio}`)).toEqual(["e1 2026-12-08 17:00"]);
    // lunes con vacaciones y miércoles que se solapa con un turno ya existente (12:00–15:00)
    expect(saltados.map((s) => s.motivo)).toEqual(["AUSENCIA", "SOLAPE"]);
  });

  it("no copia turnos de empleados borrados", () => {
    const { nuevos } = copiarSemana({ turnos, ausencias: [], festivos: [], empleados: [empleados[1]] }, "2026-11-30", "2026-12-07");
    expect(nuevos.every((t) => t.empleadoId === "e2")).toBe(true);
  });
});

describe("días por semana", () => {
  it("reparte la base entre los días que trabaja", () => {
    expect(horasDiaEmpleado({ baseHoraria: 20, diasSemana: 4 })).toBe(5);
    expect(horasDiaEmpleado({ baseHoraria: 20 })).toBe(4);
  });
});
