// Tema guardado antes de pintar (evita el parpadeo). Va en un archivo y no inline: la CSP no permite scripts inline.
try {
  var t = localStorage.getItem('ruta2027_theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) {
  /* sin localStorage */
}
