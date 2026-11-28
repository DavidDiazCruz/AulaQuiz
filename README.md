# AulaQuiz

**Plataforma web educativa de trivias y cuestionarios interactivos.**

AulaQuiz permite a los docentes crear, administrar y ejecutar trivias educativas, y a los estudiantes participar
de forma individual o en partidas grupales en tiempo real, con resultados inmediatos almacenados en PostgreSQL.

---

## Tabla de contenido

1. [Objetivo](#objetivo)
2. [Tecnologías](#tecnologías)
3. [Arquitectura](#arquitectura)
4. [Estructura de carpetas](#estructura-de-carpetas)
5. [Modelo de datos](#modelo-de-datos)
6. [Inicio rápido (sin instalar PostgreSQL)](#inicio-rápido-sin-instalar-postgresql)
7. [Instalación manual del backend](#instalación-del-backend)
8. [Instalación manual del frontend](#instalación-del-frontend)
9. [Configuración de PostgreSQL](#configuración-de-postgresql)
10. [Variables de entorno](#variables-de-entorno)
11. [Cuentas y datos de demostración](#cuentas-y-datos-de-demostración)
12. [Funcionalidades implementadas](#funcionalidades-implementadas)
13. [API REST y WebSocket](#api-rest-y-websocket)
14. [Pruebas](#pruebas)
15. [Despliegue gratuito](#despliegue-gratuito)
16. [Limitaciones conocidas y trabajo futuro](#limitaciones-conocidas-y-trabajo-futuro)

---

## Objetivo

Fortalecer la interacción en el aula, facilitar la evaluación de conocimientos y ofrecer retroalimentación inmediata.

| Perfil | Qué puede hacer |
|---|---|
| **Docente** | Crear, editar, publicar, archivar y eliminar trivias; gestionar preguntas con multimedia; lanzar partidas grupales en vivo; consultar estadísticas y resultados. |
| **Estudiante** | Ver actividades disponibles, ingresar con código, jugar individualmente o en grupo, consultar puntajes e historial. |
| **Administrador** | Supervisar la plataforma, gestionar usuarios (roles y activación) y categorías. |

## Tecnologías

**Backend:** Java 21 · Spring Boot 4.1 · Spring Web MVC (API REST) · Spring Data JPA / Hibernate · Spring Security + JWT (jjwt) ·
WebSocket con STOMP · PostgreSQL 16 · Flyway (migraciones) · Bean Validation · Maven (incluye Maven Wrapper).

**Frontend:** React 19 · JavaScript · Vite · HTML5 · CSS3 · Bootstrap 5 · Bootstrap Icons · Axios · React Router · @stomp/stompjs.

> Node.js se usa únicamente como herramienta de desarrollo del frontend. El backend es 100 % Spring Boot.

## Arquitectura

Arquitectura cliente-servidor con frontend y backend separados:

```
┌───────────────────────┐   HTTPS (REST + JWT)    ┌──────────────────────────────┐    JDBC    ┌──────────────┐
│  Frontend React (SPA) │ ──────────────────────▶ │  Backend Spring Boot          │ ─────────▶ │  PostgreSQL  │
│  Vite · Bootstrap     │ ◀────────────────────── │  Controllers → Services →     │            │  (Flyway)    │
│                       │   WebSocket STOMP /ws   │  Repositories → Entities      │            └──────────────┘
└───────────────────────┘ ◀═══ difusión en vivo ═ │  Security (JWT) · WebSocket   │──▶ Almacenamiento de imágenes
                                                  └──────────────────────────────┘     (disco local o Cloudinary)
```

**Backend por capas** (`com.aulaquiz`):

| Capa | Responsabilidad |
|---|---|
| `controller` | Endpoints REST. Solo reciben, validan (`@Valid`) y delegan. |
| `service` | Lógica de negocio: trivias, preguntas, juego individual, partidas grupales, puntuación, resultados, estadísticas. |
| `repository` | Acceso a datos con Spring Data JPA y consultas JPQL optimizadas. |
| `entity` | Entidades JPA mapeadas al esquema relacional. |
| `dto` | Objetos de entrada/salida (records). Las respuestas correctas nunca se envían a quien responde. |
| `config` | Base de datos (externa o embebida), WebSocket, almacenamiento, temporizadores y datos iniciales. |
| `security` | JWT, filtro de autenticación, reglas por rol, CORS y autenticación de WebSocket. |
| `exception` | Manejo centralizado de errores con un formato JSON uniforme. |

**Decisiones clave**

- **El servidor es la única fuente de verdad del puntaje**: registra cuándo se entregó cada pregunta, valida el tiempo,
  corrige la respuesta y calcula los puntos. Una respuesta correcta otorga entre 50 % y 100 % de los puntos según la rapidez.
- **Partidas grupales**: las acciones (iniciar, responder, avanzar) van por REST; el estado se difunde por WebSocket
  (STOMP) a `/topic/sessions/{id}`. Cada cambio se serializa por sesión y se confirma en PostgreSQL antes de difundirse.
  La pregunta se cierra automáticamente al agotarse el tiempo o cuando todos responden.
- **PostgreSQL embebido para desarrollo**: si no defines `DB_URL`, el backend inicia automáticamente un PostgreSQL real
  (binarios oficiales, vía *zonky embedded-postgres*) con datos persistentes en `~/.aulaquiz/pgdata`. Así el proyecto
  funciona en cualquier equipo con solo Java y Node.
- **Archivos fuera de la base de datos**: las imágenes se guardan en disco o en Cloudinary; PostgreSQL solo almacena la URL.

## Estructura de carpetas

```
AulaQuiz/
├── backend/
│   ├── src/main/java/com/aulaquiz/
│   │   ├── config/        DataSource, WebSocket, Storage, Scheduler, DataSeeder, AppProperties
│   │   ├── controller/    Auth, Category, Trivia, Media, Play, GroupSession, Result, Teacher, Admin, Health
│   │   ├── dto/           DTOs agrupados por módulo (records)
│   │   ├── entity/        User, Role, Category, Trivia, Question, AnswerOption, TriviaSession,
│   │   │                  SessionParticipant, ParticipantAnswer, Result (+ enums)
│   │   ├── exception/     ApiException, ApiError, GlobalExceptionHandler
│   │   ├── repository/    Repositorios Spring Data JPA
│   │   ├── security/      JwtService, filtros, SecurityConfig, WebSocketAuthInterceptor
│   │   └── service/       Lógica de negocio (+ storage/: local y Cloudinary)
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   └── db/migration/V1__esquema_inicial.sql
│   ├── src/test/java/      Pruebas unitarias
│   ├── scripts/e2e-smoke.mjs   Prueba de punta a punta (API + WebSocket)
│   ├── Dockerfile · .env.example · pom.xml · mvnw / mvnw.cmd
├── frontend/
│   ├── src/
│   │   ├── api/           Cliente Axios y servicios por módulo
│   │   ├── components/    layout/, ui/, game/, teacher/, student/
│   │   ├── context/       AuthContext, ToastContext
│   │   ├── hooks/         useAsync, useCountdown, useSessionSocket, useGroupSession, useTriviaActions
│   │   ├── pages/         public/, auth/, teacher/, student/, shared/, admin/
│   │   ├── styles/        theme.css (tokens), components.css, pages.css
│   │   └── utils/         Formato, multimedia
│   ├── public/ · index.html · vite.config.js · vercel.json · .env.example · package.json
├── iniciar.bat · iniciar.sh     Inicio local en un clic
├── docker-compose.yml          Alternativa opcional con Docker
├── render.yaml                 Blueprint de despliegue del backend en Render
├── README.md
└── .gitignore
```

## Modelo de datos

```
roles 1───* users 1───* trivias *───1 categories
                          │1
                          *
                       questions 1───* answer_options
                          │
trivias 1───* trivia_sessions 1───* session_participants 1───* participant_answers *───1 questions
                                         │1                                  └── selected_option → answer_options
                                         1
                                      results (puntaje, aciertos, %, duración, posición)
```

Restricciones de integridad implementadas (además de PK, FK y `NOT NULL`):

| Regla | Cómo se garantiza |
|---|---|
| No publicar trivias sin preguntas | Validación en `TriviaValidator` + `CHECK (status <> 'PUBLISHED' OR access_code IS NOT NULL)` |
| Pregunta con exactamente una respuesta correcta | Validación en servicio + restricción `EXCLUDE ... WHERE (correct) DEFERRABLE` (máximo una correcta por pregunta) |
| Respuestas asociadas a preguntas existentes | FK `participant_answers.question_id`; la opción elegida debe pertenecer a la misma pregunta mediante FK compuesta `(selected_option_id, question_id)` |
| Sin participaciones duplicadas | `UNIQUE (session_id, user_id)` y `UNIQUE (participant_id, question_id)`; reintentos individuales controlados por `allow_retries` |
| Puntajes consistentes | `CHECK` de no negativos, `correct + incorrect + unanswered = total`, `score <= max_score`, `0 <= percentage <= 100`, y puntos solo si la respuesta es correcta |

El esquema se crea con **Flyway** (`V1__esquema_inicial.sql`) e Hibernate lo valida al arrancar (`ddl-auto: validate`).

## Inicio rápido (sin instalar PostgreSQL)

Requisitos: **Java 21** ([Adoptium](https://adoptium.net)) y **Node.js 20+** ([nodejs.org](https://nodejs.org)). No hace falta Maven ni PostgreSQL.

- **Windows:** doble clic en `iniciar.bat`
- **macOS / Linux:**

```bash
./iniciar.sh
```

El script instala las dependencias del frontend (solo la primera vez), inicia el backend con PostgreSQL embebido y el
frontend, y abre <http://localhost:5173>. La primera ejecución descarga dependencias y puede tardar algunos minutos.

## Instalación del backend

```bash
cd backend
```

```bash
./mvnw spring-boot:run
```

En Windows (CMD/PowerShell) usa `.\mvnw.cmd spring-boot:run`. La API queda en <http://localhost:8080> y la verificación de
salud en <http://localhost:8080/api/health>.

Generar el JAR ejecutable:

```bash
./mvnw clean package
```

```bash
java -jar target/aulaquiz-backend.jar
```

## Instalación del frontend

```bash
cd frontend
```

```bash
npm install
```

```bash
npm run dev
```

La aplicación queda en <http://localhost:5173>. En desarrollo, Vite redirige `/api`, `/uploads` y `/ws` al backend.
Compilación de producción: `npm run build` (genera `frontend/dist`).

## Configuración de PostgreSQL

Tienes tres opciones:

1. **Automática (recomendada para probar):** no definas `DB_URL`. Se usa PostgreSQL embebido en el puerto `5433`
   con datos en `~/.aulaquiz/pgdata` (configurable con `EMBEDDED_DB_PORT` y `EMBEDDED_DB_DIR`).
2. **Tu propio PostgreSQL local:**

   ```sql
   CREATE USER aulaquiz WITH PASSWORD 'cambia_esta_clave';
   CREATE DATABASE aulaquiz OWNER aulaquiz;
   ```

   Y antes de iniciar el backend define las variables (PowerShell):

   ```powershell
   $env:DB_URL="jdbc:postgresql://localhost:5432/aulaquiz"; $env:DB_USERNAME="aulaquiz"; $env:DB_PASSWORD="cambia_esta_clave"
   ```

3. **Docker:** `docker compose up --build` levanta PostgreSQL y el backend (ver `docker-compose.yml`).

Las tablas se crean solas con Flyway al primer arranque.

## Variables de entorno

Ninguna es necesaria en local. Plantillas: `backend/.env.example` y `frontend/.env.example`.

**Backend**

| Variable | Descripción | Por defecto |
|---|---|---|
| `DB_URL` | URL de PostgreSQL. Acepta `jdbc:postgresql://...` o `postgres://usuario:clave@host:5432/base` (formato de Render/Neon/Supabase). Vacía = embebido. | *(vacía)* |
| `DB_USERNAME` / `DB_PASSWORD` | Credenciales (opcionales si van dentro de `DB_URL`). | — |
| `DB_POOL_SIZE` | Conexiones máximas (bajo para planes gratuitos). | `5` |
| `JWT_SECRET` | Clave de firma JWT, **mínimo 32 caracteres. Obligatoria en producción.** Si falta, se genera una clave local en `~/.aulaquiz/jwt.secret`. | — |
| `JWT_EXPIRATION_MINUTES` | Duración de la sesión. | `480` |
| `CORS_ALLOWED_ORIGINS` | Orígenes permitidos separados por coma; admite comodines (`https://*.vercel.app`). | `http://localhost:5173,...` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | Crea el administrador inicial una sola vez (forma segura de tener administradores). | — |
| `SEED_DEMO_DATA` | Crea cuentas y trivias de demostración. **Usa `false` en producción.** | `true` |
| `STORAGE_PROVIDER` | `local` o `cloudinary`. | `local` |
| `UPLOAD_DIR` / `PUBLIC_BASE_URL` | Carpeta de imágenes locales y URL pública opcional. | `uploads` |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` / `CLOUDINARY_FOLDER` | Credenciales de Cloudinary (plan gratuito). | — |
| `PORT` | Puerto HTTP (las plataformas de hosting lo definen). | `8080` |

**Frontend** (se fijan en tiempo de compilación)

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL pública del backend, p. ej. `https://aulaquiz-backend.onrender.com`. Vacía en desarrollo. |
| `VITE_WS_URL` | Opcional. Por defecto se deriva de `VITE_API_URL` + `/ws` (`https` → `wss`). |
| `VITE_SHOW_DEMO_ACCOUNTS` | `true` para mostrar los botones de cuentas demo en el login de producción. |

> Nunca subas archivos `.env` con secretos: `.gitignore` ya los excluye.

## Cuentas y datos de demostración

Con `SEED_DEMO_DATA=true` (por defecto en local) se crean, una sola vez:

| Rol | Correo | Contraseña |
|---|---|---|
| Docente | `docente@aulaquiz.demo` | `AulaQuiz2026` |
| Estudiante | `estudiante@aulaquiz.demo` | `AulaQuiz2026` |
| Estudiante | `estudiante2@aulaquiz.demo` | `AulaQuiz2026` |
| Administrador | `admin@aulaquiz.demo` | `AulaQuiz2026` |

Y tres trivias (*Demo · El Sistema Solar*, *Demo · Capitales de América* y un borrador).
**Todos estos registros se guardan en PostgreSQL con la marca `demo = true`** y la interfaz los muestra con la etiqueta
«Demo», para distinguirlos de los datos creados por usuarios reales. Lo que crees durante el uso se guarda normalmente.

## Funcionalidades implementadas

Todas conectadas a la API y a PostgreSQL (sin datos simulados en el frontend):

- **Página pública:** navegación, hero, cómo funciona, beneficios para docentes y estudiantes, funcionalidades,
  vista ilustrativa animada de una partida, llamado a la acción y footer.
- **Autenticación:** registro (docente o estudiante; el rol administrador no se puede elegir), inicio y cierre de sesión,
  JWT, contraseñas con BCrypt, rutas protegidas por rol, validación en frontend y backend, sesión expirada.
- **Panel docente:** estadísticas (trivias, actividades, estudiantes alcanzados, promedio de aciertos), trivias recientes,
  actividad reciente y accesos rápidos.
- **Trivias:** crear, editar, eliminar (si no tiene resultados), publicar, pasar a borrador, archivar; categoría,
  descripción, reintentos permitidos; código de acceso generado al publicar.
- **Preguntas:** selección múltiple (2–6 opciones) y verdadero/falso; tiempo por pregunta (5 s a 5 min); puntos;
  explicación; reordenar; editar y eliminar.
- **Multimedia:** subida de imágenes (JPG/PNG/GIF/WEBP, máx. 5 MB, validando el tipo real del archivo), videos de YouTube/Vimeo
  embebidos y enlaces a recursos externos. Almacenamiento local o Cloudinary.
- **Panel estudiante:** actividades disponibles con filtros, ingreso por código, estadísticas personales, historial y perfil.
- **Modo individual:** temporizador sincronizado con el servidor, retroalimentación inmediata, envío automático al agotarse
  el tiempo, reanudar una actividad pendiente, finalizar antes de tiempo y resultado final.
- **Partidas grupales en tiempo real (WebSocket):** código único, sala de espera en vivo, inicio por el docente, preguntas
  sincronizadas, contador de respuestas, cierre automático, distribución de respuestas, clasificación parcial y podio final.
- **Resultados:** puntaje, correctas, incorrectas, sin responder, porcentaje, tiempo de participación, posición en el grupo,
  revisión pregunta por pregunta y clasificación por actividad.
- **Administración:** estadísticas globales, usuarios (búsqueda, filtro por rol, cambio de rol, activar/desactivar) y categorías.
- **Experiencia:** diseño responsive (móvil, tableta, escritorio), estados de carga, vacíos y de error, notificaciones,
  diálogos de confirmación, animaciones sutiles que respetan `prefers-reduced-motion` y formularios accesibles.

## API REST y WebSocket

| Módulo | Endpoints principales |
|---|---|
| Autenticación | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` · `PUT /api/users/me` · `PUT /api/users/me/password` |
| Categorías | `GET /api/categories` (pública) · `POST/PUT/DELETE /api/categories/{id}` (admin) |
| Trivias (docente) | `GET /api/trivias/mine` · `POST /api/trivias` · `GET/PUT/DELETE /api/trivias/{id}` · `POST /api/trivias/{id}/publish\|draft\|archive` |
| Preguntas | `POST /api/trivias/{id}/questions` · `PUT/DELETE /api/trivias/{id}/questions/{qid}` · `PUT /api/trivias/{id}/questions/order` |
| Multimedia | `POST /api/media/images` (multipart) |
| Juego individual | `GET /api/play/trivias` · `POST /api/play/resolve-code` · `POST /api/play/trivias/{id}/attempts` · `GET /api/play/attempts/{id}` · `POST /api/play/attempts/{id}/answers` · `POST /api/play/attempts/{id}/finish` |
| Partidas grupales | `POST /api/sessions` · `POST /api/sessions/join` · `GET /api/sessions/{id}` · `POST /api/sessions/{id}/start\|close-question\|next\|finish` · `POST /api/sessions/{id}/answers` |
| Resultados | `GET /api/results/mine` · `GET /api/results/{id}` · `GET /api/results/sessions/{sessionId}` |
| Paneles | `GET /api/teacher/dashboard` · `GET /api/teacher/activity` · `GET /api/student/dashboard` · `GET /api/admin/stats` · `GET /api/admin/users` · `PATCH /api/admin/users/{id}/role\|status` |
| Salud | `GET /api/health` |

**WebSocket:** conexión STOMP en `/ws` enviando `Authorization: Bearer <token>` en el frame `CONNECT`; suscripción a
`/topic/sessions/{id}` (solo docente anfitrión, participantes o administrador). Eventos: `PARTICIPANT_JOINED`,
`QUESTION_STARTED`, `ANSWER_RECEIVED`, `QUESTION_CLOSED`, `SESSION_FINISHED`, `SESSION_CANCELLED`.

Los errores siguen un formato único: `{ timestamp, status, error, message, path, fieldErrors? }`.

## Pruebas

**Pruebas unitarias** (puntuación, validación de imágenes, conversión de URLs de base de datos):

```bash
cd backend && ./mvnw test
```

**Prueba de punta a punta** contra el backend en ejecución (con datos demo). Verifica 55 casos: registro y login, roles,
validaciones, CRUD de trivias y preguntas, reglas de integridad, juego individual, cálculo de resultados, ingreso por código,
partidas grupales por WebSocket y clasificación:

```bash
node backend/scripts/e2e-smoke.mjs http://localhost:8080
```

## Despliegue gratuito

Configuración recomendada: **frontend en Vercel**, **backend en Render** (Docker) y **PostgreSQL en Neon o Render**.

### 1. Base de datos
- **Neon** (<https://neon.tech>, gratuito y sin vencimiento): crea un proyecto y copia la *connection string*
  (`postgresql://usuario:clave@host/neondb?sslmode=require`). Úsala tal cual en `DB_URL`.
- **Render PostgreSQL**: el blueprint `render.yaml` crea una base gratuita y la conecta automáticamente
  (las bases gratuitas de Render vencen tras un período; revisa sus condiciones actuales).

### 2. Backend en Render
1. Sube el repositorio **AulaQuiz** a GitHub.
2. En Render: **New → Blueprint** y selecciona el repositorio (usa `render.yaml`), o **New → Web Service** con
   *Root Directory* `backend` y *Runtime* Docker.
3. Define las variables: `DB_URL` (si usas Neon), `CORS_ALLOWED_ORIGINS=https://tu-app.vercel.app`, `ADMIN_EMAIL`,
   `ADMIN_PASSWORD`, `SEED_DEMO_DATA=false`. `JWT_SECRET` se genera automáticamente con el blueprint.
4. Para que las imágenes no se pierdan al reiniciar (el disco gratuito es efímero), crea una cuenta gratuita en
   **Cloudinary** y define `STORAGE_PROVIDER=cloudinary` y las variables `CLOUDINARY_*`.

### 3. Frontend en Vercel
1. **Add New → Project**, selecciona el repositorio y establece *Root Directory* = `frontend` (Vite se detecta solo).
2. Variable de entorno: `VITE_API_URL=https://aulaquiz-backend.onrender.com` (la URL de tu backend).
3. Despliega. `vercel.json` ya incluye la reescritura para las rutas de React Router.
4. Vuelve a Render y verifica que `CORS_ALLOWED_ORIGINS` contenga la URL final de Vercel.

> En el plan gratuito de Render el backend se suspende tras un tiempo sin uso; la primera petición puede tardar ~1 minuto.

## Limitaciones conocidas y trabajo futuro

- El cierre de sesión es *stateless*: el token se elimina en el cliente y expira según `JWT_EXPIRATION_MINUTES`
  (no hay lista de revocación).
- Los temporizadores de las partidas grupales viven en memoria: si el servidor se reinicia durante una partida, el docente
  debe usar «Cerrar pregunta» / «Terminar». Pensado para una sola instancia del backend.
- La integración con Cloudinary está implementada pero solo se probó el almacenamiento local (requiere credenciales reales).
- El `Dockerfile` y `render.yaml` están preparados pero no se ejecutaron en este entorno (no había Docker disponible).
- Ideas futuras: más tipos de pregunta, importar/exportar trivias, grupos o cursos, reportes descargables y modo oscuro.
