import { useState } from "react";
import SelectorMes from "./SelectorMes";
import { DIAS_CORTOS, formatoFechaISO, isoDesdePartes, semanasDelMes } from "./utils/fechas";
import { colorChipAusencia, etiquetaAusencia } from "./utils/ausenciasColor";
import { formatoHoras, horasEmpleadoEnRango } from "./utils/horas";

function ResumenTab({ empleados, turnos, ausencias }) {
  const [empleadoId, setEmpleadoId] = useState("");
  const [mes, setMes] = useState(new Date().getMonth()); // 0-11
  const [anio, setAnio] = useState(new Date().getFullYear());

  const empleado = empleados.find((e) => e.id === empleadoId);
  const semanas = semanasDelMes(anio, mes);
  const hoyISO = formatoFechaISO(new Date());
  const desdeISO = isoDesdePartes(anio, mes, 1);
  const hastaISO = isoDesdePartes(anio, mes, new Date(anio, mes + 1, 0).getDate());
  const horasMes = empleado ? horasEmpleadoEnRango(empleado, turnos, ausencias, desdeISO, hastaISO) : 0;
  const diasTrabajados = empleado
    ? new Set(turnos.filter((t) => t.empleadoId === empleadoId && t.fecha >= desdeISO && t.fecha <= hastaISO).map((t) => t.fecha)).size
    : 0;

  return (
    <section className="app-tab">
      <h2>Resumen mensual</h2>

      <div className="panel">
        <div className="form-row">
          <label className="field">
            Empleado
            <select value={empleadoId} onChange={(e) => setEmpleadoId(e.target.value)}>
              <option value="">Selecciona…</option>
              {empleados.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.nombre}
                </option>
              ))}
            </select>
          </label>
          <div className="field">
            Mes
            <SelectorMes
              mes={mes}
              anio={anio}
              onCambiar={(m, a) => {
                setMes(m);
                setAnio(a);
              }}
            />
          </div>
          <button type="button" onClick={() => window.print()} className="btn btn-primary" style={{ marginLeft: "auto" }}>
            Imprimir / PDF
          </button>
        </div>
      </div>

      {empleado ? (
        <div className="row" style={{ marginBottom: 12 }}>
          <span className="chip">
            Horas del mes: <b>{formatoHoras(horasMes)} h</b>
          </span>
          <span className="chip">
            Días con turno: <b>{diasTrabajados}</b>
          </span>
          <span className="muted">(las horas incluyen los días de vacaciones)</span>
        </div>
      ) : (
        <p className="muted">Elige un empleado para ver su mes.</p>
      )}

      <div className="table-wrapper">
        <table className="calendario calendario--alto">
          <thead>
            <tr>
              {DIAS_CORTOS.map((d) => (
                <th key={d}>{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {semanas.map((fila, i) => (
              <tr key={i}>
                {fila.map((dia, j) => {
                  if (!dia) return <td key={j} className="cal-vacio" />;
                  const fechaISO = isoDesdePartes(anio, mes, dia);
                  const turnosDia = empleado
                    ? turnos.filter((t) => t.empleadoId === empleadoId && t.fecha === fechaISO)
                    : [];
                  const ausenciasDia = empleado
                    ? ausencias.filter((a) => a.empleadoId === empleadoId && a.fecha === fechaISO)
                    : [];
                  return (
                    <td key={j} className={fechaISO === hoyISO ? "cal-hoy" : ""}>
                      <span className="cal-num">{dia}</span>
                      {turnosDia.map((t) => (
                        <span key={t.id} className="cal-chip" style={{ background: "var(--turno)" }}>
                          {t.inicio}–{t.fin}
                        </span>
                      ))}
                      {ausenciasDia.map((a) => (
                        <span key={a.id} className="cal-chip" style={{ background: colorChipAusencia(a.tipo) }}>
                          {etiquetaAusencia(a.tipo)}
                        </span>
                      ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default ResumenTab;
