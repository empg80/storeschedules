import { useState } from "react";
import SelectorMes from "./SelectorMes";
import { DIAS_CORTOS, fechasEnRango, isoDesdePartes, semanasDelMes } from "./utils/fechas";
import { TIPOS_AUSENCIA, colorChipAusencia, colorFondoAusencia, etiquetaAusencia } from "./utils/ausenciasColor";

function AusenciasTab({ empleados, ausencias, setAusencias, festivos = [] }) {
  const [empleadoId, setEmpleadoId] = useState("");
  const [mes, setMes] = useState(new Date().getMonth());
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [tipo, setTipo] = useState("VACACIONES");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [saltarFinde, setSaltarFinde] = useState(true);
  const [saltarFestivos, setSaltarFestivos] = useState(true);

  const fechasRango = fechasEnRango(desde, hasta, {
    saltarFinDeSemana: saltarFinde,
    festivos: saltarFestivos ? festivos : [],
  });

  function marcarRango() {
    if (!empleadoId || fechasRango.length === 0) return;
    const set = new Set(fechasRango);
    const yaHay = ausencias.filter((a) => a.empleadoId === empleadoId && set.has(a.fecha)).length;
    const aviso = `Se marcarán ${fechasRango.length} días como "${etiquetaAusencia(tipo)}".` +
      (yaHay ? `\n${yaHay} de esos días ya tenían una ausencia y se cambiarán.` : "") + "\n\n¿Continuar?";
    if (!window.confirm(aviso)) return;
    setAusencias((prev) => [
      ...prev.filter((a) => !(a.empleadoId === empleadoId && set.has(a.fecha))),
      ...fechasRango.map((fecha) => ({ id: crypto.randomUUID(), empleadoId, fecha, tipo })),
    ]);
    const primera = new Date(fechasRango[0] + "T00:00");
    setMes(primera.getMonth());
    setAnio(primera.getFullYear());
  }

  function quitarRango() {
    if (!empleadoId) return;
    const todas = new Set(fechasEnRango(desde, hasta));
    const n = ausencias.filter((a) => a.empleadoId === empleadoId && todas.has(a.fecha)).length;
    if (n === 0) {
      alert("No hay ausencias en esas fechas.");
      return;
    }
    if (!window.confirm(`Se quitarán ${n} ausencias entre esas fechas. ¿Continuar?`)) return;
    setAusencias((prev) => prev.filter((a) => !(a.empleadoId === empleadoId && todas.has(a.fecha))));
  }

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
  const empleado = empleados.find((e) => e.id === empleadoId);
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

      {empleadoId && (
        <div className="panel">
          <div className="panel-title">Marcar varios días de una vez</div>
          <div className="form-row">
            <label className="field">
              Desde
              <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
            </label>
            <label className="field">
              Hasta
              <input type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} />
            </label>
            <div className="field">
              &nbsp;
              <div className="row">
                <label className="check">
                  <input type="checkbox" checked={saltarFinde} onChange={(e) => setSaltarFinde(e.target.checked)} />
                  Sin sábados ni domingos
                </label>
                <label className="check">
                  <input type="checkbox" checked={saltarFestivos} onChange={(e) => setSaltarFestivos(e.target.checked)} />
                  Sin festivos
                </label>
              </div>
            </div>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={marcarRango} disabled={fechasRango.length === 0}>
              Marcar {fechasRango.length || ""} días como {etiquetaAusencia(tipo).toLowerCase()}
            </button>
            <button className="btn btn-danger" onClick={quitarRango} disabled={!desde || !hasta}>
              Quitar ausencias del rango
            </button>
          </div>
        </div>
      )}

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
            Vacaciones en {anio}: <b>{diasVacacionesAnio}</b>
            {empleado?.diasVacaciones != null ? (
              <>
                {" "}de {empleado.diasVacaciones} días ·{" "}
                <b className={empleado.diasVacaciones - diasVacacionesAnio < 0 ? "texto-error" : ""}>
                  {empleado.diasVacaciones - diasVacacionesAnio >= 0
                    ? `quedan ${empleado.diasVacaciones - diasVacacionesAnio}`
                    : `${diasVacacionesAnio - empleado.diasVacaciones} de más`}
                </b>
              </>
            ) : (
              " días"
            )}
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
