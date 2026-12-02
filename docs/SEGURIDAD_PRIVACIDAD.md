# Seguridad y privacidad — AulaFP360 Studio

## Alcance de la versión candidata
Studio trabaja con archivos locales y, en escritorio, un espacio de trabajo guardado en el directorio de datos de Electron. No es un sistema oficial de registro de calificaciones. El centro debe determinar los procedimientos de custodia, acceso, conservación y eliminación de datos antes de utilizar información real.

## Datos y copias
- Usar identificadores internos del alumnado, no DNI/NIE, y documentos ficticios o anonimizados en actividades.
- Los proyectos, informes, correcciones y copias JSON/ZIP pueden contener datos personales. No están cifrados por defecto. Guardarlos en medios y ubicaciones autorizados por el centro, con permisos y protección del dispositivo.
- El HTML autónomo utiliza almacenamiento del navegador. La persistencia depende del navegador, perfil y ruta del archivo; descargar copias independientes. No confiar exclusivamente en el almacenamiento local.
- El usuario debe separar los paquetes didácticos compartibles de los expedientes individuales de evaluación. Revisar el contenido antes de compartirlo.
- Las calificaciones definitivas se trasladan mediante los procedimientos oficiales del centro.

## Credenciales de IA
- La aplicación de escritorio separa la configuración y las claves del proyecto. Usa Electron safeStorage y rechaza el backend basic_text o la falta de cifrado.
- El cifrado depende del sistema operativo y usuario. No garantiza que un atacante con acceso a la sesión iniciada no pueda usar la clave. No copiar el secreto cifrado a otro equipo esperando que funcione.
- La versión HTML no conserva claves API para uso directo; permite preparar prompts.
- El proveedor compatible debe utilizar HTTPS; Ollama se limita a endpoints de loopback configurados. La capa de escritorio rechaza redirecciones en solicitudes de IA.
- No se realizan solicitudes de corrección automática sin acción del docente. La propuesta requiere revisión antes de aplicarse.

## IA y datos del alumnado
La corrección omite los campos de identificación del informe, pero el propio texto de la respuesta, el enunciado o la rúbrica pueden contener datos personales. Esto **no equivale a anonimización garantizada**. Antes de enviar contenido a un proveedor externo, el docente debe revisar y, si procede, anonimizar el texto y contar con la autorización y las condiciones de tratamiento establecidas por el centro. No enviar información real de alumnado a servicios no autorizados. Preferir un entorno local autorizado cuando proceda. No introducir datos reales en pruebas.

## Supervisión de instrumentos
El HTML supervisado solicita pantalla completa, copias iniciales, periódicas y finales y autorización docente después de interrupciones. El PIN se deriva con PBKDF2-SHA256 y una sal; el verificador viaja en el instrumento, no el PIN en claro. Usar PINs aleatorios largos y no reutilizar contraseñas institucionales. El navegador no certifica que una descarga se haya conservado. El alumnado puede inspeccionar o alterar archivos HTML y JSON, acceder a soluciones contenidas en el paquete o usar otro dispositivo; no es una plataforma de examen de alta seguridad. Los registros de supervisión son indicios, no pruebas concluyentes de fraude. La supervisión offline no equivale a supervisión en SCORM.

## Validación y límites pendientes
La revisión c2b347b superó las pruebas generales, de pantalla y almacenamiento local en Chromium (ejecución 46847564109). Las pruebas de credenciales de escritorio emplean un adaptador de almacenamiento seguro; se requiere comprobación en sistemas operativos reales. Se ha añadido una prueba de pantalla completa y Web Crypto sin adaptadores; su resultado debe verificarse en CI. Las integraciones SCORM se prueban con una API simulada: se requiere prueba en el Campus autorizado. El uso de proveedores de IA reales y la revisión institucional de privacidad quedan fuera de la garantía de estas pruebas. No se afirma certificación normativa ni auditoría externa.
