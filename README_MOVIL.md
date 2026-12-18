# Biblioteca Histórica de Tarija - Aplicación móvil

## Módulos incluidos

- Inicio
- Inicio de sesión con las credenciales existentes de `usuarios`
- Consultar libros impresos y digitales
- Búsqueda por título, autor, ISBN, área y editorial
- Consulta de ejemplares disponibles, prestados y dados de baja
- Visualización de documentos digitales cuando el texto tiene un archivo asociado
- Registro y consulta de préstamos del lector
- Registro e historial de devoluciones
- Mi cuenta con los datos personales asociados al usuario

## Dirección del backend

La dirección y el puerto se configuran únicamente en:

`src/app/core/api.config.ts`

Para probar en el navegador de la misma computadora se usa:

`http://localhost:8081/api`

Para probar desde un teléfono físico, cambia solamente `localhost` por la dirección IP local de la computadora que ejecuta Spring Boot. Conserva el puerto `8081` y el sufijo `/api`.

## Preparación del backend

El directorio `BACKEND_MOVIL` contiene los archivos completos que debes copiar al proyecto Spring Boot, respetando exactamente sus rutas. Los archivos reemplazados son `AuthController.java`, `SecurityConfig.java` y `DevolucionService.java`. Los otros dos archivos son nuevos: `AppMovilController.java` y `MobileSessionStore.java`.

No se modifican controladores ni componentes del frontend web. Se conserva el puerto 8081 y las tablas actuales de PostgreSQL. No se requiere ejecutar cambios SQL adicionales para estos módulos.

El endpoint de login mantiene la respuesta existente (`success` y `usuario`) y añade un token para la aplicación móvil. Los endpoints privados de la aplicación validan ese token. El catálogo es de solo lectura y utiliza las relaciones reales `textos` -> `escriben` -> `autores`; `textos.coda` se usa como área, no como autor.

La corrección de `DevolucionService` actualiza la disponibilidad del ejemplar cuando se registra una devolución. Es una corrección del servicio compartido por el backend y no requiere cambios en las pantallas web.

## Requisitos y ejecución

El proyecto utiliza las versiones de Angular e Ionic que ya estaban en el ZIP original. Instala una versión de Node compatible con Angular 22 (Node 22.22.3 o posterior dentro de la rama 22, o una versión 24 compatible).

Desde la carpeta del proyecto:

```bash
npm ci
npm start -- --port 8100
```

Abre `http://localhost:8100`.

Inicia primero Spring Boot en el puerto 8081 y verifica que PostgreSQL esté encendido y que la base de datos `Biblioteca` tenga los datos y relaciones ya registrados.

## Aplicación Android

El ZIP conserva el proyecto Ionic con Capacitor. Después de instalar las dependencias, si todavía no tienes la plataforma Android agregada, ejecuta:

```bash
npm install @capacitor/android
npx cap add android
npm run build
npx cap sync android
npx cap open android
```

Para ejecutar en un dispositivo físico, configura la IP local del equipo en `src/app/core/api.config.ts`; `localhost` dentro del teléfono se refiere al propio teléfono, no a tu computadora.

## Base de datos

El archivo SQL proporcionado se tomó como referencia para los nombres reales de las tablas y columnas. No vuelvas a ejecutar el script de creación inicial sobre una base que ya contiene registros: incluye creación de tablas e inserciones de datos de ejemplo.
