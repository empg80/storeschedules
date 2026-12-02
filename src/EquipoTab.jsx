import { useState } from "react";
import PlantillasTurno from "./PlantillasTurno";
import Bloqueos from "./Bloqueos";
import { diasSemanaEmpleado, formatoHoras, parseHoras } from "./utils/horas";

function EquipoTab({
  empleados,
  setEmpleados,
  turnos = [],
  ausencias = [],
  onBorrarEmpleado,
  plantillas,
  setPlantillas,
  ajustesTienda,
  setAjustesTienda,
  bloqueos,
  setBloqueos,
}) {
  const [editId, setEditId] = useState(null);
  const [nombre, setNombre] = useState("");
  const [cargo, setCargo] = useState("");
  const [baseHoraria, setBaseHoraria] = useState("");
  const [diasSemana, setDiasSemana] = useState("5");
  const [telefono, setTelefono] = useState("");
  const [diasVacaciones, setDiasVacaciones] = useState("");

  function resetForm() {
    setEditId(null);
    setNombre("");
    setCargo("");
    setBaseHoraria("");
    setDiasSemana("5");
    setTelefono("");
    setDiasVacaciones("");
  }

  function handleSubmit(e) {
    e.preventDefault();
    const nombreTrim = nombre.trim();
    if (!nombreTrim) return;

    // Admite medias horas y decimales con coma o punto: "17,5" o "17.5"
    const baseNum = parseHoras(baseHoraria);
    if (baseHoraria !== "" && (baseNum === null || baseNum > 80)) {
      alert("Base horaria no válida. Escribe las horas a la semana, por ejemplo 40 o 17,5.");
      return;
    }
    const vac = diasVacaciones === "" ? null : Number(diasVacaciones);
    if (vac !== null && !(Number.isInteger(vac) && vac >= 0 && vac <= 60)) {
      alert("Días de vacaciones al año no válidos (número entero, por ejemplo 22 o 30).");
      return;
    }
    const datos = {
      nombre: nombreTrim,
      cargo,
      baseHoraria: baseNum,
      diasSemana: Number(diasSemana),
      telefono: telefono.trim(),
      diasVacaciones: vac,
    };

    if (editId) {
      setEmpleados((prev) => prev.map((emp) => (emp.id === editId ? { ...emp, ...datos } : emp)));
    } else {
      setEmpleados((prev) => [...prev, { id: crypto.randomUUID(), ...datos }]);
    }
    resetForm();
  }

  function handleEdit(emp) {
    setEditId(emp.id);
    setNombre(emp.nombre);
    setCargo(emp.cargo || "");
    setBaseHoraria(emp.baseHoraria != null ? formatoHoras(emp.baseHoraria) : "");
    setDiasSemana(String(diasSemanaEmpleado(emp)));
    setTelefono(emp.telefono || "");
    setDiasVacaciones(emp.diasVacaciones != null ? String(emp.diasVacaciones) : "");
  }

  function handleDelete(id) {
    const nTurnos = turnos.filter((t) => t.empleadoId === id).length;
    const nAus = ausencias.filter((a) => a.empleadoId === id).length;
    const detalle = nTurnos || nAus ? `\n\nTambién se borrarán sus ${nTurnos} turnos y ${nAus} ausencias.` : "";
    if (!window.confirm("¿Borrar este empleado?" + detalle)) return;
    if (onBorrarEmpleado) onBorrarEmpleado(id);
    else setEmpleados((prev) => prev.filter((e) => e.id !== id));
    if (editId === id) resetForm();
  }

  const baseNum = parseHoras(baseHoraria);
  const horasPorDia = baseNum ? formatoHoras(Math.round((baseNum / Number(diasSemana)) * 100) / 100) : null;

  return (
    <section className="app-tab">
      <h2>Equipo</h2>

      <form onSubmit={handleSubmit} className="panel">
        <div className="panel-title">{editId ? "Editar empleado" : "Nuevo empleado"}</div>
        <div className="form-grid">
          <label className="field field--wide">
            Nombre
            <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
          </label>
          <label className="field">
            Cargo
            <input type="text" value={cargo} onChange={(e) => setCargo(e.target.value)} />
          </label>
          <label className="field">
            Base horaria (h/semana)
            <input
              type="text"
              inputMode="decimal"
              placeholder="Ej.: 40 o 17,5"
              value={baseHoraria}
              onChange={(e) => setBaseHoraria(e.target.value)}
            />
          </label>
          <label className="field">
            Días que trabaja a la semana
            <select value={diasSemana} onChange={(e) => setDiasSemana(e.target.value)}>
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Móvil (para enviarle el horario)
            <input type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="600 123 456" />
          </label>
          <label className="field">
            Días de vacaciones al año
            <input
              type="number"
              min="0"
              max="60"
              value={diasVacaciones}
              onChange={(e) => setDiasVacaciones(e.target.value)}
              placeholder="Ej.: 22 o 30"
            />
          </label>
        </div>
        {horasPorDia && (
          <p className="muted" style={{ margin: "8px 0 0" }}>
            Un día de vacaciones contará {horasPorDia} h.
          </p>
        )}
        <div className="row" style={{ marginTop: 12 }}>
          <button type="submit" className="btn btn-primary">
            {editId ? "Guardar cambios" : "Guardar empleado"}
          </button>
          <button type="button" className="btn" onClick={resetForm}>
            {editId ? "Cancelar" : "Limpiar"}
          </button>
        </div>
      </form>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Cargo</th>
              <th>Base</th>
              <th>Días/semana</th>
              <th>Vacaciones/año</th>
              <th>Móvil</th>
              <th style={{ textAlign: "right" }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {empleados.length === 0 && (
              <tr>
                <td colSpan={7} className="muted">
                  No hay empleados todavía.
                </td>
              </tr>
            )}
            {empleados.map((emp) => (
              <tr key={emp.id} className={editId === emp.id ? "row-selected" : ""}>
                <td>
                  <b>{emp.nombre}</b>
                </td>
                <td>{emp.cargo || ""}</td>
                <td>{emp.baseHoraria != null ? `${formatoHoras(emp.baseHoraria)} h` : ""}</td>
                <td>{diasSemanaEmpleado(emp)}</td>
                <td>{emp.diasVacaciones != null ? `${emp.diasVacaciones} días` : ""}</td>
                <td>{emp.telefono || ""}</td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  <button className="btn btn-sm" onClick={() => handleEdit(emp)}>
                    Editar
                  </button>{" "}
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(emp.id)}>
                    Borrar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {plantillas && setPlantillas && <PlantillasTurno plantillas={plantillas} setPlantillas={setPlantillas} />}

      {bloqueos && setBloqueos && <Bloqueos empleados={empleados} bloqueos={bloqueos} setBloqueos={setBloqueos} />}

      {ajustesTienda && setAjustesTienda && (
        <div className="panel" style={{ marginTop: 24 }}>
          <div className="panel-title">Horario de la tienda y cobertura mínima</div>
          <p className="muted" style={{ marginTop: 0 }}>
            Si lo activas, el Planning avisa de las franjas del horario de apertura con menos personas de las
            necesarias.
          </p>
          <label className="check" style={{ marginBottom: 12 }}>
            <input
              type="checkbox"
              checked={!!ajustesTienda.coberturaActiva}
              onChange={(e) => setAjustesTienda((a) => ({ ...a, coberturaActiva: e.target.checked }))}
            />
            Avisar si falta gente
          </label>
          <div className="form-row">
            <label className="field">
              Apertura
              <input
                type="time"
                value={ajustesTienda.apertura}
                onChange={(e) => setAjustesTienda((a) => ({ ...a, apertura: e.target.value }))}
              />
            </label>
            <label className="field">
              Cierre
              <input
                type="time"
                value={ajustesTienda.cierre}
                onChange={(e) => setAjustesTienda((a) => ({ ...a, cierre: e.target.value }))}
              />
            </label>
            <label className="field">
              Mínimo de personas a la vez
              <input
                type="number"
                min="1"
                max="20"
                value={ajustesTienda.minimo}
                onChange={(e) => setAjustesTienda((a) => ({ ...a, minimo: Math.max(1, Number(e.target.value) || 1) }))}
              />
            </label>
          </div>
        </div>
      )}
    </section>
  );
}

export default EquipoTab;
