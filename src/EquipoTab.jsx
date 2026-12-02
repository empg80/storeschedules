import { useState } from "react";
import PlantillasTurno from "./PlantillasTurno";
import { diasSemanaEmpleado, formatoHoras, parseHoras } from "./utils/horas";

function EquipoTab({
  empleados,
  setEmpleados,
  turnos = [],
  ausencias = [],
  onBorrarEmpleado,
  plantillas,
  setPlantillas,
}) {
  const [editId, setEditId] = useState(null);
  const [nombre, setNombre] = useState("");
  const [cargo, setCargo] = useState("");
  const [baseHoraria, setBaseHoraria] = useState("");
  const [diasSemana, setDiasSemana] = useState("5");

  function resetForm() {
    setEditId(null);
    setNombre("");
    setCargo("");
    setBaseHoraria("");
    setDiasSemana("5");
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
    const datos = { nombre: nombreTrim, cargo, baseHoraria: baseNum, diasSemana: Number(diasSemana) };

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
              <th style={{ textAlign: "right" }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {empleados.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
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
    </section>
  );
}

export default EquipoTab;
