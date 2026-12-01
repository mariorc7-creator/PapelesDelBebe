# Arquitectura técnica
Corte: 2026-12-01. El código es la autoridad para detalles de implementación.
- Web estática HTML/CSS/JavaScript; build mediante `node scripts/build-static.cjs`; salida dist según vercel.json.
- GitHub main y Vercel: procedimiento [PUBLICACION_POR_LOTES](PUBLICACION_POR_LOTES.md). Ramas batch/* sin preview automática según configuración actual; main puede generar despliegues.
- Navegación común: global-ui.js mediante analytics.js según coordinación; no duplicar cabeceras ni estado local. Consultar implementación antes de cambiar.
- Rutas de producto y jerarquía: [ARQUITECTURA-EDITORIAL-V4](ARQUITECTURA-EDITORIAL-V4.md).
- Observatorio: observatorio/index.html, observatorio/observatorio.js; consume window.PAPELES_BEBE_OPORTUNIDADES. Buscador: herramientas/buscador-ayudas/index.html; inspeccionar catálogo y lógica real antes de conectar fuentes.
- Automatización: .github/workflows/ y scripts/, contratos en superagente/. Ver [SUPERAGENTE](SUPERAGENTE.md).
- SEO: canonicals www, sitemap, robots, redirecciones y HTML compilado. No migrar URL por estética.
- Pruebas: workflows site-audit y batch-content-release, más suites específicas. Verificar SHA y resultados, no solo existencia de pruebas.
- Seguridad: no introducir datos personales ni secretos en repositorio, artefactos públicos o cliente. No activar cobros/leads sin autorización. Mantener el servicio independiente de la administración.
