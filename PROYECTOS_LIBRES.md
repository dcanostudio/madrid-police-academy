# Proyectos libres evaluados — Opositor Pro 4.9
Revisión 2026-12-07. No se han copiado módulos ajenos a la aplicación distribuida.
- [Playwright](https://github.com/microsoft/playwright), Apache-2.0: incorporado como herramienta de pruebas de navegador en GitHub Actions, no como dependencia de producción.
- [axe-core](https://github.com/dequelabs/axe-core), MPL-2.0: incorporado exclusivamente para auditoría automática de accesibilidad en pruebas. La auditoría no sustituye evaluación humana WCAG.
- [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs), MIT: candidato para sustituir los intervalos fijos de repaso; no integrado todavía. Antes de migrar, comprobar equivalencia del modelo, estabilidad, migración de datos y licencia de la distribución exacta.
- [Ley Abierta](https://github.com/leyabierta), reutilización de datos legislativos: referencia arquitectónica para versionar normas y detectar reformas. Se conserva la API oficial AEBOE como origen primario. No se ha incorporado código del proyecto ni se ha verificado la licencia de un repositorio concreto.
- [H5P Question Set](https://github.com/h5p/h5p-question-set): referencia didáctica; no incorporado. Evitar dependencias de un LMS y revisar licencias por tipo de contenido si se considera su integración.
El nuevo workflow no cambia el software de producción, no solicita credenciales y usa permisos de repositorio de solo lectura. Las herramientas de prueba se descargan únicamente en CI, con versiones fijadas; falta verificar el resultado del primer workflow y revisar las incidencias. 
