````md

\# agents.md — Mascota Tarija (Expo + Supabase/PostGIS) — Supabase Project: pets\_society



Este documento guía a un agente para implementar la app móvil \*\*Mascota Tarija\*\* usando \*\*React Native + Expo\*\* y \*\*Supabase\*\* (PostgreSQL + PostGIS + Storage + Auth).  

El agente debe generar código consistente, seguro (RLS), y funcional para las pantallas definidas.



\## Reglas generales (obligatorias)

\- \*\*No usar emojis\*\* en UI ni en textos del código. Usar \*\*iconos\*\* (lucide-react-native o @expo/vector-icons).

\- Usar \*\*TypeScript\*\* en todo el proyecto.

\- Se permite \*\*instalar paquetes\*\* necesarios (Expo-friendly).

\- Backend: \*\*Supabase\*\* (proyecto: `pets\_society`), con PostGIS habilitado.

\- El agente tiene listo el \*\*MCP de Supabase\*\*: si la DB necesita cambios para soportar funciones/pantallas, \*\*hacer los cambios necesarios\*\* (SQL + RLS + RPC) de forma segura y mínima.

\- El usuario irá compartiendo \*\*fotos de UI\*\*; cuando lleguen, adaptar componentes/estilos manteniendo la arquitectura.



---



\## 1) Contexto del producto

App hiperlocal para dueños de mascotas en Tarija, Bolivia:



\- \*\*SOS\*\*: alertas geolocalizadas de mascotas perdidas, mapa y avistamientos (“Ya te vi”).

\- \*\*Salud\*\*: carnet digital (vacunas/medicación/desparasitación) y recordatorios.

\- \*\*Social\*\*: feed de publicaciones y comunidad (likes y comentarios).

\- \*\*Servicios\*\*: mapa con veterinarias, campañas de vacunación, parques, refugios y puntos pet-friendly.



Objetivo UX: flujos simples. En SOS priorizar velocidad (mínimos pasos, botones grandes, textos claros).



---



\## 2) Stack técnico (obligatorio)

\### App

\- React Native + \*\*Expo\*\* (Managed Workflow)

\- TypeScript

\- npm



\### Librerías recomendadas (instalables)

\- Navegación: \*\*expo-router\*\* (preferido)

\- Mapas: \*\*react-native-maps\*\*

\- Location: \*\*expo-location\*\*

\- Notificaciones: \*\*expo-notifications\*\*

\- Estado: \*\*Zustand\*\* (preferido) o Context API

\- UI: StyleSheet o NativeWind

\- Iconos: \*\*lucide-react-native\*\* o @expo/vector-icons

\- Imagen: expo-image-picker + compresión (expo-image-manipulator o equivalente Expo)

\- QR: expo-barcode-scanner / o librería de QR para generar (según compatibilidad Expo)

* En cualquier caso de todos modos la librería que veas mas optima para la tarea, estas son solo recomendadas pero si conoces una mejor o moderna pues mejor

---



\## 3) Pantallas y funciones (por pantalla)



\### A) Auth / Onboarding

\- Login (email + password)

\- Registro (email + password) + creación de `profiles`

\- Permisos:

&nbsp; - ubicación

&nbsp; - notificaciones (guardar token push)



\### Tabs principales

\#### 1) Feed (Inicio)

\- Listar posts tipo `SOCIAL` (paginación)

\- Ver detalle de post (fotos, texto, autor, fecha)

\- Like/unlike

\- Ver comentarios + agregar comentario



\#### 2) Mapa SOS

\- Mapa centrado en ubicación del usuario; fallback a Tarija:

&nbsp; - lat `-21.5355`, long `-64.7295`

\- Mostrar pines de posts `PERDIDO` + `ACTIVO` cercanos (radio configurable)

\- Al tocar pin: card con foto/desc/ubicación referencial

\- Acciones:

&nbsp; - Reportar avistamiento (“Ya te vi”): crea `sightings`

&nbsp; - Contactar: obtener teléfono vía RPC (no leer `profiles.telefono` directo)

\- Crear alerta SOS:

&nbsp; - foto + descripción + ubicación actual

&nbsp; - crea `posts` tipo `PERDIDO`

\- Detalle de SOS:

&nbsp; - datos del post

&nbsp; - mapa de avistamientos + lista

&nbsp; - marcar como encontrado (solo dueño): cambia `estado=RESUELTO`



\#### 3) Servicios (Mapa)

\- Mapa con `services`

\- Filtros por tipo (veterinaria, vacunación, pet shop, parque, refugio)

\- Mostrar servicios temporales solo en rango de fechas

\- (Opcional) CRUD servicios solo para perfiles verificados/admin



\#### 4) Mis Mascotas

\- Listar mascotas del usuario

\- Crear/editar mascota

\- Perfil de mascota:

&nbsp; - datos y foto

&nbsp; - carnet de salud (medical\_records)

&nbsp; - mostrar QR (deep link a `pet/{id}`)



\#### 5) Perfil

\- Ver/editar perfil (avatar, nombre, username)

\- Guardar teléfono (pero NO exponerlo públicamente por SELECT general)

\- Configuración de permisos

\- Cerrar sesión

\- (Opcional) “Mis publicaciones”



\### Deep link

\- `pet/{id}`: vista pública del perfil de mascota (para QR)

\- Opcional: botón “Reportar avistamiento” si existe SOS activo vinculado



---



\## 4) Arquitectura frontend (convención)

\### Estructura sugerida (expo-router)

\- `app/`

&nbsp; - `(tabs)/feed.tsx`

&nbsp; - `(tabs)/sos-map.tsx`

&nbsp; - `(tabs)/services-map.tsx`

&nbsp; - `(tabs)/pets.tsx`

&nbsp; - `(tabs)/profile.tsx`

&nbsp; - `auth/login.tsx`

&nbsp; - `auth/register.tsx`

&nbsp; - `pet/\[id].tsx`

&nbsp; - `sos/create.tsx`

&nbsp; - `sos/\[postId].tsx`

\- `src/`

&nbsp; - `lib/supabase.ts`

&nbsp; - `lib/storage.ts`

&nbsp; - `lib/geo.ts`

&nbsp; - `lib/notifications.ts`

&nbsp; - `types/db.ts`

&nbsp; - `stores/\*` (zustand)

&nbsp; - `features/\*` (api + hooks + ui)

&nbsp; - `components/\*` (reusables)



\### Patrón de datos

\- `types/db.ts`: interfaces para tablas

\- `features/<dominio>/api.ts`: queries + RPC

\- `features/<dominio>/hooks.ts`: hooks para UI

\- Manejo de errores: mensajes claros (sin mostrar SQL) + estados vacíos



---



\## 5) Base de datos (baseline) — Supabase + PostGIS



> La DB ya existe o se creará en `pets\_society`.  

> Si falta algo para cubrir pantallas, el agente debe \*\*migrar\*\* (SQL) y actualizar RLS/RPC.



\### 5.1 Extensión

```sql

CREATE EXTENSION IF NOT EXISTS postgis;

````



\### 5.2 Enums



```sql

CREATE TYPE post\_type AS ENUM ('SOCIAL', 'PERDIDO', 'ENCONTRADO', 'FALLECIDO', 'HERIDO', 'ADOPCION');

CREATE TYPE post\_status AS ENUM ('ACTIVO', 'RESUELTO', 'CERRADO');

CREATE TYPE pet\_gender AS ENUM ('MACHO', 'HEMBRA', 'DESCONOCIDO');

CREATE TYPE medical\_type AS ENUM ('VACUNA', 'DESPARASITACION', 'MEDICAMENTO', 'CONSULTA', 'CIRUGIA', 'HIGIENE');

CREATE TYPE service\_type AS ENUM ('VETERINARIA', 'VACUNACION', 'PET\_SHOP', 'PARQUE', 'REFUGIO');

```



\### 5.3 Tablas



```sql

CREATE TABLE public.profiles (

&nbsp; id UUID REFERENCES auth.users NOT NULL PRIMARY KEY,

&nbsp; username TEXT UNIQUE,

&nbsp; full\_name TEXT,

&nbsp; avatar\_url TEXT,

&nbsp; telefono TEXT,

&nbsp; is\_verified BOOLEAN DEFAULT FALSE,

&nbsp; created\_at TIMESTAMPTZ DEFAULT NOW(),

&nbsp; updated\_at TIMESTAMPTZ

);



CREATE TABLE public.pets (

&nbsp; id UUID DEFAULT gen\_random\_uuid() PRIMARY KEY,

&nbsp; owner\_id UUID REFERENCES public.profiles(id) NOT NULL,

&nbsp; nombre TEXT NOT NULL,

&nbsp; raza TEXT,

&nbsp; genero pet\_gender DEFAULT 'DESCONOCIDO',

&nbsp; fecha\_nacimiento DATE,

&nbsp; peso\_kg NUMERIC(5,2),

&nbsp; foto\_perfil TEXT,

&nbsp; rasgos\_distintivos TEXT,

&nbsp; qr\_code\_id TEXT UNIQUE,

&nbsp; created\_at TIMESTAMPTZ DEFAULT NOW()

);



CREATE TABLE public.medical\_records (

&nbsp; id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,

&nbsp; pet\_id UUID REFERENCES public.pets(id) NOT NULL,

&nbsp; tipo medical\_type NOT NULL,

&nbsp; nombre\_producto TEXT NOT NULL,

&nbsp; lote TEXT,

&nbsp; fecha\_aplicacion DATE NOT NULL DEFAULT CURRENT\_DATE,

&nbsp; fecha\_proxima DATE,

&nbsp; veterinario\_lugar TEXT,

&nbsp; notas TEXT,

&nbsp; fotos\_comprobante TEXT\[],

&nbsp; created\_at TIMESTAMPTZ DEFAULT NOW()

);



CREATE TABLE public.posts (

&nbsp; id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,

&nbsp; user\_id UUID REFERENCES public.profiles(id) NOT NULL,

&nbsp; pet\_id UUID REFERENCES public.pets(id),

&nbsp; tipo post\_type NOT NULL DEFAULT 'SOCIAL',

&nbsp; estado post\_status NOT NULL DEFAULT 'ACTIVO',

&nbsp; titulo TEXT,

&nbsp; descripcion TEXT,

&nbsp; fotos\_urls TEXT\[],

&nbsp; ubicacion GEOGRAPHY(POINT),

&nbsp; direccion\_texto TEXT,

&nbsp; created\_at TIMESTAMPTZ DEFAULT NOW()

);



CREATE INDEX posts\_geo\_index ON public.posts USING GIST (ubicacion);

CREATE INDEX posts\_created\_at\_idx ON public.posts (created\_at DESC);

CREATE INDEX posts\_tipo\_estado\_idx ON public.posts (tipo, estado, created\_at DESC);



CREATE TABLE public.sightings (

&nbsp; id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,

&nbsp; post\_id BIGINT REFERENCES public.posts(id) NOT NULL,

&nbsp; reporter\_id UUID REFERENCES public.profiles(id) NOT NULL,

&nbsp; mensaje TEXT,

&nbsp; ubicacion\_avistamiento GEOGRAPHY(POINT) NOT NULL,

&nbsp; foto\_avistamiento TEXT,

&nbsp; created\_at TIMESTAMPTZ DEFAULT NOW()

);



CREATE TABLE public.services (

&nbsp; id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,

&nbsp; nombre TEXT NOT NULL,

&nbsp; tipo service\_type NOT NULL,

&nbsp; descripcion TEXT,

&nbsp; horario\_atencion TEXT,

&nbsp; telefono\_contacto TEXT,

&nbsp; web\_o\_facebook TEXT,

&nbsp; ubicacion GEOGRAPHY(POINT) NOT NULL,

&nbsp; es\_temporal BOOLEAN DEFAULT FALSE,

&nbsp; fecha\_inicio TIMESTAMPTZ,

&nbsp; fecha\_fin TIMESTAMPTZ

);



CREATE INDEX services\_geo\_index ON public.services USING GIST (ubicacion);

CREATE INDEX services\_tipo\_idx ON public.services (tipo);



CREATE TABLE public.comments (

&nbsp; id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,

&nbsp; post\_id BIGINT REFERENCES public.posts(id) NOT NULL,

&nbsp; user\_id UUID REFERENCES public.profiles(id) NOT NULL,

&nbsp; contenido TEXT NOT NULL,

&nbsp; created\_at TIMESTAMPTZ DEFAULT NOW()

);



CREATE INDEX comments\_post\_created\_idx ON public.comments (post\_id, created\_at DESC);



CREATE TABLE public.reactions (

&nbsp; id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,

&nbsp; post\_id BIGINT REFERENCES public.posts(id) NOT NULL,

&nbsp; user\_id UUID REFERENCES public.profiles(id) NOT NULL,

&nbsp; tipo TEXT DEFAULT 'LIKE',

&nbsp; created\_at TIMESTAMPTZ DEFAULT NOW(),

&nbsp; UNIQUE(post\_id, user\_id)

);



CREATE INDEX reactions\_post\_idx ON public.reactions (post\_id);

```



---



\## 6) RLS (obligatorio)



Habilitar RLS en todas las tablas:



```sql

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

ALTER TABLE pets ENABLE ROW LEVEL SECURITY;

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

ALTER TABLE medical\_records ENABLE ROW LEVEL SECURITY;

ALTER TABLE sightings ENABLE ROW LEVEL SECURITY;

ALTER TABLE services ENABLE ROW LEVEL SECURITY;

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;

```



Policies base:



\### profiles



```sql

CREATE POLICY "Public profiles are viewable by everyone"

ON profiles FOR SELECT USING (true);



CREATE POLICY "Users can insert their own profile"

ON profiles FOR INSERT WITH CHECK (auth.uid() = id);



CREATE POLICY "Users can update own profile"

ON profiles FOR UPDATE USING (auth.uid() = id);

```



\### pets



```sql

CREATE POLICY "Pets are viewable by everyone"

ON pets FOR SELECT USING (true);



CREATE POLICY "Users can insert own pets"

ON pets FOR INSERT WITH CHECK (auth.uid() = owner\_id);



CREATE POLICY "Users can update own pets"

ON pets FOR UPDATE USING (auth.uid() = owner\_id);

```



\### posts



```sql

CREATE POLICY "Posts are viewable by everyone"

ON posts FOR SELECT USING (true);



CREATE POLICY "Users can insert own posts"

ON posts FOR INSERT WITH CHECK (auth.uid() = user\_id);



CREATE POLICY "Users can update own posts"

ON posts FOR UPDATE USING (auth.uid() = user\_id);

```



\### medical\_records (privado)



```sql

CREATE POLICY "Owners can view medical records"

ON medical\_records FOR SELECT

USING (

&nbsp; EXISTS (

&nbsp;   SELECT 1 FROM pets p

&nbsp;   WHERE p.id = medical\_records.pet\_id

&nbsp;     AND p.owner\_id = auth.uid()

&nbsp; )

);



CREATE POLICY "Owners can insert medical records"

ON medical\_records FOR INSERT

WITH CHECK (

&nbsp; EXISTS (

&nbsp;   SELECT 1 FROM pets p

&nbsp;   WHERE p.id = medical\_records.pet\_id

&nbsp;     AND p.owner\_id = auth.uid()

&nbsp; )

);



CREATE POLICY "Owners can update medical records"

ON medical\_records FOR UPDATE

USING (

&nbsp; EXISTS (

&nbsp;   SELECT 1 FROM pets p

&nbsp;   WHERE p.id = medical\_records.pet\_id

&nbsp;     AND p.owner\_id = auth.uid()

&nbsp; )

);

```



\### sightings (colaborativo)



```sql

CREATE POLICY "Sightings are viewable by everyone"

ON sightings FOR SELECT USING (true);



CREATE POLICY "Authenticated users can report sightings"

ON sightings FOR INSERT WITH CHECK (auth.uid() = reporter\_id);



CREATE POLICY "Reporter can update own sighting"

ON sightings FOR UPDATE USING (auth.uid() = reporter\_id);

```



\### comments



```sql

CREATE POLICY "Comments are viewable by everyone"

ON comments FOR SELECT USING (true);



CREATE POLICY "Users can insert comments"

ON comments FOR INSERT WITH CHECK (auth.uid() = user\_id);



CREATE POLICY "Users can update own comments"

ON comments FOR UPDATE USING (auth.uid() = user\_id);

```



\### reactions



```sql

CREATE POLICY "Reactions are viewable by everyone"

ON reactions FOR SELECT USING (true);



CREATE POLICY "Users can react"

ON reactions FOR INSERT WITH CHECK (auth.uid() = user\_id);



CREATE POLICY "Users can update own reactions"

ON reactions FOR UPDATE USING (auth.uid() = user\_id);

```



\### services (controlado)



```sql

CREATE POLICY "Services are viewable by everyone"

ON services FOR SELECT USING (true);



CREATE POLICY "Verified profiles can insert services"

ON services FOR INSERT

WITH CHECK (

&nbsp; EXISTS (SELECT 1 FROM profiles pr WHERE pr.id = auth.uid() AND pr.is\_verified = true)

);



CREATE POLICY "Verified profiles can update services"

ON services FOR UPDATE

USING (

&nbsp; EXISTS (SELECT 1 FROM profiles pr WHERE pr.id = auth.uid() AND pr.is\_verified = true)

);

```



---



\## 7) RPC / Funciones necesarias



\### 7.1 Posts cercanos (geoespacial)



```sql

CREATE OR REPLACE FUNCTION public.get\_nearby\_posts(

&nbsp; lat float,

&nbsp; long float,

&nbsp; radius\_meters float,

&nbsp; only\_tipo post\_type DEFAULT NULL

)

RETURNS SETOF public.posts

LANGUAGE plpgsql

AS $$

BEGIN

&nbsp; RETURN QUERY

&nbsp; SELECT \*

&nbsp; FROM public.posts

&nbsp; WHERE estado = 'ACTIVO'

&nbsp;   AND (only\_tipo IS NULL OR tipo = only\_tipo)

&nbsp;   AND ubicacion IS NOT NULL

&nbsp;   AND ST\_DWithin(

&nbsp;     ubicacion,

&nbsp;     ST\_SetSRID(ST\_MakePoint(long, lat), 4326)::geography,

&nbsp;     radius\_meters

&nbsp;   )

&nbsp; ORDER BY ST\_Distance(

&nbsp;   ubicacion,

&nbsp;   ST\_SetSRID(ST\_MakePoint(long, lat), 4326)::geography

&nbsp; );

END;

$$;

```



\### 7.2 Teléfono solo para SOS activo (privacidad real)



Nunca leer `profiles.telefono` para mostrarlo en UI de forma general. Solo por RPC:



```sql

CREATE OR REPLACE FUNCTION public.get\_contact\_for\_post(post\_id bigint)

RETURNS TABLE (owner\_id uuid, telefono text)

LANGUAGE plpgsql

AS $$

BEGIN

&nbsp; RETURN QUERY

&nbsp; SELECT p.user\_id AS owner\_id, pr.telefono

&nbsp; FROM public.posts p

&nbsp; JOIN public.profiles pr ON pr.id = p.user\_id

&nbsp; WHERE p.id = post\_id

&nbsp;   AND p.tipo = 'PERDIDO'

&nbsp;   AND p.estado = 'ACTIVO';

END;

$$;

```



---



\## 8) Notificaciones (recordatorios de salud)



\### Requerido



\* Guardar `expo\_push\_token` por usuario.

\* Crear tabla si no existe:



```sql

CREATE TABLE IF NOT EXISTS public.push\_tokens (

&nbsp; user\_id UUID REFERENCES public.profiles(id) PRIMARY KEY,

&nbsp; token TEXT NOT NULL,

&nbsp; updated\_at TIMESTAMPTZ DEFAULT NOW()

);



ALTER TABLE push\_tokens ENABLE ROW LEVEL SECURITY;



CREATE POLICY "Users can view own push token"

ON push\_tokens FOR SELECT USING (auth.uid() = user\_id);



CREATE POLICY "Users can upsert own push token"

ON push\_tokens FOR INSERT WITH CHECK (auth.uid() = user\_id);



CREATE POLICY "Users can update own push token"

ON push\_tokens FOR UPDATE USING (auth.uid() = user\_id);

```



\### Envío



\* Implementar Edge Function + Cron:



&nbsp; \* buscar `medical\_records.fecha\_proxima` cercana (ej. hoy, mañana, 7 días)

&nbsp; \* resolver dueño: `pets.owner\_id`

&nbsp; \* enviar push a `push\_tokens.token`



---



\## 9) Storage (buckets y reglas)



Buckets recomendados:



\* `public-posts`

\* `medical-docs`

\* `pet-avatars` (opcional)



Convención de paths:



\* `public-posts/{userId}/{postId}/{uuid}.jpg`

\* `medical-docs/{userId}/{petId}/{recordId}/{uuid}.jpg`

\* `pet-avatars/{userId}/{petId}.jpg`



El agente debe:



\* comprimir imágenes antes de subir

\* guardar URLs en DB (`fotos\_urls`, `fotos\_comprobante`, `foto\_perfil`)



---



\## 10) Migraciones de DB (cuando falte algo)



Si una pantalla necesita campos/tablas adicionales:



\* Preferir cambios mínimos, con backward compatibility.

\* Añadir índices si afecta listados/mapas.

\* Actualizar RLS y/o RPC según corresponda.

\* Documentar el cambio dentro del PR/commit y reflejarlo en este agents.md si es estructural.



Ejemplos de cambios aceptables:



\* Añadir `related\_post\_id` a `posts` si se necesita vincular ENCONTRADO con PERDIDO.

\* Añadir contadores agregados para feed (`like\_count`, `comment\_count`) o crear vista/RPC para rendimiento.



---



\## 11) Implementación (orden recomendado)



1\. Tipos DB (`src/types/db.ts`)

2\. Cliente Supabase + helpers (`src/lib/supabase.ts`, `src/lib/geo.ts`, `src/lib/storage.ts`)

3\. Features API + hooks:



&nbsp;  \* feed (social)

&nbsp;  \* sos (nearby + create + sightings + resolve + contact)

&nbsp;  \* pets

&nbsp;  \* medical

&nbsp;  \* services

4\. UI components reusables (cards, botones, inputs)

5\. Navegación (tabs + rutas)

6\. Estados de carga/vacío/errores

7\. Notificaciones (registro de token + edge function para recordatorios)



---



\## 12) Requisitos de UI



\* No emojis.

\* Iconografía consistente (lucide o expo vector icons).

\* Botones grandes y claros en SOS.

\* Cuando el usuario comparta imágenes de interfaz, replicar layout y jerarquía visual.







