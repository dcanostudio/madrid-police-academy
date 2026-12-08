# Procedimiento de publicación y reversión
Estado: procedimiento propuesto para candidatas; no certificado de producción.
## Preparación
1. Crear rama desde main y anotar SHA base, versión y build. Mantener el ID de PWA, alcance, URL y clave de almacenamiento.
2. Actualizar APP_VERSION/APP_BUILD, index.html, version.json, BUILD y generaciones de caché en sw.js, referencias de activos y pruebas. Los builds deben aumentar incluso al revertir.
3. Revisar diferencias: no introducir credenciales, datos reales, dependencias sin revisión, cambios de identificadores ni cambios de marca prematuros.
4. Si se añaden recursos offline, inventariarlos y comprobar su descarga.
## Validación reproducible
Con Node.js compatible con las dependencias fijadas y Python 3, desde la raíz:
```bash
node --check app.js
node --check sw.js
node --check theory-v661.js
node tests/theory-3000.cjs
node tests/sw-release.cjs
npm install --prefix .qa-tools --no-save --ignore-scripts playwright@1.61.1 axe-core@4.12.1
.qa-tools/node_modules/.bin/playwright install chromium webkit
```
En Linux CI se utiliza además --with-deps. No incorporar .qa-tools al repositorio.
Terminal 1:
```bash
python3 -m http.server 8765 --bind 127.0.0.1
```
Terminal 2 (bash):
```bash
NODE_PATH="$PWD/.qa-tools/node_modules" node tests/browser-smoke.cjs
NODE_PATH="$PWD/.qa-tools/node_modules" node tests/theory-audit.cjs
```
En PowerShell: establecer `$env:NODE_PATH = (Join-Path $PWD '.qa-tools/node_modules')` y ejecutar los dos comandos node. Usar npx o el ejecutable .cmd correspondiente para instalar los navegadores.
## Integración
Abrir PR. Comprobar que los flujos Browser and accessibility QA y Full theory bank audit corresponden al SHA exacto de la candidata. Si un flujo no se dispara por filtros de ramas o rutas, ejecutarlo expresamente sobre la referencia y confirmar SHA. No fusionar si falla un control aplicable.
Conservar el SHA estable previo. Fusionar mediante PR sin eliminar el historial. No confundir merge con publicación: comprobar Pages, Public release verification y regresión de main. Verificar manualmente el version.json público, la versión mostrada, actualización desde una instalación anterior y una instalación limpia.
## Reversión
Si aparece una incidencia crítica, registrar síntoma, versión, impacto y datos afectados; no pedir borrar los datos del sitio como primera medida. Conservar/exportar copias si es posible. Crear una rama desde main, restaurar exclusivamente los cambios defectuosos desde el último código validado, revisar compatibilidad de datos, asignar una versión de reparación y build superior al desplegado, actualizar cache y activos y ejecutar los mismos controles. Fusionar y verificar Pages. No hacer force-push ni publicar un build menor: el cliente evita retroceder.
## Puertas de 7.0
- Banco y temario: revisión jurídica y docente individual trazable; no solo auditoría estructural.
- Contenidos, textos, audio y activos con inventario y licencia.
- Pruebas físicas Android/iPhone, escritorio, actualización real entre versiones, offline, falta de espacio, copia/restauración.
- Cero defectos críticos o bloqueantes conocidos; riesgos residuales documentados.
- Responsable legal, soporte, privacidad y piloto aceptados.
- Registrar versión, SHA, evidencias CI y resultado del despliegue.
La distribución actual no requiere firma APK/AAB. Las tiendas nativas no forman parte de esta publicación y requieren preparación adicional.

## Regresión de actualización entre versiones
El flujo Browser and accessibility QA carga la 6.9.4 y la versión de la rama en el mismo origen de prueba. Interrumpe la descarga de un activo, comprueba que sigue disponible la versión anterior y vuelve a intentar la actualización. Verifica la conservación de notas, playlists y el simulacro guardado, incluida la recarga sin conexión.

Para reproducir la prueba en local, apunta `PREVIOUS_RELEASE` a un checkout de `6d68536f110fc2334bf411fbbf5b246267b2811b` y ejecuta `node tests/browser-upgrade.cjs` desde el checkout actual con Playwright disponible. La prueba deja pendientes las comprobaciones P04 y P05 en dispositivos físicos.

## Evidencia de cierre del piloto 6.9.7

- Validación móvil confirmada por el titular. Los resultados detallados por modelo y escenario no se proporcionaron. [Registro del piloto](QA-PILOTO.md)
- Banco de 3.000 preguntas con auditoría estructural. Se comprobó que las 169 preguntas de localización constitucional señalan el artículo correcto dentro del corpus incorporado y que sus tres opciones remiten a artículos existentes. El cotejo de las reformas incluyó los arts. 13.2, 49, 69.3 y 135. La nota del art. 69 distingue la entrada en vigor de la reforma y la eficacia electoral diferida. [Constitución consolidada](https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229) · [Reforma del art. 69.3](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-10881)
- También consta el cotejo documental de las 17 preguntas sobre formato de acceso. La aceptación jurídica y docente individual del banco completo sigue abierta. [Registro del cotejo](REVISION-FORMATO-2025.md)
- Perfil contiene el aviso técnico y el contacto confirmado. La política ampliada está preparada para validar los datos operativos del responsable antes de publicarla como definitiva. [Borrador de política](PRIVACIDAD-BORRADOR.md)
