import { useState } from "react";
import { formatoHoras, parseHoras } from "./utils/horas";

function EquipoTab({ empleados, setEmpleados, turnos = [], ausencias = [], onBorrarEmpleado }) {
  const [editId, setEditId] = useState(null);

  const [nombre, setNombre] = useState("");
  const [cargo, setCargo] = useState("");
  const [baseHoraria, setBaseHoraria] = useState("");

  function resetForm() {
    setEditId(null);
    setNombre("");
    setCargo("");
    setBaseHoraria("");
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

    if (editId) {
      // Editar
      setEmpleados((prev) =>
        prev.map((emp) =>
          emp.id === editId
            ? { ...emp, nombre: nombreTrim, cargo, baseHoraria: baseNum }
            : emp
        )
      );
    } else {
      // Crear
      setEmpleados((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          nombre: nombreTrim,
          cargo,
          baseHoraria: baseNum,
        },
      ]);
    }

    resetForm();
  }

  function handleEdit(emp) {
    setEditId(emp.id);
    setNombre(emp.nombre);
    setCargo(emp.cargo || "");
    setBaseHoraria(emp.baseHoraria != null ? formatoHoras(emp.baseHoraria) : "");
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

  return (
    <section className="app-tab">
      
      <h2>Equipo</h2>

      <form
        onSubmit={handleSubmit}
        style={{
          marginBottom: 20,
          padding: 15,
          background: "#fafafa",
          borderRadius: 4,
          border: "1px solid #ddd",
        }}
      >
        <label
          style={{ display: "block", margin: "10px 0 5px", fontWeight: 500 }}
        >
          Nombre
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
            style={{
              width: "100%",
              padding: 8,
              marginTop: 4,
              border: "1px solid #ddd",
              borderRadius: 3,
            }}
          />
        </label>

        <label
          style={{ display: "block", margin: "10px 0 5px", fontWeight: 500 }}
        >
          Cargo
          <input
            type="text"
            value={cargo}
            onChange={(e) => setCargo(e.target.value)}
            style={{
              width: "100%",
              padding: 8,
              marginTop: 4,
              border: "1px solid #ddd",
              borderRadius: 3,
            }}
          />
        </label>

        <label
          style={{ display: "block", margin: "10px 0 5px", fontWeight: 500 }}
        >
          Base horaria (h/semana)
          <input
            type="text"
            inputMode="decimal"
            placeholder="Ej.: 40 o 17,5"
            value={baseHoraria}
            onChange={(e) => setBaseHoraria(e.target.value)}
            style={{
              width: "100%",
              padding: 8,
              marginTop: 4,
              border: "1px solid #ddd",
              borderRadius: 3,
            }}
          />
        </label>

        <div style={{ marginTop: 10 }}>
          <button
            type="submit"
            style={{
              padding: "8px 15px",
              background: "#1976d2",
              color: "#fff",
              border: "none",
              cursor: "pointer",
              borderRadius: 3,
              fontSize: 13,
              marginRight: 6,
            }}
          >
            {editId ? "Guardar cambios" : "Guardar empleado"}
          </button>
          <button
            type="button"
            onClick={resetForm}
            style={{
              padding: "8px 15px",
              background: "#777",
              color: "#fff",
              border: "none",
              cursor: "pointer",
              borderRadius: 3,
              fontSize: 13,
            }}
          >
            Limpiar
          </button>
        </div>
      </form>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
        }}
      >
        <thead>
          <tr>
            <th
              style={{
                background: "#f0f0f0",
                padding: 8,
                border: "1px solid #ddd",
                textAlign: "left",
                fontSize: 12,
              }}
            >
              Nombre
            </th>
            <th
              style={{
                background: "#f0f0f0",
                padding: 8,
                border: "1px solid #ddd",
                textAlign: "left",
                fontSize: 12,
              }}
            >
              Cargo
            </th>
            <th
              style={{
                background: "#f0f0f0",
                padding: 8,
                border: "1px solid #ddd",
                textAlign: "left",
                fontSize: 12,
              }}
            >
              Base
            </th>
            <th
              style={{
                background: "#f0f0f0",
                padding: 8,
                border: "1px solid #ddd",
                textAlign: "left",
                fontSize: 12,
              }}
            >
              Acciones
            </th>
          </tr>
        </thead>
        <tbody>
          {empleados.length === 0 && (
            <tr>
              <td
                colSpan={4}
                style={{
                  padding: 8,
                  border: "1px solid #ddd",
                  fontSize: 13,
                  color: "#666",
                }}
              >
                No hay empleados todavía.
              </td>
            </tr>
          )}
          {empleados.map((emp) => (
            <tr key={emp.id}>
              <td style={{ padding: 8, border: "1px solid #ddd" }}>
                {emp.nombre}
              </td>
              <td style={{ padding: 8, border: "1px solid #ddd" }}>
                {emp.cargo || ""}
              </td>
              <td style={{ padding: 8, border: "1px solid #ddd" }}>
                {emp.baseHoraria != null ? `${formatoHoras(emp.baseHoraria)} h` : ""}
              </td>
              <td style={{ padding: 8, border: "1px solid #ddd" }}>
                <button
                  onClick={() => handleEdit(emp)}
                  style={{
                    padding: "4px 8px",
                    marginRight: 4,
                    fontSize: 11,
                    borderRadius: 3,
                    border: "none",
                    cursor: "pointer",
                    background: "#1976d2",
                    color: "#fff",
                  }}
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(emp.id)}
                  style={{
                    padding: "4px 8px",
                    fontSize: 11,
                    borderRadius: 3,
                    border: "none",
                    cursor: "pointer",
                    background: "#e91e63",
                    color: "#fff",
                  }}
                >
                  Borrar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default EquipoTab;
