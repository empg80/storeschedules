import { useState } from "react";
import { DIAS_SEMANA, textoBloqueo } from "./utils/bloqueos";
import { horaToMinutos } from "./utils/horas";

const vacio = { tipo: "semanal", diaSemana: 0, fecha: "", todoElDia: false, inicio: "", fin: "", motivo: "" };

/** Horas en las que cada colaborador no está disponible: no se le pueden poner turnos. */
function Bloqueos({ empleados, bloqueos, setBloqueos }) {
  const [empleadoId, setEmpleadoId] = useState("");
  const [f, setF] = useState(vacio);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  function añadir(e) {
    e.preventDefault();
    if (!empleadoId) return alert("Elige el colaborador.");
    if (f.tipo === "fecha" && !f.fecha) return alert("Elige la fecha.");
    const inicio = f.todoElDia ? "00:00" : f.inicio;
    const fin = f.todoElDia ? "24:00" : f.fin;
    if (!inicio || !fin || horaToMinutos(fin) <= horaToMinutos(inicio)) {
      return alert("Pon un horario válido (la hora de fin debe ser posterior al inicio) o marca «Todo el día».");
    }
    setBloqueos((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        empleadoId,
        tipo: f.tipo,
        diaSemana: f.tipo === "semanal" ? Number(f.diaSemana) : null,
        fecha: f.tipo === "fecha" ? f.fecha : null,
        inicio,
        fin,
        motivo: f.motivo.trim(),
      },
    ]);
    setF((x) => ({ ...vacio, tipo: x.tipo }));
  }

  const porEmpleado = empleados
    .map((emp) => ({ emp, lista: bloqueos.filter((b) => b.empleadoId === emp.id) }))
    .filter((x) => x.lista.length > 0);

  return (
    <div className="panel" style={{ marginTop: 24 }}>
      <div className="panel-title">🔒 Horas bloqueadas (no disponible)</div>
      <p className="muted" style={{ marginTop: 0 }}>
        Horas en las que un colaborador no puede trabajar (clases, cuidado de hijos, otro empleo…). La app no deja
        ponerle turnos en ellas, ni al añadir, ni al pegar, ni al copiar la semana.
      </p>

      <form onSubmit={añadir}>
        <div className="form-row">
          <label className="field">
            Colaborador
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
            Se repite
            <div className="segmentado">
              <button type="button" className={f.tipo === "semanal" ? "on" : ""} onClick={() => set("tipo", "semanal")}>
                Cada semana
              </button>
              <button type="button" className={f.tipo === "fecha" ? "on" : ""} onClick={() => set("tipo", "fecha")}>
                Un día concreto
              </button>
            </div>
          </div>
          {f.tipo === "semanal" ? (
            <label className="field">
              Día
              <select value={f.diaSemana} onChange={(e) => set("diaSemana", e.target.value)}>
                {DIAS_SEMANA.map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="field">
              Fecha
              <input type="date" value={f.fecha} onChange={(e) => set("fecha", e.target.value)} />
            </label>
          )}
          <label className="check" style={{ alignSelf: "center", marginTop: 18 }}>
            <input type="checkbox" checked={f.todoElDia} onChange={(e) => set("todoElDia", e.target.checked)} />
            Todo el día
          </label>
          {!f.todoElDia && (
            <>
              <label className="field">
                Desde
                <input type="time" value={f.inicio} onChange={(e) => set("inicio", e.target.value)} />
              </label>
              <label className="field">
                Hasta
                <input type="time" value={f.fin} onChange={(e) => set("fin", e.target.value)} />
              </label>
            </>
          )}
          <label className="field">
            Motivo (opcional)
            <input value={f.motivo} onChange={(e) => set("motivo", e.target.value)} placeholder="Ej.: Clases" />
          </label>
          <button type="submit" className="btn btn-primary">
            Bloquear
          </button>
        </div>
      </form>

      {porEmpleado.length === 0 ? (
        <p className="muted" style={{ marginBottom: 0 }}>
          No hay horas bloqueadas.
        </p>
      ) : (
        <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
          {porEmpleado.map(({ emp, lista }) => (
            <div key={emp.id} className="row">
              <b style={{ minWidth: 120 }}>{emp.nombre}</b>
              {lista.map((b) => (
                <span key={b.id} className="chip chip--bloqueo">
                  🔒 {textoBloqueo(b)}
                  <button
                    className="chip-btn"
                    title="Quitar bloqueo"
                    onClick={() => setBloqueos((prev) => prev.filter((x) => x.id !== b.id))}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Bloqueos;
