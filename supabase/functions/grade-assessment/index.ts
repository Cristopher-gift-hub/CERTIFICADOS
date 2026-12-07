// Plantilla de Edge Function. Completar y probar antes de producción.
// La clave service_role solo se usa como secreto del entorno Supabase, nunca en React.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return Response.json({ error: "No autorizado" }, { status: 401 });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return Response.json({ error: "Sesión inválida" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body?.trainingId || !Array.isArray(body?.answers)) {
    return Response.json({ error: "Solicitud incompleta" }, { status: 400 });
  }

  // IMPORTANTE:
  // 1. Consultar capacitación publicada y perfil del usuario autenticado.
  // 2. Verificar asistencia registrada antes de permitir emitir certificado.
  // 3. Contar intentos en servidor y aplicar el máximo configurado (2 por defecto).
  // 4. Recuperar claves correctas solo desde servidor; nunca enviarlas al navegador.
  // 5. Calcular nota en servidor, guardar intento y emitir certificado solo si aprueba.
  // Esta plantilla no califica ni emite certificados todavía, para evitar una falsa
  // sensación de seguridad si se despliega sin completar las validaciones.
  return Response.json({
    error: "Función de evaluación pendiente de implementación segura.",
    authenticatedUser: user.id
  }, { status: 501 });
});
