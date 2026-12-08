# Matriz de aceptación en dispositivos reales
Estado inicial: pendiente. No marcar aprobado sin evidencia. Usar datos ficticios y realizar copia antes de pruebas destructivas. Registrar fecha, modelo, SO, navegador, versión/build, pasos, resultado, incidencia y captura cuando proceda.

| ID | Escenario | Resultado esperado |
|---|---|---|
| P01 | Instalación limpia Safari iPhone | Icono, inicio y navegación sin recortes |
| P02 | Instalación limpia Chrome Android | Accesos y navegación operativos |
| P03 | Escritorio Chrome/Edge/Firefox | Teclado, foco y lectura sin solapes |
| P04 | Actualizar desde 6.9.2/6.9.3 | Historial, listas, preferencias y borradores conservados |
| P05 | Cortar red durante actualización | Versión operativa conservada; aviso comprensible |
| P06 | Cerrar y abrir offline | Estudio, banco y biblioteca local utilizables |
| P07 | Guardar audio y escuchar offline | Audio seleccionado disponible; gestión clara si falta |
| P08 | Bloquear pantalla/interrumpir audio | Comportamiento documentado por plataforma |
| P09 | Simulacro, cerrar/reabrir, finalizar | Tiempo y respuestas coherentes; corrección sin duplicar resultado |
| P10 | Psicotécnico y reservas | 80 ordinarios, 5 reservas; puntuación coherente |
| P11 | Inglés mixto y focalizado | 10 ejercicios, corrección y explicación |
| P12 | Spotify configurar/plegar/reabrir | Listas y estado persistentes; enlaces externos |
| P13 | Exportar y restaurar copia de prueba | Progreso recuperado; copia inválida no destruye datos |
| P14 | Dos pestañas con cambios | Aviso, sin sobrescritura silenciosa en caso detectado |
| P15 | Cuota agotada en entorno de prueba | Aviso y exportación; datos previos intactos |
| P16 | Dictado denegado/no disponible | Alternativa escrita operativa |
| P17 | Texto ampliado, orientación y lector de pantalla | Sin pérdida de información ni controles |
| P18 | Sesión prolongada de estudio | Sin bloqueos reproducibles; medir carga y memoria |
| P19 | Alumno piloto resuelve temas y casos | Registrar claridad, dificultad, errores y fuentes dudosas |
| P20 | Contacto/privacidad/créditos | Información visible, verificable y actualizada |

No se considera que la prueba de WebKit automatizada sustituya P01, P04 o P08.

## Confirmación del titular
El titular informó el 9 de diciembre de 2026 que las validaciones en móviles fueron satisfactorias. La confirmación es global y no aporta modelos, versiones del sistema ni resultados individuales por escenario.
