# Separación de productos — requisito obligatorio
Cada edición es una aplicación independiente; no existe un selector de oposiciones ni un campus global accesible por alumnos.
Core y los bancos maestros son herramientas privadas de desarrollo, no componentes que deban incluirse en el artefacto publicado. Una rama no es un artefacto de distribución.
## Contrato de compilación
- Una sola edición por directorio de salida, con una lista explícita de archivos. No publicar la raíz del repositorio ni incluir otras carpetas de ediciones, herramientas, inventarios, material pendiente o excluido.
- Un nombre e icono PWA, un manifiesto, una URL de instalación con ámbito propio, un service worker, claves de progreso y audio independientes. Conservar mpa-campus en Municipal.
- Mismo código funcional e interfaz base, con variantes de identidad y configuración; datos y reglas de la convocatoria aislados. No ocultar contenido ajeno por CSS ni confiar en un filtro en el navegador: excluirlo del paquete.
- Compartir únicamente preguntas, fichas y audios con alcance y revisión aprobados. No incluir national-candidates, national-review ni el banco maestro completo en una versión distribuible.
- El motor no ofrece enlaces ni navegación a otras oposiciones. El sitio corporativo puede presentar los productos por separado.
- Las copias de seguridad y las actualizaciones deben identificar la edición y rechazar datos ajenos; mantener compatibilidad de datos existentes de Municipal mediante migración verificada.
## Criterios de autorización
Inspección de artefacto y rutas, revisión de contenido, pruebas de paridad funcional, aislamiento de almacenamiento y cachés en el mismo origen, instalación física iOS y Android, prueba offline y actualización sin pérdida de datos.
Todas las ediciones tienen releaseAllowed=false hasta completar estos controles. Esta declaración no es un bloqueo de infraestructura ni de GitHub Pages; no publicar manualmente. El validador adjunto es un primer control de metadatos de distribución, no certifica contenido ni sustituye las pruebas.
