# Calificador de admisiones · Liceo Francés Jean Du Plessis

Aplicación para registrar aspirantes, calificar pruebas de primero a once y generar informes comprensibles para padres y estudiantes. Incluye cuadernillos PDF, recomendaciones de refuerzo y valoración cualitativa de preescolar.

## Acceso

La aplicación usa Supabase Auth. Solo la cuenta institucional autorizada en `admission_staff` puede consultar y guardar datos. No hay registro abierto en la interfaz; la contraseña nunca se incluye en el repositorio. Es necesario confirmar el correo antes del primer ingreso.

Los datos de estudiantes e informes se guardan en Supabase con políticas RLS; este repositorio no contiene una exportación de esos registros. El código, las claves de respuesta y los cuadernillos de prueba son públicos.

## Edición GitHub Pages

`docs/` contiene la edición lista para publicar. En Settings → Pages, usar la rama `main` y la carpeta `/docs`. El `index.html` de la raíz también lleva al acceso institucional si Pages está configurado en `/`.

La edición Pages guarda los nuevos registros e informes en Supabase y genera los PDF de preescolar en el navegador. Los registros históricos del alojamiento anterior en D1 permanecen allí: no se han importado ni publicado en GitHub.

Revisar el mensaje de confirmación de guardado antes de cerrar una evaluación. El contacto por WhatsApp abre el chat; el envío automático de PDF requiere una integración de WhatsApp Business API.

## Desarrollo

Requisitos: Node.js >=22.13.0 y pnpm según `packageManager`.

```sh
pnpm install --frozen-lockfile
pnpm run build:pages
node --test tests/*.test.mjs
```

Después de modificar el código en `public/calificador/`, ejecutar `pnpm run build:pages` y subir también los cambios de `docs/`.

El código original de servidor se conserva en `app/`, `worker/` y `lib/` para el alojamiento Vinext/Cloudflare. GitHub Pages publica archivos estáticos y no ejecuta esas API: `scripts/build-pages.mjs` adapta el acceso a preescolar y su PDF para la edición estática.
