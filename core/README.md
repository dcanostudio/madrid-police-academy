# Opositor Pro Core — fase 1
Base común: 8f6ab56b5bbd6414671fd6150363fcbbd47beac5 (Municipal 6.9.10, build 121).
Esta fase añade contratos y herramientas, sin cambiar el código de ejecución, interfaz, PWA ni almacenamiento actual. La rama Nacional sigue siendo una copia de la base Municipal y no es una edición terminada.
- `edition-profiles.json`: identidades, colores, ramas, rutas y espacios de datos previstos. No cambia la clave mpa-campus. Las rutas son propuestas, no despliegues.
- `content-bank.cjs`: extracción reproducible de datos JSON, sin ejecutar el código de la aplicación.
- `national-crosswalk-r2.json`: 1389 candidatas, 982 pendientes de alcance, 629 excluidas. Una candidata no es una pregunta aprobada.
- `node tests/edition-core.cjs`: valida los blobs originales, identificadores, perfiles y clasificación.
- `node scripts/export-edition-content.cjs /ruta/nueva`: exporta el banco de origen y los grupos separados, sin sobrescribir archivos ni publicar. Se detiene si cambian los blobs originales.
Siguiente fase: separar datos de la interfaz y motor reales, consumir perfiles y catálogo por edición, conservar los IDs y probar la actualización y paridad. La compatibilidad con el prototipo Nacional requiere una migración explícita. No importar automáticamente notas de unidades mixtas ni audios sin cotejar su contenido.
