# DOCUMENTO MAESTRO v1.0 — Our Little Universe

> **Una historia. Dos personas. Infinitos recuerdos.**
> Versión 1.0 · 04/12/2026

| Propiedad | Definición |
| :--- | :--- |
| **Nombre** | Our Little Universe |
| **Tipo** | Aplicación web privada |
| **Idioma** | Español |
| **Usuarios** | Dos personas |
| **Permisos** | Ambos pueden crear y editar |
| **Fotografías** | Ambos pueden subir contenido |
| **Portada** | Fotografía principal de la pareja |
| **Estilo** | Romantic Editorial Scrapbook |
| **Propósito** | Conservación permanente de recuerdos |
| **Stack** | React + TypeScript + Supabase |

---

## 1. Visión y objetivo del proyecto

### 1.1. Descripción
**Our Little Universe** es una aplicación web privada diseñada para almacenar, organizar y revivir los recuerdos de una pareja mediante una experiencia visual, romántica e interactiva.

La aplicación permitirá que dos personas construyan conjuntamente un archivo digital de su historia, registrando fotografías, videos, audios, cartas, fechas especiales, viajes y objetivos futuros.

No será simplemente una galería fotográfica, sino un espacio narrativo donde cada recuerdo tendrá contexto, fecha, contenido multimedia y significado.

### 1.2. Objetivo general
Desarrollar una aplicación web responsive, segura y escalable que permita a dos usuarios gestionar conjuntamente sus recuerdos y conservarlos a largo plazo mediante almacenamiento estructurado, exportaciones y mecanismos de respaldo.

### 1.3. Objetivos específicos
- Crear una experiencia visual romántica y consistente.
- Organizar los recuerdos mediante capítulos cronológicos.
- Permitir la carga y administración compartida de fotografías.
- Incorporar cartas, música, viajes y fechas especiales.
- Garantizar que solo los dos integrantes autorizados accedan al álbum.
- Diseñar una arquitectura que permita incorporar funcionalidades futuras.
- Facilitar la recuperación y exportación de los recuerdos.

### 1.4. Principios del proyecto
- **Intimidad:** Solo dos usuarios autorizados.
- **Permanencia:** Respaldo y exportación.
- **Simplicidad:** Navegación intuitiva.
- **Emoción:** Experiencias visuales significativas.
- **Colaboración:** Ambos administran el álbum.
- **Consistencia:** Diseño uniforme.
- **Seguridad:** Protección de datos y archivos.

---

## 2. Alcance funcional

### Nivel 1 — MVP (Obligatorio)
- Autenticación de dos usuarios.
- Portada personalizada.
- Capítulos.
- Galería.
- Gestión de recuerdos.
- Línea de tiempo.
- Fechas especiales.
- Cartas.
- Música mediante enlaces.
- Diseño responsive.

### Nivel 2 — Experiencia multimedia (Ampliación)
- Videos.
- Notas de voz.
- Viajes y mapas.
- Bucket List.
- Presentaciones fotográficas.
- Frasco de recuerdos.

### Nivel 3 — Experiencias especiales (Futuro)
- Cápsulas del tiempo.
- Un día como hoy.
- Resumen anual.
- Cartas programadas.
- Exportación integral del álbum.

### Fuera del alcance inicial
- Aplicación nativa Android/iOS.
- Publicación pública de recuerdos.
- Integración con redes sociales.
- Mensajería instantánea.
- Inteligencia artificial para generar recuerdos.

---

## 3. Requisitos funcionales (RF)

### 3.1. Autenticación y usuarios
- **RF-001** (Alta): El sistema permitirá iniciar sesión mediante credenciales.
- **RF-002** (Alta): El sistema permitirá cerrar sesión.
- **RF-003** (Alta): El sistema permitirá recuperar el acceso a una cuenta.
- **RF-004** (Alta): El sistema permitirá asociar únicamente dos usuarios al álbum.
- **RF-005** (Alta): Ambos usuarios podrán administrar el contenido.
- **RF-006** (Crítica): El sistema impedirá el acceso a usuarios no autorizados.
- **RN-AUT-001:** Un álbum tendrá como máximo dos integrantes activos.
- **RN-AUT-002:** No se permitirá acceder a un álbum por el simple hecho de conocer su identificador.

### 3.2. Portada y página principal
- **RF-007** (Alta): Mostrar una fotografía principal de la pareja.
- **RF-008** (Alta): Mostrar el nombre personalizado del álbum.
- **RF-009** (Alta): Mostrar una dedicatoria de bienvenida.
- **RF-010** (Alta): Mostrar el contador desde la fecha de inicio configurada.
- **RF-011** (Media): Mostrar recuerdos destacados.
- **RF-012** (Media): Mostrar el último recuerdo agregado.

### 3.3. Capítulos
- **RF-013** (Alta): Crear capítulos.
- **RF-014** (Alta): Editar capítulos.
- **RF-015** (Alta): Eliminar capítulos con confirmación.
- **RF-016** (Alta): Ordenar capítulos.
- **RF-017** (Media): Asignar portada y descripción a cada capítulo.
- **RF-018** (Alta): Consultar recuerdos pertenecientes a un capítulo.
- **RN-CAP-001:** Cada capítulo pertenece a un único álbum.
- **RN-CAP-002:** Eliminar un capítulo no debe eliminar accidentalmente sus recuerdos. Se solicitará confirmación y se definirá una política de reasignación o eliminación explícita.

### 3.4. Recuerdos y fotografías
- **RF-019** (Alta): Registrar recuerdos.
- **RF-020** (Alta): Editar recuerdos.
- **RF-021** (Alta): Eliminar recuerdos.
- **RF-022** (Alta): Asociar fecha y descripción.
- **RF-023** (Alta): Asociar un recuerdo a un capítulo.
- **RF-024** (Alta): Subir fotografías.
- **RF-025** (Alta): Permitir subir varias fotografías.
- **RF-026** (Alta): Mostrar fotografías en galería.
- **RF-027** (Alta): Abrir fotografías ampliadas.
- **RF-028** (Media): Marcar recuerdos como favoritos.
- **RF-029** (Media): Filtrar por fechas y categorías.
- **RF-030** (Media): Identificar al usuario que creó o modificó el recuerdo.
- **RN-MEM-001:** La fecha del recuerdo será independiente de la fecha de creación del registro.
- **RN-MEM-002:** El sistema conservará los archivos originales cuando sea técnicamente posible.
- **RN-MEM-003:** Las imágenes deberán validarse por tipo y tamaño antes de almacenarse.

### 3.5. Línea de tiempo
- **RF-031**: Mostrar recuerdos ordenados cronológicamente.
- **RF-032**: Permitir consultar recuerdos antiguos.
- **RF-033**: Agrupar recuerdos por año y período.
- **RF-034**: Acceder al detalle del recuerdo desde la línea de tiempo.

### 3.6. Fechas especiales
- **RF-035**: Registrar fechas especiales.
- **RF-036**: Editar y eliminar fechas.
- **RF-037**: Mostrar aniversarios y cumpleaños.
- **RF-038**: Calcular días restantes para una fecha futura.
- **RF-039**: Mostrar recordatorios dentro de la aplicación.

### 3.7. Cartas
- **RF-040**: Crear cartas.
- **RF-041**: Editar cartas.
- **RF-042**: Eliminar cartas.
- **RF-043**: Mostrar cartas mediante sobres interactivos.
- **RF-044**: Asociar una categoría o motivo de apertura.
- **RF-045**: Permitir marcar cartas como favoritas.

### 3.8. Música
- **RF-046**: Registrar canciones mediante enlaces externos.
- **RF-047**: Registrar título y artista.
- **RF-048**: Agregar una descripción sentimental.
- **RF-049**: Organizar canciones por categorías.
- **RF-050**: Abrir la canción en su plataforma correspondiente.

### 3.9. Viajes y futuro (Ampliación)
- **RF-051**: Crear registros de viajes.
- **RF-052**: Asociar destinos y fechas.
- **RF-053**: Asociar recuerdos a viajes.
- **RF-054**: Crear objetivos compartidos.
- **RF-055**: Editar y eliminar objetivos.
- **RF-056**: Marcar objetivos como completados.
- **RF-057**: Asociar fotografías a objetivos cumplidos.

---

## 4. Requisitos no funcionales (RNF)
- **RNF-001 Seguridad:** Todas las consultas privadas deben estar protegidas por RLS.
- **RNF-002 Privacidad:** Solo los dos integrantes autorizados acceden al contenido.
- **RNF-003 Responsive:** Adaptación a móviles, tablets y escritorio.
- **RNF-004 Rendimiento:** Carga progresiva de imágenes y paginación.
- **RNF-005 Disponibilidad:** Proveedores con disponibilidad y respaldo documentados.
- **RNF-006 Usabilidad:** Navegación clara y consistente.
- **RNF-007 Accesibilidad:** Contraste adecuado, teclado y textos alternativos.
- **RNF-008 Mantenibilidad:** Código organizado por funcionalidades.
- **RNF-009 Escalabilidad:** Permitir incorporar nuevas secciones.
- **RNF-010 Compatibilidad:** Soporte para Chrome, Firefox, Edge y Safari modernos.
- **RNF-011 Integridad:** Evitar relaciones inválidas y modificaciones inconsistentes.
- **RNF-012 Conservación:** Exportaciones y copias de seguridad independientes.
- **RNF-013 Multimedia:** Validar archivos y optimizar versiones de visualización.
- **RNF-014 Experiencia:** Animaciones fluidas y opción de movimiento reducido.
- **RNF-015 Protección:** Nunca exponer claves administrativas en el navegador.

---

## 5. Arquitectura del sistema

### 5.1. Stack tecnológico
- **Frontend:** React + TypeScript (Strict) + Vite + Tailwind CSS v4 + Motion + React Router
- **Formularios y validación:** React Hook Form + Zod
- **Estado remoto y utilidades:** TanStack Query + Lucide React + date-fns + Sonner
- **Backend y despliegue:** Supabase (PostgreSQL, Auth, Storage) + Vercel

### 5.2. Arquitectura por capas
1. **Presentation Layer:** Pages · Components · Layouts · Forms
2. **Application Layer:** Hooks · Queries · Mutations · Use Cases
3. **Domain Layer:** Entities · Types · Business Rules · Validation
4. **Infrastructure Layer:** Supabase · Storage · Auth · External Services

---

## 6. Diseño UX/UI — Sistema visual

| Token | Valor |
| :--- | :--- |
| `--color-background` | `#F7F1E9` |
| `--color-surface` | `#FFFFFF` |
| `--color-primary` | `#E9D3D1` |
| `--color-secondary` | `#80645B` |
| `--color-text` | `#292522` |
| `--color-muted` | `#9A8980` |

**Tipografías:** `Playfair Display` (títulos) y `DM Sans` (textos e interfaz).

---

## 7. Plan de implementación — Sprints
- **Sprint 0:** Preparación del proyecto
- **Sprint 1:** Identidad visual y autenticación
- **Sprint 2:** Portada y navegación
- **Sprint 3:** Capítulos
- **Sprint 4:** Recuerdos y galería
- **Sprint 5:** Línea de tiempo y fechas
- **Sprint 6:** Cartas y música
- **Sprint 7:** Viajes y Bucket List
- **Sprint 8:** Multimedia y experiencias especiales
- **Sprint 9:** Conservación y lanzamiento

---

# ACTUALIZACIÓN: MODO LIBRO (v1.2)

## A. Concepto de diseño

**Our Little Universe — Modo Libro** es una experiencia interactiva que simula un libro fotográfico editorial. No muestra datos en tarjetas, sino que permite recorrer la historia como si se leyera un libro creado por ambos.

Principio: cada página debe sentirse como un recuerdo, no como una pantalla de administración.

Dirección visual:
- Papel y textura: crema, marfil, grano sutil.
- Fotografía: cálidas, analógicas, B/N, composiciones espontáneas.
- Tipografía: serif elegante para títulos/textos íntimos; sans-serif para controles.
- Detalles: notas manuscritas, fechas, dibujos, cintas, fotos superpuestas.

Paleta:
| Elemento | Color |
| :--- | :--- |
| Fondo exterior | `#E8E1D6` |
| Papel principal | `#F8F4EC` |
| Papel secundario | `#EFE8DC` |
| Texto principal | `#302A26` |
| Texto secundario | `#8A7C70` |
| Acento romántico | `#A66B67` |
| Detalles dorados | `#B69A72` |

## B. Estructura del libro (11 secciones)

01. Nuestra historia — portada con foto principal, título, fecha de inicio.
02. Para nosotros — dedicatoria central.
03. Así empezó todo — cómo se conocieron, primeros recuerdos.
04. Los protagonistas — dos perfiles, biografías.
05. Nuestra línea del tiempo — hitos y aniversarios.
06. Pequeños momentos — galería, anécdotas, videos, notas de voz.
07. Lugares que vivimos — viajes, destinos, historias.
08. Cartas para nosotros — cartas privadas, mensajes.
09. Nuestra banda sonora — canciones importantes.
10. Lo que nos espera — sueños y planes pendientes.
11. Continuará... — foto final, resumen, mensaje de cierre.

## C. Navegación

- Escritorio: libro abierto (doble página), lomo central, sombras, flechas laterales, índice desplegable, progreso, lightbox.
- Móvil: una página por pantalla, swipe horizontal, flechas discretas, índice accesible.

Animaciones con Motion (transición editorial fluida; flip realista solo si aporta valor).

## D. Arquitectura: dos experiencias, una fuente de datos

- Modo Libro: leer, explorar, recordar.
- Espacio personal: crear, editar, organizar.
- Misma fuente: Supabase (PostgreSQL, Storage, Auth + RLS).
- No duplicar tablas (`book_memories`, etc.). El libro consume los mismos datos.

Estructura frontend:
```
src/
├── features/          # lógica de negocio
├── experiences/
│   ├── book/          # presentación editorial
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   └── services/
│   └── personal-space/
└── shared/
```

## E. Roadmap actualizado

Sprints 0–4 se conservan sin cambios.

| Sprint | Nombre | Cambio |
| :--- | :--- | :--- |
| 0 | Preparación del proyecto | Sin cambios |
| 1 | Autenticación y privacidad | Sin cambios |
| 2 | Portada y navegación | Sin cambios |
| 3 | Capítulos y estructura narrativa | Sin cambios |
| 4 | Recuerdos, fotografías y galería | Sin cambios |
| 5 | Línea de tiempo, fechas y base editorial | Se amplía |
| 5.5 | Integración del Modo Libro | Nuevo hito |
| 6 | Cartas y música | Añade páginas editoriales |
| 7 | Viajes y Bucket List | Añade páginas editoriales |
| 8 | Multimedia y experiencias especiales | Añade experiencias al libro |
| 9 | Conservación, seguridad y lanzamiento | Audita ambas experiencias |

### Sprint 5 ampliado
Funcionalidad original se conserva (timeline, special_dates, calendario, contadores, próximos eventos en portada). Se añade:
- Módulo `experiences/book/` con componentes base: BookShell, BookSpread, BookPage, BookNavigation, BookIndex, BookProgress, BookCover, BookLightbox.
- Navegación responsive (escritorio doble página, móvil página individual).
- Tokens visuales editoriales.
- Primeras páginas conectadas a datos reales: Nuestra historia, Dedicatoria, Así empezó todo, Los protagonistas, Nuestra línea del tiempo, Pequeños momentos, Fechas importantes.

### Sprint 5.5 — Integración del Modo Libro
Objetivo: validar la experiencia completa antes de ampliar las 11 secciones.
Alcance: portada real, dedicatoria editable, "Así empezó todo", "Pequeños momentos", línea del tiempo, calendario, índice y navegación, responsive, transiciones con Motion.
Criterio de cierre: ambos usuarios entran al libro, lo navegan y visualizan información real de Supabase.

### Sprint 6 ampliado
Añade páginas editoriales: Cartas para nosotros (sobres animados, vista de lectura), Nuestra banda sonora (canciones agrupadas, canción destacada, enlaces externos).

### Sprint 7 ampliado
Añade páginas editoriales: Lugares que vivimos (composición por viaje, collage, recuerdos vinculados, mapa opcional), Lo que nos espera (bucket list agrupada, completados, fotos asociadas).

### Sprint 8 ampliado
Videos (foto de portada con reproducción al abrir), notas de voz (reproductores integrados), frasco de recuerdos (elemento interactivo), un día como hoy (página especial), cápsulas del tiempo (sobres bloqueados), resumen anual (revista editorial).

### Sprint 9 ampliado
Controles adicionales del libro: nunca expone datos de otro álbum, fotos privadas con URLs firmadas, cartas programadas no se revelan anticipadamente, enlaces externos seguros, imágenes progresivas, responsive, exportación incluye datos para reconstruir la experiencia editorial.

## F. Reglas nuevas permanentes

1. Una sola fuente de datos: el Modo Libro y el Espacio personal consumen los mismos datos de Supabase.
2. Sin duplicación: no crear tablas para almacenar nuevamente recuerdos, fotos, cartas o viajes solo por mostrarlos en el libro.
3. Separación de responsabilidades: las funcionalidades de negocio no dependen de los componentes visuales del libro.
4. Diseño editorial consistente: cada página mantiene la identidad visual con composición propia.
5. Responsive desde el inicio.
6. Datos reales: no usar contenido de demostración en páginas terminadas.
7. Privacidad: todas las páginas respetan RLS y restricciones existentes.
8. Personalización progresiva: inicialmente portada, dedicatoria y contenido; editor avanzado fuera del MVP.

## G. Dependencias actualizadas

```
Sprint 0 → Sprint 1 → Sprint 2 → Sprint 3 → Sprint 4 → Sprint 5 → Sprint 5.5 → Sprint 6 → Sprint 7 → Sprint 8 → Sprint 9
```

## H. Próximo paso

Antes de construir las 11 páginas, cerrar Sprint 5 con sus funcionalidades originales y añadir tres tareas de preparación:
1. Definir el diseño visual definitivo del libro.
2. Definir el contrato de datos que necesita cada página.
3. Definir cómo convivirán las rutas del libro y las del Espacio personal.

También comprobar que capítulos, recuerdos, imágenes y consultas funcionan realmente antes de integrar el libro.

---

# GUÍA DE EJECUCIÓN — SPRINTS 0 AL 9

> React + TypeScript + Supabase · Versión 1.1

## 0. Metodología de trabajo

Cada sprint sigue este ciclo:

1. Análisis: definir qué vamos a construir y sus reglas.
2. Diseño: definir cómo se verá y cómo funcionará.
3. Backend: preparar base de datos, seguridad y servicios.
4. Frontend: implementar componentes y pantallas.
5. Integración: conectar la interfaz con Supabase.
6. Pruebas: comprobar escenarios normales y errores.
7. Cierre: documentar, revisar Git y validar criterios.

Convenciones:

- Un sprint puede ocupar varios días; no se fijan fechas artificiales.
- Cada funcionalidad tendrá su propia rama o conjunto de commits identificables.
- Las migraciones SQL serán versionadas.
- No se modificará directamente la base de producción.
- No se avanza si quedan errores críticos de seguridad o integridad.
- Cada sprint deberá dejar una versión ejecutable.

Herramientas de trabajo:

| Herramienta | Utilización |
| :--- | :--- |
| VS Code | Desarrollo |
| Git + GitHub | Control de versiones |
| Node.js + npm | Entorno de ejecución |
| React + TypeScript | Frontend |
| Supabase | Backend |
| DBeaver o Supabase SQL Editor | Consultas SQL |
| Chrome DevTools | Depuración |
| Vitest | Pruebas unitarias |
| Playwright | Pruebas de usuario |

---

## Sprint 0 — Preparación del proyecto

**Fundacional**

Objetivo: preparar el entorno de desarrollo, inicializar el repositorio y dejar una estructura organizada para desarrollar los siguientes módulos.

### 0.1 Crear el repositorio

En GitHub: crear repositorio privado `our-little-universe`, agregar README, configurar `.gitignore` para Node, clonar.

```bash
git clone https://github.com/TU_USUARIO/our-little-universe.git
cd our-little-universe
```

### 0.2 Crear el proyecto React

```bash
npm create vite@latest . -- --template react-ts
npm install
npm run dev
```

### 0.3 Instalar dependencias

Principales: `react-router-dom`, `@supabase/supabase-js`, `@tanstack/react-query`, `react-hook-form zod @hookform/resolvers`, `motion`, `lucide-react`, `date-fns`, `sonner`.

Desarrollo: `tailwindcss @tailwindcss/vite`, `vitest @testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `playwright @playwright/test`.

### 0.4 Configurar Tailwind CSS v4

`vite.config.ts` con plugins React y Tailwind. `src/styles/index.css` con `@import "tailwindcss"` y variables CSS. Importar estilos desde `main.tsx`.

### 0.5 Estructura de carpetas

`src/` con `app/`, `components/`, `features/`, `lib/`, `services/`, `schemas/`, `types/`, `hooks/`, `utils/`, `styles/`.

### 0.6 TypeScript estricto

`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`.

### 0.7 Variables de entorno

`.env.example` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. `.env.local` con valores reales, ignorado por Git.

### 0.8 Git

Commits con convención: `feat`, `fix`, `refactor`, `style`, `test`, `chore`.

Entregables: repositorio privado, proyecto React ejecutable, TypeScript configurado, Tailwind funcionando, dependencias instaladas, estructura de carpetas, variables de entorno, README inicial.

Criterios de aceptación: `npm run dev` funciona, `npm run build` funciona, sin errores TypeScript, Tailwind aplica estilos, variables sensibles no en Git, proyecto en GitHub.

---

## Sprint 1 — Autenticación y privacidad

**Crítico**

Objetivo: permitir que únicamente dos personas autorizadas accedan al mismo álbum.

### 1.1 Crear proyecto Supabase

Proyecto `our-little-universe-dev`, región cercana a Perú, contraseña segura, guardar URL y clave pública. Cliente en `src/lib/supabase/client.ts`.

### 1.2 Diseñar autenticación

Cuentas independientes por persona. Registro inicial del propietario, inicio de sesión, cierre de sesión, recuperación de contraseña, persistencia de sesión, verificación de usuario autenticado. Incorporación del segundo usuario mediante invitación de un solo uso con token aleatorio, vencimiento y estado de utilización, validada en servidor.

### 1.3 Primeras tablas

Migración `001_initial_schema.sql`: `couples`, `couple_members`, `couple_invitations`.

### 1.4 RLS

Activar RLS en todas las tablas privadas. Función auxiliar `public.is_couple_member(couple_id)`. Políticas para consultar/modificar álbum, consultar integrantes, gestionar invitaciones. El límite de dos integrantes se implementa en servidor, no en el navegador.

### 1.5 Servicios de autenticación

`features/auth/` con páginas, componentes, servicios, hooks y tipos. Funciones: `signIn`, `signUp`, `signOut`, `resetPassword`, `getCurrentUser`.

### 1.6 Estado de autenticación

Sesión activa, inexistente, carga inicial, expirada, error. No se guardan contraseñas manualmente ni se implementa JWT propio.

### 1.7 Proteger rutas

`/login`, `/register`, `/forgot-password`, `/invite/:token`, `/app`. La ruta `/app` comprueba sesión, pertenencia al álbum y estado válido del álbum.

### 1.8 Diseño de autenticación

Fondo crema, fotografía romántica discreta, logo, campos de correo y contraseña, botón de ingreso, recuperación, mensajes de error elegantes.

Pruebas obligatorias: usuario 1 inicia sesión, usuario 2 inicia sesión, usuario no autorizado intenta entrar, consulta de álbum ajeno, modificación de datos ajenos, invitación vencida, invitación usada dos veces, tercer integrante, sesión expirada.

Entregables: autenticación funcional, álbum creado, dos usuarios asociados, sistema de invitaciones, RLS validado, protección de rutas, pruebas de seguridad iniciales.

Criterios de aceptación: los dos usuarios pueden ingresar, ambos acceden al mismo álbum, no existe acceso público, el tercer usuario no puede incorporarse, las invitaciones no se reutilizan, las políticas RLS funcionan incluso usando la API directamente.

---

## Sprint 2 — Portada y navegación

**Experiencia principal**

Objetivo: construir la primera versión visual del álbum, donde ambos usuarios puedan entrar y navegar por sus secciones.

### 2.1 Rutas

`/app` Inicio, `/app/story` Nuestra historia, `/app/gallery` Galería, `/app/timeline` Línea de tiempo, `/app/dates` Fechas especiales, `/app/letters` Cartas, `/app/music` Música, `/app/trips` Viajes, `/app/bucket-list` Nuestro futuro, `/app/settings` Configuración. Rutas no implementadas muestran "próximamente".

### 2.2 Layout principal

`components/layout/` con `AppLayout`, `Sidebar`, `MobileNavigation`, `Header`, `PageContainer`, `UserMenu`. Escritorio: sidebar izquierda, logo, navegación vertical, info de usuario, cerrar sesión, contenido central. Móvil: header compacto, navegación inferior o menú desplegable, botón flotante para crear recuerdos, contenido en una columna.

### 2.3 Componentes reutilizables

`components/ui/`: Button, Input, Textarea, Modal, ConfirmDialog, Skeleton, EmptyState, ErrorState, LoadingState, PageHeader, Tooltip.

`components/scrapbook/`: PolaroidCard, MemoryCard, DecorativeTape, PaperCard, SectionTitle, HeartDecoration.

### 2.4 Portada

`features/home/pages/HomePage.tsx`. Mostrar: fotografía principal, nombre "Our Little Universe", dedicatoria, contador de tiempo, botón para recorrer la historia, último recuerdo agregado, próxima fecha especial si existe.

### 2.5 Contador

`features/home/` con `RelationshipCounter`, `useRelationshipDuration`, `calculateDuration`. Fecha inicial de `couples.relationship_start`. Muestra años, meses y días usando fechas de calendario y zona horaria coherente, no dividiendo milisegundos por 30 días.

### 2.6 Configuración de portada

Pantalla para cambiar: nombre del álbum, dedicatoria, fecha de inicio, fotografía principal (referencia a archivo de Storage, no imagen directa en tabla).

### 2.7 Consultas

`features/home/services/home.service.ts`, `features/home/hooks/useHomeData.ts`. Recuperar datos del álbum, fotografía de portada, últimos recuerdos, próxima fecha especial. Usar TanStack Query.

Pruebas: contador muestra fecha correcta, cambio de dedicatoria persiste, cambio de portada se refleja, layout en celular, navegación sin sesión, pantalla de inicio con álbum sin recuerdos.

Entregables: layout responsive, sidebar, navegación móvil, portada funcional, contador, configuración básica, componentes visuales reutilizables.

Criterios de aceptación: ambos usuarios ven el mismo álbum, ambos pueden actualizar la dedicatoria, portada configurable, contador funciona, sin desbordamiento horizontal, navegación funciona en todas las rutas.

---

## Sprint 3 — Capítulos y estructura narrativa

**Nuestra historia**

Objetivo: organizar la relación en capítulos que representen las etapas de su historia.

### 3.1 Tabla chapters

Migración `003_create_chapters.sql`. Campos: id, couple_id, title, description, position, start_date, end_date, cover_media_id, created_at, updated_at. Restricciones: position >= 0, end_date >= start_date, pareja debe existir, usuario debe pertenecer a la pareja.

### 3.2 Capítulos iniciales (plantilla sugerida)

1. El comienzo, 2. Nuestras primeras veces, 3. Nuestra historia, 4. Aventuras juntos, 5. Pequeños momentos, 6. Hasta hoy. Sugeridos, no obligatorios.

### 3.3 CRUD

`features/chapters/` con páginas, componentes, servicios, hooks, schemas y types. Funciones: `getChapters`, `getChapterById`, `createChapter`, `updateChapter`, `deleteChapter`, `reorderChapters`.

### 3.4 Pantalla de capítulos

Tarjetas con: fotografía de portada, número de capítulo, título, descripción, período temporal, cantidad de recuerdos. Al abrir, portada, introducción y recuerdos relacionados.

### 3.5 Ordenamiento

Mediante drag and drop o botones subir/bajar. Actualización transaccional en servidor para evitar posiciones duplicadas.

### 3.6 Eliminación segura

Consultar si tiene recuerdos, mostrar cantidad, ofrecer reasignarlos a otro capítulo, permitir eliminar solo tras confirmación explícita. No borrar fotografías automáticamente.

Pruebas: crear capítulo, editar título, cambiar descripción, reordenar, eliminar capítulo vacío, intentar eliminar con recuerdos, consultar capítulo ajeno, asignar capítulo de otro álbum.

Entregables: CRUD de capítulos, plantilla inicial, ordenamiento, pantalla de detalle, validaciones, pruebas de integridad.

Criterios de aceptación: ambos usuarios administran capítulos, mantienen su orden, no se permiten datos inválidos, no se pierden recuerdos accidentalmente, capítulos pertenecen exclusivamente a su álbum.

---

## Sprint 4 — Recuerdos, fotografías y galería

**Sprint central del MVP**

Objetivo: permitir que ambos usuarios creen recuerdos y suban fotografías privadas.

### 4.1 Tabla memories

Migración `004_create_memories.sql`. Campos: id, couple_id, chapter_id, title, description, memory_date, location, is_favorite, created_by, created_at, updated_at, deleted_at. Relación chapter_id con clave foránea compuesta garantizando mismo couple_id.

### 4.2 Tabla media_assets

Campos: id, couple_id, memory_id, storage_path, media_type, original_name, mime_type, file_size, width, height, position, created_by, created_at. Ruta de Storage: `{couple_id}/{memory_id}/{media_id}.jpg`. No usar nombres suministrados por el usuario como rutas finales.

### 4.3 Bucket privado

Bucket `couple-memories`, privado, tamaño máximo definido, tipos MIME permitidos, políticas de lectura y escritura. Inicialmente JPEG, PNG, WebP. No SVG arbitrarios.

### 4.4 Seguridad de archivos

Políticas de Storage verifican: usuario autenticado, pertenece al álbum en la ruta, operación permitida, no acceso a otro álbum. URLs firmadas con vencimiento para mostrar fotografías privadas.

### 4.5 Carga de fotografías

`features/memories/` con componentes, servicios, hooks y schemas. Flujo: seleccionar fotografías, validar archivos, crear registro de recuerdo, subir originales a Storage, guardar metadatos, mostrar fotografías. Implementar compensación por fallos parciales (eliminar archivos parciales o dejar tarea de limpieza).

### 4.6 Validaciones

Tipos: JPEG, PNG, WebP. Tamaño: máximo 15 MB por imagen. Cantidad: máximo 20 por operación. Título obligatorio, fecha obligatoria, capítulo obligatorio, descripción opcional. Límites configurables.

### 4.7 Galería

Tres vistas: Mosaico (distribución visual, tamaños variados), Polaroid (marco blanco, fecha, título, descripción), Presentación (una fotografía a la vez, transiciones, navegación).

### 4.8 Photo Lightbox

Imagen ampliada, título, fecha, descripción, lugar, navegación por otras imágenes, edición si autorizado.

### 4.9 Favoritos

Ambos pueden marcar/desmarcar. Favoritos pertenecen al álbum compartido, no a cada usuario.

### 4.10 Eliminación lógica

Marcar `deleted_at`, ocultar de consultas normales, mantener archivos, permitir recuperar, eliminación física como operación controlada y explícita.

Pruebas: subir una fotografía, varias, archivo no permitido, archivo demasiado grande, fallo de Storage, leer archivo ajeno, editar descripción, cambiar capítulo, marcar favorito, recuperar recuerdo eliminado.

Entregables: CRUD de recuerdos, Storage privado, subida múltiple, galería, vista Polaroid, Lightbox, favoritos, eliminación lógica.

Criterios de aceptación: ambos suben fotografías, archivos asociados correctamente, originales no se pierden, archivos privados no accesibles públicamente, recuerdos organizados por capítulos, galería en escritorio y móvil, fallos de subida no dejan archivos huérfanos indefinidamente.

---

## Sprint 5 — Línea de tiempo y fechas especiales

**Organización temporal**

Objetivo: convertir los recuerdos en historia cronológica y gestionar aniversarios y acontecimientos.

### 5.1 Línea de tiempo

`features/timeline/` con `Timeline`, `TimelineItem`, `YearSeparator`, `TimelineFilters`. Orden: `ORDER BY memory_date DESC, created_at DESC`. Fecha del recuerdo es la protagonista. Agrupación por año.

### 5.2 Filtros

Por año, capítulo, favoritos, categoría, rango de fechas. Paginación o carga incremental.

### 5.3 Tabla special_dates

Migración `005_create_special_dates.sql`. Campos: id, couple_id, title, description, event_date, recurrence, created_at, updated_at. Recurrencia: NONE, YEARLY.

### 5.4 Calendario

`features/dates/` con `Calendar`, `DateCard`, `DateForm`, `Countdown`. CRUD de fechas especiales.

### 5.5 Contador regresivo

Para eventos recurrentes anuales: obtener mes y día, determinar próxima ocurrencia, calcular días restantes, considerar años bisiestos.

### 5.6 Recordatorios internos

En la página principal mostrar: próximo aniversario, próximo cumpleaños, fecha importante más cercana. Notificaciones push/correos fuera de este sprint.

Pruebas: recuerdos de distintos años, dos recuerdos con la misma fecha, fechas anteriores, fechas futuras, aniversarios anuales, año bisiesto, filtros combinados, paginación.

Entregables: Timeline, filtros, CRUD de fechas especiales, calendario, contadores regresivos, próximos eventos en portada.

Criterios de aceptación: recuerdos en orden correcto, filtros funcionan, aniversarios calculados correctamente, ambos gestionan fechas, fechas interpretadas consistentemente en la zona horaria elegida.

---

## Sprint 6 — Cartas y música

**Contenido emocional**

Objetivo: crear cartas personales y guardar canciones que representen la relación.

### 6.1 Tabla letters

Migración `006_create_letters.sql`. Campos: id, couple_id, title, content, category, available_at, created_by, created_at, updated_at. Categorías: LOVE, GRATITUDE, MEMORY, SPECIAL_DATE, OPEN_WHEN, OTHER.

### 6.2 Editor de cartas

`features/letters/` con páginas, componentes (LetterCard, LetterEnvelope, LetterEditor, LetterCategoryFilter), servicios, hooks, schemas. Campos: título, categoría, contenido, fecha de disponibilidad opcional. Guardar borradores o publicar.

### 6.3 Sobres interactivos

Mostrar sobres cerrados, animación al hacer clic, desplegar contenido, leer carta, cerrar y regresar. Usar Motion. Animaciones no muy largas.

### 6.4 Cartas programadas

Si se usa `available_at`, el servidor impide leer una carta antes de su fecha. No basta con ocultar por CSS ni filtrar solo en frontend. Función SQL controlada o endpoint que filtre según fecha de disponibilidad.

### 6.5 Tabla songs

Migración `007_create_songs.sql`. Campos: id, couple_id, title, artist, external_url, description, category, created_at. Categorías: OUR_SONG, TRAVEL, SPECIAL_MOMENT, FAVORITES, OTHER.

### 6.6 Música

`features/music/` con páginas, componentes (SongCard, SongForm, PlaylistSection), servicios, hooks. Validar URLs y dominios admitidos. No descargar música protegida ni reproducir sin autorización.

Pruebas: crear carta, editar, eliminar, abrir sobre, carta programada bloqueada/disponible, crear canción, abrir enlace externo, enlace inválido, usuario no autorizado.

Entregables: CRUD de cartas, sobres animados, cartas programadas con control de servidor, colección musical, enlaces externos.

Criterios de aceptación: ambos crean cartas, cartas almacenadas correctamente, cartas futuras no revelan contenido anticipadamente, sobres funcionan en móviles, canciones con enlaces válidos.

---

## Sprint 7 — Viajes y Bucket List

**Experiencias compartidas**

Objetivo: registrar lugares visitados y administrar experiencias que quieren vivir juntos.

### 7.1 Tabla trips

Migración `008_create_trips.sql`. Campos: id, couple_id, destination, description, start_date, end_date, created_at, updated_at. Validaciones: destino obligatorio, fecha inicial obligatoria, fecha final igual o posterior, pertenece al álbum.

### 7.2 Pantalla de viajes

`features/trips/` con páginas, componentes (TripCard, TripForm, TripGallery, TripMap), servicios, hooks. Cada viaje: destino, fecha, descripción, fotografías, recuerdos asociados, ubicación, portada.

### 7.3 Relacionar viajes con recuerdos

Modificar `memories` para incluir `trip_id UUID NULL`. Garantizar que viaje y recuerdo pertenezcan al mismo álbum. No todos los recuerdos deben pertenecer a un viaje.

### 7.4 Mapa

Librería como Leaflet con proveedor compatible. Campos: nombre del lugar, latitud, longitud, dirección. Coordenadas opcionales y validadas. Registro manual de ubicación.

### 7.5 Tabla bucket_list_items

Migración `009_create_bucket_list.sql`. Campos: id, couple_id, title, description, completed, completed_at, created_at, updated_at.

### 7.6 Bucket List

Categorías: Viajes, Experiencias, Metas, Celebraciones, Pequeñas aventuras. Tabla con objetivo y estado.

### 7.7 Finalización de objetivos

Al marcar completada: cambiar `completed` a TRUE, registrar `completed_at`, animación, permitir asociar recuerdo, mostrar en metas cumplidas. Permitir volver a pendiente si se equivocaron.

Pruebas: crear viaje, editar destino, modificar fechas, asociar recuerdos, intentar asociar recuerdos de otro álbum, guardar coordenadas, crear meta, completar meta, volver a pendiente, asociar fotografía a meta.

Entregables: CRUD de viajes, detalle de viaje, asociación de recuerdos, mapa de lugares, CRUD de Bucket List, seguimiento de metas.

Criterios de aceptación: ambos crean viajes, fechas y destinos válidos, recuerdos relacionados correctamente, metas se completan, datos de otro álbum no se asocian.

---

## Sprint 8 — Multimedia y experiencias especiales

**Ampliación avanzada**

Objetivo: incorporar videos, notas de voz y experiencias interactivas.

### 8.1 Almacenamiento multimedia

Actualizar `media_assets` para admitir: Imagen (JPEG, PNG, WebP), Video (MP4, WebM), Audio (MP3, M4A, WAV), Documento (PDF). Límites iniciales: fotos 15 MB, videos 100 MB, audios 20 MB, documentos 10 MB. Revisar cuotas del proveedor antes de implementar.

### 8.2 Videos

`features/media/` con `VideoPlayer`, `VideoUploader`, `AudioPlayer`, `MediaGallery`, `multimedia.service.ts`, `useMultimedia`. Subir, visualizar, miniaturas, asociar a recuerdos, eliminar, validar formatos y tamaños. Cargas reanudables para videos grandes si el proveedor lo permite.

### 8.3 Notas de voz

Grabar con API del navegador: presionar grabar, solicitar permiso al micrófono, grabar, vista previa, confirmar o descartar, guardar, asociar a carta o recuerdo. Si no se concede permiso, la app continúa con el resto de funcionalidades.

### 8.4 Frasco de recuerdos

Selección aleatoria de recuerdo disponible del álbum compartido. Animación de apertura. Presenta fotografía, fecha y descripción. Excluye recuerdos eliminados y contenido restringido.

### 8.5 "Un día como hoy"

Consultar recuerdos de la fecha actual comparando día y mes. Mostrar recuerdos de años anteriores. Contemplar 29 de febrero y zona horaria configurada.

### 8.6 Cápsulas del tiempo

Carta que se abre en fecha futura. Campos: `available_at`, `created_by`, `created_at`. No abrir antes de la fecha, no modificar fecha después de bloquear (salvo política de administración), servidor controla la fecha, contenido secreto no se entrega al frontend anticipadamente. Almacenar en área protegida, entregar únicamente mediante operación autorizada.

### 8.7 Resumen anual

Vista por año: total de recuerdos, fotografías favoritas, viajes, fechas importantes, objetivos completados, cartas creadas. Composición visual tipo revista. Sin IA, datos de PostgreSQL.

Pruebas: subida de videos, reproducción, grabación de voz, reproducción de audio, permisos de micrófono, recuerdo aleatorio, un día como hoy, cápsula bloqueada/desbloqueada, resumen de un año sin recuerdos.

Entregables: soporte multimedia ampliado, reproductor de video, grabadora de audio, frasco de recuerdos, un día como hoy, cápsulas del tiempo, resumen anual.

Criterios de aceptación: videos privados, audios grabables y reproducibles, permisos del navegador manejados, recuerdos aleatorios válidos, cápsulas no revelan información antes de tiempo, resumen anual usa datos reales.

---

## Sprint 9 — Conservación, seguridad y lanzamiento

**Crítico para producción**

Objetivo: convertir el proyecto en aplicación lista para uso permanente con medidas de recuperación, seguridad y mantenimiento.

### 9.1 Auditoría de base de datos

Revisar todas las tablas: claves primarias, claves foráneas, restricciones, índices, políticas RLS, triggers, funciones, relaciones entre álbumes, campos obligatorios. Verificar que ninguna consulta permita acceder a información de otra pareja.

### 9.2 Auditoría de Storage

Revisar: bucket privado, políticas de acceso, validación de MIME, límite de archivos, rutas, archivos huérfanos, URLs firmadas, eliminación de archivos. URL firmada no se almacena como URL permanente; guardar siempre la ruta del archivo.

### 9.3 Exportación del álbum

`features/backup/` con `BackupPage`, `ExportButton`, `BackupHistory`, `BackupStatus`, `export.service.ts`, `backup.service.ts`, `backup.types.ts`.

Incluye: archivos multimedia (fotografías originales, videos, audios, documentos), datos estructurados (capítulos, recuerdos, fechas, cartas, canciones, viajes, bucket list), metadatos (fecha de creación, fecha del recuerdo, usuario creador, relaciones, info de archivos).

Formato: `our-little-universe-backup.zip` con `manifest.json`, `database/album-data.json`, `photos/`, `videos/`, `audio/`, `documents/`, `README.txt`. Para álbumes grandes, generar en segundo plano.

### 9.4 Respaldo

Separar exportación (descargar recuerdos) de backup (recuperar sistema ante pérdida). Respaldos de PostgreSQL, copia independiente de Storage, verificación de integridad, registro de respaldos, pruebas periódicas de restauración. El backup de la base no incluye archivos multimedia de Storage.

### 9.5 Restauración

Procedimiento: base de datos limpia, ejecutar migraciones, restaurar registros, recuperar archivos, validar rutas, comprobar relaciones, verificar acceso de los dos usuarios. Formato JSON documentado para migrar a otro proveedor.

### 9.6 Pruebas de rendimiento

Medir: tiempo de carga inicial, consulta de recuerdos, carga de galería, carga de fotografías, subida de archivos, navegación entre capítulos. Optimizar: lazy loading, paginación, miniaturas, caché, consultas SQL, índices, tamaño del bundle. No cargar todas las fotografías originales al abrir la galería.

### 9.7 Pruebas de seguridad finales

Matriz: usuario 1 consulta su álbum (permitido), usuario 2 (permitido), usuario externo consulta álbum (denegado), usuario externo consulta Storage (denegado), modificación de álbum ajeno (denegado), alterar couple_id (denegado), invitación expirada (denegado), tercer usuario se incorpora (denegado), carta futura consultada anticipadamente (denegado). Revisar XSS, URLs externas maliciosas, validación de archivos, exposición de secretos, protección de invitaciones, políticas de recuperación de contraseña, sesiones.

### 9.8 Configurar producción

En Vercel: importar repositorio de GitHub, configurar comando de construcción, agregar variables de entorno de producción, configurar dominio, comprobar HTTPS, configurar redirecciones de React Router, configurar URLs permitidas de Supabase Auth, probar recuperación de contraseña, probar inicio de sesión desde otro dispositivo. Usar proyecto Supabase separado para producción.

### 9.9 Documentación final

`docs/` con `architecture.md`, `database.md`, `security.md`, `storage.md`, `deployment.md`, `backup-and-restore.md`, `user-guide.md`.

Pruebas: exportación completa, integridad del ZIP, restauración, fotografías recuperadas, relaciones correctas, acceso privado, compatibilidad móvil, despliegue, recuperación de cuenta.

Entregables: aplicación publicada, auditoría de seguridad, exportación completa, procedimiento de backup, procedimiento de restauración, documentación, pruebas de aceptación.

Criterios de aceptación: aplicación disponible mediante HTTPS, solo los dos usuarios acceden, sin vulnerabilidades críticas conocidas, copias de seguridad incluyen archivos multimedia, restauración real probada, exportación contiene recuerdos y relaciones, funciona en móviles y escritorio.

---

## 10. Orden de dependencias entre los sprints

Orden técnico a respetar:

Sprint 0 (Preparación) → Sprint 1 (Autenticación) → Sprint 2 (Portada) → Sprint 3 (Capítulos) → Sprint 4 (Recuerdos y galería) → Sprint 5 (Timeline y fechas) → Sprint 6 (Cartas y música) → Sprint 7 (Viajes y Bucket List) → Sprint 8 (Multimedia y experiencias) → Sprint 9 (Producción).

Aspectos técnicos permanentes:

1. Las migraciones deben ser incrementales. Cada sprint agrega o modifica mediante migraciones.
2. La seguridad se construye desde el principio. No esperar al Sprint 9 para configurar RLS o proteger Storage.
3. La permanencia se diseña desde el principio. Los originales, metadatos y relaciones deben poder recuperarse aunque cambiemos de proveedor.

## 11. Control de avance

Plantilla de seguimiento por sprint con estado (pendiente, en progreso, en revisión, completado) y lista de tareas con porcentaje de avance. Conservar los avances en el repositorio y en el documento maestro.

## 12. Recomendaciones técnicas permanentes

Decisiones a mantener como reglas:

- Arquitectura modular por funcionalidades.
- Base de datos PostgreSQL relacional.
- Seguridad con RLS obligatorio.
- Multimedia: originales + versiones optimizadas.
- Conservación: exportación y respaldo independiente.

Controles adicionales:

- Control de concurrencia: si ambos editan un mismo recuerdo simultáneamente, evitar que una modificación sobrescriba silenciosamente la otra.
- Auditoría básica: registrar quién creó o modificó los recuerdos.
- Recuperación: implementar papelera para elementos eliminados antes de permitir borrados definitivos.

## 13. Por dónde empezamos

No saltar directamente a diseñar la portada ni a subir fotografías. Primero terminar el Sprint 0.

Primer entregable: proyecto inicial (Sprint 0 — Preparación de Our Little Universe). Resultado: repositorio limpio con React, TypeScript, Vite, Tailwind v4, dependencias configuradas, estructura modular y conexión preparada para Supabase.

Definición de terminado: `npm run dev` funciona, `npm run build` funciona, TypeScript sin errores, GitHub contiene el proyecto, no hay secretos expuestos.

Primer objetivo de desarrollo: cuando se ejecute el Sprint 0, compartir la estructura de carpetas y los archivos de configuración para auditarlos antes de comenzar el Sprint 1, construyendo Our Little Universe con una base limpia.
