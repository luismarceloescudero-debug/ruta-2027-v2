// Lo único que toca la ventana fuera de React (aparte para poder simularlo en los tests).
export const recargar = () => location.reload();

export function descargar(nombre: string, texto: string, tipo = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
