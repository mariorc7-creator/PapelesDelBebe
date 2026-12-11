(function () {
  function reforzarEnlacesOficiales() {
    document.querySelectorAll('a[href^="http"]').forEach((enlace) => {
      try {
        const url = new URL(enlace.href);
        const host = url.hostname.toLowerCase();
        const oficial =
          host.endsWith(".gob.es") ||
          host.endsWith(".gencat.cat") ||
          host.endsWith(".seg-social.es") ||
          host.endsWith(".agenciatributaria.gob.es") ||
          host.endsWith(".mjusticia.gob.es");

        if (oficial) {
          enlace.setAttribute("rel", "noopener noreferrer");
          if (!enlace.getAttribute("title")) {
            enlace.setAttribute("title", "Abrir fuente oficial");
          }
        }
      } catch (e) {}
    });
  }

  document.addEventListener("DOMContentLoaded", reforzarEnlacesOficiales);
  window.addEventListener("papelesbebe:checklist-ready", reforzarEnlacesOficiales);
})();
