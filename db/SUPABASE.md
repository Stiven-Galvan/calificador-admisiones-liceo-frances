# Base compartida de admisiones

Proyecto: `beqgenuqbusemrqoipfg` (calificaciones admision).

- `admission_staff`: `c.academica@liceofrancesjeanduplessis.com` y `galvansitiven64@gmail.com` tienen acceso activo. El formulario permite iniciar sesión y no ofrece registro. Los demás correos no tienen permisos sobre estudiantes, evaluaciones ni borradores.
- La creación de perfiles desde el cliente está deshabilitada. Cada cuenta debe confirmar su correo mediante el mensaje de Supabase antes del primer ingreso. La contraseña no se incluye en el código.
- `admission_students`: datos del aspirante, acudiente, WhatsApp y colegio de procedencia. Compartidos entre el personal activo.
- `admission_evaluations`: respuestas, resultado y copia del informe. Las valoraciones cualitativas de preescolar no inventan un porcentaje.
- `admission_drafts`: borrador privado por usuario para selección múltiple. Se recupera desde el calificador al iniciar sesión, con internet.
- Todos los accesos al contenido usan RLS. La clave del cliente es pública/publishable; no contiene una clave secreta ni `service_role`.
- El acceso privado del Site se conserva. No se modificó la audiencia ni la base de orientación.
- Los registros anteriores de D1 se mantienen en sus pantallas y API originales. Los informes de preescolar conservan su radicado y su PDF anterior; se guarda además una copia en el historial compartido.
- El guardado final de primaria/bachillerato ocurre al generar el informe, con reintento explícito si falla. No cerrar hasta confirmar el mensaje de guardado.
- La confirmación por correo usa la configuración de Auth del proyecto. Para habilitar altas de personal ajeno al equipo de Supabase puede requerirse un proveedor SMTP propio.
- WhatsApp sigue siendo contacto manual. El envío automático con documento necesita conectar WhatsApp Business API y un proveedor/configuración del número. No hay mensajes marcados como enviados por abrir un enlace.

Verificaciones realizadas: build del Site, TypeScript, pruebas de validación y sesión pendiente, regresión de calificaciones de los 11 grados, políticas contra acceso anónimo, autorización pendiente, autoría y auditor de seguridad de Supabase sin alertas. El ingreso real y los envíos necesitan las cuentas y configuración de la institución.
