# Our Little Universe

> Una historia. Dos personas. Infinitos recuerdos.

Aplicación web privada estilo **Romantic Editorial Scrapbook** construida con React, TypeScript, Tailwind CSS v4 y Supabase.

## Requisitos previos
- Node.js 22+
- Proyecto en [Supabase](https://supabase.com)

## Configuración inicial
1. Copia `.env.example` a `.env` y completa tus credenciales públicas de Supabase:
   ```bash
   VITE_SUPABASE_URL=
   VITE_SUPABASE_ANON_KEY=
   ```
   > **Seguridad:** Nunca agregues la clave `service_role` al frontend.
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Ejecuta el servidor de desarrollo:
   ```bash
   npm run dev
   ```

## Documentación
Consulta el documento maestro completo en [docs/DOCUMENTO_MAESTRO.md](./docs/DOCUMENTO_MAESTRO.md).
