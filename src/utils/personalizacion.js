import { useEffect, useState } from "react";

const CLAVE = "personalizacion";

/** Colores de acento suaves, pensados para muchas horas delante del monitor. */
export const COLORES_ACENTO = [
  { id: "teal", nombre: "Verde azulado", color: "#3d7a78" },
  { id: "pizarra", nombre: "Azul pizarra", color: "#4a6a8a" },
  { id: "salvia", nombre: "Verde salvia", color: "#5b7f5e" },
  { id: "lavanda", nombre: "Lavanda", color: "#6c6a9c" },
  { id: "arena", nombre: "Terracota suave", color: "#a0674b" },
  { id: "grafito", nombre: "Grafito", color: "#4b5563" },
];

export const PERSONALIZACION_POR_DEFECTO = {
  nombre: "Gestión de Horarios",
  logo: null, // data URL de la imagen
  color: COLORES_ACENTO[0].color,
  tema: "sistema", // "sistema" | "claro" | "oscuro"
};

export const TEMAS = [
  { id: "sistema", nombre: "Automático" },
  { id: "claro", nombre: "Claro" },
  { id: "oscuro", nombre: "Oscuro" },
];

function leer() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) || "null");
    return guardado && typeof guardado === "object"
      ? { ...PERSONALIZACION_POR_DEFECTO, ...guardado }
      : PERSONALIZACION_POR_DEFECTO;
  } catch {
    return PERSONALIZACION_POR_DEFECTO;
  }
}

const esColor = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);

/** Personalización (nombre, logo y color) guardada en el navegador y aplicada a la página. */
export function usePersonalizacion() {
  const [valor, setValor] = useState(leer);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(valor));
    } catch (err) {
      console.error("No se pudo guardar la personalización", err);
    }
    document.documentElement.style.setProperty(
      "--pri",
      esColor(valor.color) ? valor.color : PERSONALIZACION_POR_DEFECTO.color
    );
    document.title = valor.nombre || PERSONALIZACION_POR_DEFECTO.nombre;
  }, [valor]);

  // Tema claro/oscuro; en "Automático" sigue la configuración del sistema y sus cambios
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const aplicar = () => {
      const oscuro = valor.tema === "oscuro" || (valor.tema !== "claro" && media?.matches);
      document.documentElement.dataset.tema = oscuro ? "oscuro" : "claro";
    };
    aplicar();
    if (valor.tema === "claro" || valor.tema === "oscuro" || !media) return undefined;
    media.addEventListener("change", aplicar);
    return () => media.removeEventListener("change", aplicar);
  }, [valor.tema]);

  return [valor, setValor];
}

/** Reduce la imagen (máx. 96 px de alto) y la devuelve como data URL PNG, para no llenar el almacenamiento. */
export function prepararLogo(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("El archivo no es una imagen."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("No se pudo abrir la imagen."));
      img.onload = () => {
        const alto = Math.min(96, img.height);
        const ancho = Math.round((img.width * alto) / img.height);
        const canvas = document.createElement("canvas");
        canvas.width = ancho;
        canvas.height = alto;
        canvas.getContext("2d").drawImage(img, 0, 0, ancho, alto);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
