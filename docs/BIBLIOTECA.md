# Biblioteca FP360 · protocolo 1

Menú Biblioteca FP360: conexión, catálogo por módulo/RA/CE/tipo, importación de recursos y selección de ejercicios. Las unidades y módulos usan el importador docente y requieren elegir programación. Portafolios y pruebas se archivan como configuraciones, no se asignan automáticamente. Los expedientes vinculados se comparten por unidad o módulo. Los conflictos de banco revierten la operación. Las plantillas AED desconocidas requieren revisión de compatibilidad.

Compartir: selecciona ejercicios de un único módulo, instrumento activo o unidad/módulo. Revisa licencia, autoría y adjuntos; confirma derechos y soluciones públicas. El servidor devuelve un ID pendiente de moderación. No se envían contraseñas, tokens ni copias completas. La biblioteca debe tener privacidad aprobada.

Servidor fijo: https://biblioteca.redfp360.net/studio-api.php. Sin credenciales. El autoinstalador de Biblioteca pregunta si se desea habilitar Studio HTML local/escritorio (S por defecto) y configura automáticamente FP360_STUDIO_ORIGINS=null, limitado a studio-api.php. No requiere un segundo script. En un LXC ya instalado, descargar el actualizador de Biblioteca y ejecutar `bash update.sh --studio-config --local`. Cualquier origen opaco podría entonces acceder a la API pública; si solo se utiliza el Studio del mismo dominio no es necesario habilitarlo. Para otro sitio HTTPS autorizar su origen exacto; sin wildcard. Si CORS impide conectar, utilizar la web y los importadores existentes. Ver repositorio Fp360biblioteca.

Publicación en rama desarrollo/aed-reconstruccion; no merge a main. Pendientes CI y prueba real con servidor y formatos AED.
