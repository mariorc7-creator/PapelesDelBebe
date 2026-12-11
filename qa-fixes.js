(function () {
  function setTextoSiCambia(elemento, texto) {
    if (elemento && elemento.textContent !== texto) elemento.textContent = texto;
  }

  function limpiarEstadoPlan() {
    try {
      localStorage.removeItem("tramitesFacilesRespuestas");
      localStorage.removeItem("tramitesFacilesCompletados");
    } catch (e) {}

    if (typeof respuestas !== "undefined" && respuestas) {
      respuestas.comunidad = "";
      respuestas.fechaNacimiento = "";
      respuestas.situacionLaboral = "";
      respuestas.monoparental = null;
      respuestas.nacimientoMultiple = null;
      respuestas.discapacidadProgenitor = null;
    }

    const reanudar = document.getElementById("reanudarProgreso");
    if (reanudar) reanudar.innerHTML = "";
  }

  function normalizarTextoVisible() {
    if (!document.body) return;

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const padre = node.parentElement;
          if (!padre) return NodeFilter.FILTER_REJECT;
          const tag = padre.tagName;
          if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const cambios = [
      [/✓\s*Checklist personalizada/gi, "✓ Ayudas y trámites personalizados"],
      [/Checklist personalizada/gi, "Ayudas y trámites personalizados"],
      [/Dejaste la checklist a medias\./gi, "Dejaste tus ayudas y trámites a medias."],
      [/Continuar mi checklist\s*→?/gi, "Continuar donde lo dejé →"],
      [/Tu checklist anterior sigue guardada en este navegador\./gi, "Tus respuestas anteriores siguen guardadas en este navegador."],
      [/9,90\s*€/gi, "GRATIS"],
      [/pago único/gi, "gratis temporalmente"]
    ];

    let node;
    while ((node = walker.nextNode())) {
      const original = node.nodeValue;
      let nuevo = original;
      cambios.forEach(([patron, reemplazo]) => {
        nuevo = nuevo.replace(patron, reemplazo);
      });
      if (nuevo !== original) node.nodeValue = nuevo;
    }
  }

  function adaptarBloqueReanudar() {
    const contenedor = document.getElementById("reanudarProgreso");
    if (!contenedor) return;

    const contenido = contenedor.querySelector(".reanudar-contenido");
    if (!contenido) return;

    const titulo = contenido.querySelector("strong");
    const texto = contenido.querySelector("p");
    const botones = contenido.querySelectorAll("button");

    setTextoSiCambia(titulo, "¿Continuamos donde lo dejaste?");
    setTextoSiCambia(texto, "Tus respuestas anteriores siguen guardadas en este navegador.");
    setTextoSiCambia(botones[0], "Continuar donde lo dejé →");

    if (botones[1]) {
      setTextoSiCambia(botones[1], "Descartar progreso");
      botones[1].setAttribute("aria-label", "Descartar las respuestas guardadas");
      botones[1].setAttribute("title", "Borra las respuestas guardadas y mantente en la página actual");
    }
  }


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

  function aplicarMejoras() {
    adaptarBloqueReanudar();
    normalizarTextoVisible();
    reforzarEnlacesOficiales();
  }

  const continuarOriginal = typeof continuarProgreso === "function" ? continuarProgreso : null;

  window.continuarProgreso = function () {
    const cuestionario = document.getElementById("cuestionario");
    const resultado = document.getElementById("resultado");

    if (!cuestionario || !resultado) {
      window.location.href = "/checklist/";
      return;
    }

    if (continuarOriginal) continuarOriginal();
  };

  window.empezarDeNuevo = function () {
    limpiarEstadoPlan();

    if (window.location.pathname.startsWith("/checklist")) {
      if (typeof empezarOriginalPapelesBebe === "function") {
        empezarOriginalPapelesBebe();
      } else if (typeof empezar === "function") {
        empezar();
      }
      return;
    }

    const portada = document.getElementById("portada");
    if (portada) portada.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  document.addEventListener("DOMContentLoaded", function () {
    aplicarMejoras();

    if (!document.body) return;
    let pendiente = false;
    const observer = new MutationObserver(function () {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(function () {
        pendiente = false;
        aplicarMejoras();
      });
    });

    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
})();
