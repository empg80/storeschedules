import { useState } from "react";
import SelectorMes from "./SelectorMes";
import { DIAS_CORTOS, isoDesdePartes, semanasDelMes } from "./utils/fechas";
import { TIPOS_AUSENCIA, colorChipAusencia, colorFondoAusencia, etiquetaAusencia } from "./utils/ausenciasColor";

function AusenciasTab({ empleados, ausencias, setAusencias }) {
  const [empleadoId, setEmpleadoId] = useState("");
  const [mes, setMes] = useState(new Date().getMonth());
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [tipo, setTipo] = useState("VACACIONES");

  // Clic en un día: si no hay ausencia se crea; si es del mismo tipo se quita;
  // si es de otro tipo se cambia al tipo seleccionado.
  function toggleAusencia(fechaISO) {
    if (!empleadoId) return;
    setAusencias((prev) => {
      const existente = prev.find((a) => a.empleadoId === empleadoId && a.fecha === fechaISO);
      if (!existente) {
        return [...prev, { id: crypto.randomUUID(), empleadoId, fecha: fechaISO, tipo }];
      }
      if (existente.tipo === tipo) return prev.filter((a) => a.id !== existente.id);
      return prev.map((a) => (a.id === existente.id ? { ...a, tipo } : a));
    });
  }

  const semanas = semanasDelMes(anio, mes);
  const prefijoMes = isoDesdePartes(anio, mes, 1).slice(0, 7);
  const delMes = ausencias.filter((a) => a.empleadoId === empleadoId && a.fecha.startsWith(prefijoMes));
  const recuento = Object.keys(TIPOS_AUSENCIA)
    .map((t) => [t, delMes.filter((a) => a.tipo === t).length])
    .filter(([, n]) => n > 0);
  const diasVacacionesAnio = ausencias.filter(
    (a) => a.empleadoId === empleadoId && a.tipo === "VACACIONES" && a.fecha.startsWith(String(anio))
  ).length;

  return (
    <section className="app-tab">
      <h2>Vacaciones / Ausencias</h2>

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
            Tipo a marcar
            <div className="chips">
              {Object.entries(TIPOS_AUSENCIA).map(([clave, t]) => (
                <button
                  key={clave}
                  type="button"
                  className={"chip chip--btn" + (tipo === clave ? " chip--active" : "")}
                  onClick={() => setTipo(clave)}
                >
                  <span className="dot" style={{ background: t.chip }} />
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="field" style={{ marginLeft: "auto" }}>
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
        </div>
      </div>

      <p className="muted">
        {empleadoId
          ? "Pulsa un día para marcarlo. Pulsar de nuevo lo quita; si el día ya tiene otro tipo, se cambia al seleccionado."
          : "Elige un empleado para ver y marcar sus ausencias."}
      </p>

      {empleadoId && (
        <div className="row" style={{ marginBottom: 12 }}>
          {recuento.length === 0 && <span className="muted">Sin ausencias este mes.</span>}
          {recuento.map(([t, n]) => (
            <span key={t} className="chip">
              <span className="dot" style={{ background: colorChipAusencia(t) }} />
              {etiquetaAusencia(t)}: <b>{n}</b>
            </span>
          ))}
          <span className="muted" style={{ marginLeft: "auto" }}>
            Vacaciones en {anio}: <b>{diasVacacionesAnio}</b> días
          </span>
        </div>
      )}

      <div className="table-wrapper">
        <table className="calendario">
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
                  const aus = ausencias.find((a) => a.empleadoId === empleadoId && a.fecha === fechaISO);
                  return (
                    <td
                      key={j}
                      onClick={() => toggleAusencia(fechaISO)}
                      className={empleadoId ? "cal-clicable" : ""}
                      style={aus ? { background: colorFondoAusencia(aus.tipo) } : undefined}
                    >
                      <span className="cal-num">{dia}</span>
                      {aus && (
                        <span className="cal-chip" style={{ background: colorChipAusencia(aus.tipo) }}>
                          {etiquetaAusencia(aus.tipo)}
                        </span>
                      )}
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

export default AusenciasTab;
