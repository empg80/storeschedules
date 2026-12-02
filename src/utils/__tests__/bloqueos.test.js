import { describe, expect, it } from "vitest";
import { bloqueoQueChoca, bloqueosDelDia, diaSemanaISO, textoBloqueo } from "../bloqueos";
import { copiarSemana, validarTurno } from "../turnos";

const bloqueos = [
  { id: "b1", empleadoId: "e1", tipo: "semanal", diaSemana: 1, inicio: "09:00", fin: "14:00", motivo: "Clases" }, // martes
  { id: "b2", empleadoId: "e1", tipo: "fecha", fecha: "2026-12-04", inicio: "00:00", fin: "24:00" }, // viernes, todo el día
];

describe("bloqueos", () => {
  it("lunes = 0", () => {
    expect(diaSemanaISO("2026-11-30")).toBe(0);
    expect(diaSemanaISO("2026-12-06")).toBe(6);
  });
  it("aplica los semanales y los de fecha concreta", () => {
    expect(bloqueosDelDia(bloqueos, "e1", "2026-12-01").map((b) => b.id)).toEqual(["b1"]);
    expect(bloqueosDelDia(bloqueos, "e1", "2026-12-08").map((b) => b.id)).toEqual(["b1"]);
    expect(bloqueosDelDia(bloqueos, "e1", "2026-12-04").map((b) => b.id)).toEqual(["b2"]);
    expect(bloqueosDelDia(bloqueos, "e2", "2026-12-01")).toEqual([]);
  });
  it("detecta choques solo si se solapan las horas", () => {
    expect(bloqueoQueChoca({ empleadoId: "e1", fecha: "2026-12-01", inicio: "13:00", fin: "17:00" }, bloqueos)?.id).toBe("b1");
    expect(bloqueoQueChoca({ empleadoId: "e1", fecha: "2026-12-01", inicio: "14:00", fin: "18:00" }, bloqueos)).toBeNull();
  });
  it("validarTurno devuelve BLOQUEO", () => {
    const ctx = { turnos: [], ausencias: [], festivos: [], bloqueos };
    expect(validarTurno({ empleadoId: "e1", fecha: "2026-12-04", inicio: "17:00", fin: "21:00" }, ctx)).toBe("BLOQUEO");
  });
  it("copiar semana salta las horas bloqueadas", () => {
    const turnos = [{ id: "t", empleadoId: "e1", fecha: "2026-11-24", inicio: "10:00", fin: "14:00" }]; // martes
    const { nuevos, saltados } = copiarSemana(
      { turnos, ausencias: [], festivos: [], empleados: [{ id: "e1" }], bloqueos },
      "2026-11-23",
      "2026-11-30"
    );
    expect(nuevos).toEqual([]);
    expect(saltados[0].motivo).toBe("BLOQUEO");
  });
  it("describe el bloqueo", () => {
    expect(textoBloqueo(bloqueos[0])).toBe("Cada martes, 09:00–14:00 (Clases)");
    expect(textoBloqueo(bloqueos[1])).toContain("todo el día");
  });
});
