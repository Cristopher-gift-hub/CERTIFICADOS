# PANA SST — Sistema de Evaluación y Certificación

Aplicación inicial independiente para gestionar evaluaciones de capacitaciones SST de Grupo PANA.

## Incluye en esta versión 0.1
- Interfaz para trabajador y administrador (selector de vistas de demostración).
- Catálogo inicial de capacitaciones.
- Cuestionario de ejemplo de 10 preguntas sobre EPP.
- Nota calculada sobre 20; aprobación desde 14/20 (70%).
- Máximo de 2 intentos por trabajador y capacitación.
- Certificado de demostración con código único y QR.
- Panel con indicadores, historial y exportación CSV.
- Esquema inicial PostgreSQL para Supabase.

## IMPORTANTE: modo demostración
La interfaz inicial guarda datos en `localStorage` del navegador. Esto sirve para probar el flujo, pero:
- No comparte información entre dispositivos ni sedes.
- No es una base de datos central.
- No constituye un control de identidad ni evita manipulación local.
- El certificado de esta demo NO debe usarse como certificado oficial de capacitación.
- La validación QR funciona únicamente dentro de la misma instalación/navegador demo; falta desplegar una página pública conectada a Supabase.

## Requisitos
- Node.js 20 o superior
- npm

## Ejecutar localmente
```bash
npm install
npm run dev
```
Abre la URL que indique Vite, normalmente http://localhost:5173.

## Publicar el código
1. Crea un repositorio privado en GitHub.
2. Sube el contenido de esta carpeta.
3. Conecta el repositorio a Vercel.
4. Configura el comando de build `npm run build` y carpeta `dist`.

## Conectar Supabase
1. Crea un proyecto en Supabase.
2. Ejecuta `supabase/migrations/001_initial_schema.sql` desde SQL Editor.
3. Configura autenticación y perfiles.
4. Define políticas RLS completas para cada tabla y prueba el acceso con cuentas worker y admin.
5. Implementa la Edge Function de calificación. La plantilla actual devuelve 501 deliberadamente: todavía no califica.
6. Conecta el frontend con Supabase usando `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
7. Nunca pongas la clave `service_role` en el frontend.

## Reglas de negocio acordadas
- Nota mínima inicial: 14/20.
- Máximo inicial: 2 intentos por trabajador y capacitación.
- El backend debe recalcular la nota con las respuestas correctas guardadas en servidor.
- No se debe emitir certificado solo por una nota manipulable en el navegador.
- Recomendación de operación: registrar asistencia y evidencia de capacitación antes de habilitar evaluación/certificado.

## Próxima iteración recomendada
1. Autenticación real y roles.
2. Carga masiva de trabajadores y sedes.
3. Editor de preguntas y alternativas en panel administrador.
4. Evaluación aleatoria desde banco de preguntas.
5. Calificación server-side y control transaccional de intentos.
6. Certificado PDF definitivo, almacenamiento privado y QR público de verificación.
7. Registro de asistencia, duración, expositor y evidencia.
8. Reportes Excel por sede, periodo y capacitación.

## Nota documental
El certificado emitido por la empresa es evidencia interna de una capacitación efectivamente realizada; no debe presentarse como acreditación o certificación oficial del Estado. Conservar además los registros de asistencia, contenido, duración, expositor y evaluación.
