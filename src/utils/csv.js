/** Descarga un CSV separado por ";" (lo abre bien Excel en español). */
export function descargarCSV(filas, nombreArchivo) {
  const csv = filas
    .map((fila) =>
      fila
        .map((campo) => {
          const value = String(campo ?? "");
          return /[",;\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
        })
        .join(";")
    )
    .join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
