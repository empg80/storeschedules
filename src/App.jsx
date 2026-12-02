import { useState } from "react";
import "./App.css";
import EquipoTab from "./EquipoTab";
import PlanningTab from "./PlanningTab";
import FestivosTab from "./FestivosTab";
import AusenciasTab from "./AusenciasTab";
import ResumenTab from "./ResumenTab";
import { usePersistentList, usePersistentObject } from "./utils/storage";
import { migrarAusencias } from "./utils/ausenciasColor";
import { PLANTILLAS_POR_DEFECTO } from "./utils/turnos";
import Personalizacion from "./Personalizacion";
import { usePersonalizacion } from "./utils/personalizacion";

const TABS = ["equipo", "planning", "festivos", "ausencias", "resumen"];

const TAB_LABELS = {
  equipo: "Equipo",
  planning: "Planning",
  festivos: "Festivos",
  ausencias: "Vacaciones/Ausencias",
  resumen: "Resumen",
};

// Claves de localStorage (se mantienen las de siempre para no perder datos)
const CLAVES = {
  empleados: "empleados",
  turnos: "turnos",
  ausencias: "ausencias",
  notas: "notas",
  notasDiaGlobal: "notasDiaGlobal",
  festivos: "festivosEmpresa",
  plantillas: "plantillasTurno",
  ajustesTienda: "ajustesTienda",
};

// Horario de la tienda y cobertura mínima (personas a la vez)
const AJUSTES_TIENDA_DEFECTO = { apertura: "10:00", cierre: "21:00", minimo: 2, coberturaActiva: false };

// Si aún no hay plantillas guardadas, se usan las de por defecto
const plantillasIniciales = (lista) =>
  localStorage.getItem(CLAVES.plantillas) === null ? PLANTILLAS_POR_DEFECTO : lista;

function App() {
  const [tabActiva, setTabActiva] = useState("equipo");
  const [personalizacion, setPersonalizacion] = usePersonalizacion();
  const [verPersonalizar, setVerPersonalizar] = useState(false);
  const [empleados, setEmpleados] = usePersistentList(CLAVES.empleados);
  const [turnos, setTurnos] = usePersistentList(CLAVES.turnos);
  const [ausencias, setAusencias] = usePersistentList(CLAVES.ausencias, migrarAusencias);
  const [notas, setNotas] = usePersistentList(CLAVES.notas);
  const [notasDiaGlobal, setNotasDiaGlobal] = usePersistentList(CLAVES.notasDiaGlobal);
  const [festivos, setFestivos] = usePersistentList(CLAVES.festivos);
  const [plantillas, setPlantillas] = usePersistentList(CLAVES.plantillas, plantillasIniciales);
  const [ajustesTienda, setAjustesTienda] = usePersistentObject(CLAVES.ajustesTienda, AJUSTES_TIENDA_DEFECTO);

  // Fecha compartida por Planning y Festivos
  const [planningFecha, setPlanningFecha] = useState(() => new Date());

  /** Borra un empleado junto con sus turnos, ausencias y notas. */
  function borrarEmpleado(id) {
    setEmpleados((prev) => prev.filter((e) => e.id !== id));
    setTurnos((prev) => prev.filter((t) => t.empleadoId !== id));
    setAusencias((prev) => prev.filter((a) => a.empleadoId !== id));
    setNotas((prev) => prev.filter((n) => n.empleadoId !== id));
  }

  function exportarDatosJSON() {
    const payload = { empleados, turnos, ausencias, notas, notasDiaGlobal, festivos, plantillas, personalizacion, ajustesTienda };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "gestor_horarios_backup.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function importarDatosJSON(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text !== "string") return;

      let data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        console.error(err);
        alert("El fichero no es un JSON válido.");
        return;
      }

      const esLista = (x) => Array.isArray(x);
      const listas = ["empleados", "turnos", "ausencias", "notas", "notasDiaGlobal", "festivos"];
      if (!data || typeof data !== "object" || !listas.some((k) => esLista(data[k]))) {
        alert("El fichero no tiene el formato de una copia de esta app.");
        return;
      }

      const resumen =
        `La copia contiene ${esLista(data.empleados) ? data.empleados.length : 0} empleados, ` +
        `${esLista(data.turnos) ? data.turnos.length : 0} turnos y ` +
        `${esLista(data.ausencias) ? data.ausencias.length : 0} ausencias.\n\n` +
        "Se SUSTITUIRÁN los datos actuales. ¿Continuar?";
      if (!window.confirm(resumen)) return;

      if (esLista(data.empleados)) setEmpleados(data.empleados);
      if (esLista(data.turnos)) setTurnos(data.turnos);
      if (esLista(data.ausencias)) setAusencias(migrarAusencias(data.ausencias));
      if (esLista(data.notas)) setNotas(data.notas);
      if (esLista(data.notasDiaGlobal)) setNotasDiaGlobal(data.notasDiaGlobal);
      if (esLista(data.festivos)) setFestivos(data.festivos);
      if (esLista(data.plantillas)) setPlantillas(data.plantillas);
      if (data.ajustesTienda && typeof data.ajustesTienda === "object") {
        setAjustesTienda({ ...AJUSTES_TIENDA_DEFECTO, ...data.ajustesTienda });
      }
      if (data.personalizacion && typeof data.personalizacion === "object") {
        setPersonalizacion((v) => ({ ...v, ...data.personalizacion }));
      }

      alert("Datos importados correctamente.");
    };

    reader.readAsText(file, "utf-8");
  }

  return (
    <div>
      <header className="app-header">
        {personalizacion.logo && <img src={personalizacion.logo} alt="" className="app-logo" />}
        <h1 className={"app-header-title" + (personalizacion.logo ? " app-header-title--con-logo" : "")}>
          {personalizacion.nombre || "Gestión de Horarios"}
        </h1>

        <nav className="app-nav">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setTabActiva(tab)}
              className={"app-nav-button" + (tabActiva === tab ? " app-nav-button--active" : "")}
            >
              {TAB_LABELS[tab]}
            </button>
          ))}
        </nav>
      </header>

      <div className="app-toolbar">
        <button className="btn btn-sm" onClick={() => setVerPersonalizar(true)}>
          ⚙ Personalizar
        </button>
        <button className="btn btn-sm" onClick={exportarDatosJSON}>
          ⬇ Exportar copia (JSON)
        </button>

        <label className="btn btn-sm">
          ⬆ Importar copia (JSON)
          <input
            type="file"
            accept="application/json"
            onChange={importarDatosJSON}
            style={{ display: "none" }}
          />
        </label>
      </div>

      {verPersonalizar && (
        <Personalizacion
          valor={personalizacion}
          setValor={setPersonalizacion}
          onCerrar={() => setVerPersonalizar(false)}
        />
      )}

      <main className="app-main">
        {tabActiva === "equipo" && (
          <EquipoTab
            empleados={empleados}
            setEmpleados={setEmpleados}
            turnos={turnos}
            ausencias={ausencias}
            onBorrarEmpleado={borrarEmpleado}
            plantillas={plantillas}
            setPlantillas={setPlantillas}
            ajustesTienda={ajustesTienda}
            setAjustesTienda={setAjustesTienda}
          />
        )}

        {tabActiva === "planning" && (
          <PlanningTab
            empleados={empleados}
            turnos={turnos}
            setTurnos={setTurnos}
            ausencias={ausencias}
            notas={notas}
            setNotas={setNotas}
            notasDiaGlobal={notasDiaGlobal}
            setNotasDiaGlobal={setNotasDiaGlobal}
            festivos={festivos}
            setFestivos={setFestivos}
            planningFecha={planningFecha}
            setPlanningFecha={setPlanningFecha}
            plantillas={plantillas}
            ajustesTienda={ajustesTienda}
          />
        )}

        {tabActiva === "festivos" && (
          <FestivosTab
            festivos={festivos}
            setFestivos={setFestivos}
            planningFecha={planningFecha}
            setPlanningFecha={setPlanningFecha}
          />
        )}

        {tabActiva === "ausencias" && (
          <AusenciasTab empleados={empleados} ausencias={ausencias} setAusencias={setAusencias} festivos={festivos} />
        )}

        {tabActiva === "resumen" && (
          <ResumenTab empleados={empleados} turnos={turnos} ausencias={ausencias} />
        )}
      </main>
    </div>
  );
}

export default App;
