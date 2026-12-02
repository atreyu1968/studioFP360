# Preparación de la aplicación de escritorio

## Arquitectura

Se utiliza Electron para reutilizar el motor HTML/JavaScript validado. Studio mantiene su formato autónomo para el navegador; el paquete de escritorio incorpora `index.html`, `desktop/main.cjs`, `desktop/preload.cjs` y `desktop/bridge.cjs`. Los paquetes de alumnado siguen siendo HTML autocontenido y SCORM 1.2, sin dependencia de Electron.

El proceso principal mantiene un archivo `workspace.json` en la carpeta de datos de la aplicación y una copia de la versión anterior. Los datos no están cifrados: usar una cuenta de equipo protegida, cifrado del disco y copias seguras. Desde 0.3.2, Configuración guarda el perfil, proveedor, modelo y verificador PIN en settings.json, separado de workspace.json. La clave API se cifra mediante safeStorage del sistema; se rechaza el almacenamiento si no hay cifrado seguro (incluido basic_text en Linux). La clave no se devuelve al renderizador ni se incluye en exportaciones. Cambiar proveedor o endpoint elimina la clave anterior. En HTML no se conserva una clave API. La IA es opcional: el modo de prompts funciona en la versión HTML, sin llamadas de red. El puente admite API OpenAI, API compatibles HTTPS y Ollama local, con confirmación y sin enviar automáticamente documentos o datos del alumnado. Antes de transmitir el prompt, el profesor debe comprobar que no contiene información personal o reservada.

## Compilar en cada sistema operativo

Requisitos de desarrollo: Node.js y npm, Python 3, conexión para instalar las dependencias de Electron y las herramientas de empaquetado. Versiones principales declaradas en package.json. Todavía no existe lockfile de dependencias transitivas: generar y revisar package-lock.json en un entorno de compilación conectado antes de una distribución estable.

```bash
python build.py
npm install
npm run test:desktop
npm start
```

En el sistema de destino:

| Sistema | Comando | Resultado previsto |
|---|---|---|
| Windows x64 | `npm run dist:win` | Instalador NSIS EXE y ejecutable portable |
| macOS Intel y Apple Silicon | `npm run dist:mac` | Imágenes DMG x64 y arm64 |
| Linux x64 | `npm run dist:linux` | AppImage y paquete DEB |

Los archivos se generan en `dist/`. En macOS, utilizar un Mac para la compilación, firma y notarización. En Windows, comprobar firma y SmartScreen. Los paquetes Linux requieren las herramientas de empaquetado de la distribución; para AppImage puede ser necesario FUSE. No se garantiza compatibilidad universal hasta las pruebas reales.

No se han generado binarios ni firmado instaladores en esta versión. Los scripts de compilación son una preparación, no una confirmación de que los instaladores se hayan probado. En una versión estable se deberán establecer compilaciones reproducibles y automatizadas por plataforma, versiones, firma, actualizaciones seguras y migraciones de datos.

## Pruebas previas a distribución

1. Instalación limpia y actualización conservando el proyecto anterior.
2. Apertura, importación y guardado de banco, programación, alumnado e informes.
3. Restauración tras cierre y reinicio; recuperación con copia JSON y copia .bak.
4. Exportación HTML, ZIP SCORM, JSON y CSV; vista previa en escritorio.
5. Petición API explícita a un proveedor real autorizado, manejo de errores y cancelación; ninguna clave en registros o exportaciones.
6. Acceso restringido al puente IPC; navegación externa bloqueada; comprobar que documentos no ejecutan contenido activo.
7. Verificar los tres sistemas con datos ficticios antes de distribuir al profesorado.

## Modo portable Windows (0.4.0-rc.2)

El ejecutable portable generado por electron-builder utiliza PORTABLE_EXECUTABLE_DIR para localizar su carpeta original. Crea AulaFP360-datos/workspace.json y conserva una copia anterior workspace.json.bak. No guarda el proyecto en el directorio temporal de extracción. El arranque comprueba que la carpeta es escribible; si falla, no cambia automáticamente a un espacio de trabajo local. La barra superior identifica el guardado en unidad portable.

Para migrar desde una instalación anterior, exporta el proyecto JSON, inicia el ejecutable portable e importa la copia. No se copian proyectos automáticamente. Cierra Studio antes de expulsar el dispositivo. Conserva copias independientes en medios autorizados por el centro.

El perfil docente, verificador del PIN y clave API permanecen en la configuración local del sistema operativo, no en la carpeta portable. Configúralos en cada equipo. Los proyectos e informes del USB no están cifrados por Studio: usa una unidad protegida y respeta las condiciones de custodia del centro. No utilices pendrives sin protección con datos reales de alumnado.

Las pruebas unitarias simulan rutas Windows y verifican escritura y persistencia de archivos en un directorio temporal. Queda pendiente instalar y ejecutar los binarios reales en equipos de destino y comprobar el traslado entre equipos con un dispositivo USB.
