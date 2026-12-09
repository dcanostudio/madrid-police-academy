# Familia Opositor Pro · DCanoStudio

Orden inicial acordado el 8 de diciembre de 2026. Orden de ejecución: terminar la aplicación actual (7.0), después Policía Nacional, Bomberos y Conductor EMT Madrid. No anticipar cambios de nombre, estética ni estructura de la aplicación actual antes de cerrar 7.0.

| Producto | Concepto visual | Paleta propuesta |
|---|---|---|
| Opositor Pro Policía Municipal | Royal Police Flow | #101E33, #C6A15B, #F4F4F4, #30465E |
| Opositor Pro Policía Nacional | National Blue | #081C3C, #1758A5, #B82130, #E9EDF3 |
| Opositor Pro · Bomberos | Fire & Rescue | #191A1E, #B32632, #F0A72F, #F3F0E9 |
| Opositor Pro · Conductor EMT Madrid | Urban Mobility | #007BC4, #80C9ED, #122B40, #F5FAFD |

## Principios de arquitectura
- Extraer un motor común después de estabilizar Policía Local Madrid: navegación, sesiones, estadísticas, gamificación, audio, simulacros, importación/exportación, actualización y QA.
- Cada producto conserva identidad, fotografías propias o debidamente licenciadas, contenidos originales, fuentes oficiales, reglas de examen por convocatoria, versión y ámbito de almacenamiento separados. Diseñar la migración de la edición actual sin perder datos; no cambiar su clave de almacenamiento sin migración validada.
- Compartir únicamente contenidos válidos para cada convocatoria; no heredar temarios, tiempos, baremos, calificación ni psicotécnicos sin verificar. Evitar apariencia de aplicación oficial.
- Para Bomberos, concretar cuerpo y ámbito territorial antes de la producción de contenidos. Para Policía Nacional y EMT, confirmar categoría y bases de referencia. No se han creado todavía las aplicaciones nuevas.
- Integrar las cuatro líneas en la web de DCanoStudio cuando proceda.

## Criterios de arranque
Cerrar 7.0 con pruebas de regresión, inventario de activos y fuentes, revisión jurídica/pedagógica, accesibilidad y piloto real. Definir plantillas y contratos de datos antes de crear la segunda aplicación. Las paletas son conceptos aprobados; las imágenes concretas y licencias deben verificarse antes de publicar.

## Actualización del 9 de diciembre
Se adelanta el inicio de Opositor Pro Policía Nacional, Escala Básica, en paralelo al cierre editorial de la 7.0 municipal. La nueva edición dispone de entrada y almacenamiento propios en policia-nacional/.
