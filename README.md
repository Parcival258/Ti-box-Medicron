# TiBox Medicron

Sistema web para la gestión integral de inventario TI, préstamos, mantenimientos, reportes de fallas, casos de soporte e informes (con asistencia de IA y bot de Telegram), alertas, chat interno, usuarios, sedes y ubicaciones.

## Arquitectura del repositorio

El repositorio está compuesto por tres servicios/aplicaciones:

- **`TiBox-backend`**: API REST y tiempo real construida con AdonisJS 7, Lucid ORM, PostgreSQL y Socket.IO.
- **`TiBox-Frontend`**: aplicación web construida con React 19, Vite, TypeScript y Tailwind CSS.
- **`TiBox-ai-service`**: microservicio independiente en Node.js, Express y TypeScript encargado de la transcripción y extracción estructurada de notas de voz/texto (Gemini API y/o modo local con Whisper + Ollama), generación de resúmenes ejecutivos y operación del bot de Telegram.

## Módulos principales

- **Inventario y hoja de vida**: registro de equipos, tipos de equipo, adjuntos, reportes de fallas e historial operativo.
- **Préstamos**: solicitud, aprobación, rechazo y devolución de equipos.
- **Mantenimientos**: programación preventiva/correctiva, calendario, tablero operativo, grupos de equipos, listas de verificación, evidencias, reportes imprimibles y exportación CSV.
- **Casos de soporte e informes**: gestión de tickets por categorías/subtipos, creación manual o asistida por voz/texto con IA, escalamiento, métricas, exportación CSV, resúmenes ejecutivos con IA e integración con Telegram.
- **Alertas y comunicación**: panel de alertas, vista *Mis casos* y chat interno en tiempo real mediante Socket.IO.
- **Administración y configuración**: usuarios, roles y permisos granulares, sedes, ubicaciones, auditoría y logs del sistema.

## Requisitos

- Node.js y npm
- PostgreSQL
- *(Opcional, para `TiBox-ai-service`)*:
  - Clave de **Gemini API**, o servicios locales **Ollama** + **Whisper** (compatible con `/v1/audio/transcriptions`).
  - Token de bot de **Telegram** (si se habilita la integración por polling o webhook).

## Instalación

Instalar dependencias del backend:

```bash
cd TiBox-backend
npm install
```

Instalar dependencias del frontend:

```bash
cd TiBox-Frontend
npm install
```

Instalar dependencias del microservicio de IA y Telegram:

```bash
cd TiBox-ai-service
npm install
```

## Variables de entorno

### Backend (`TiBox-backend`)

Crear `.env` a partir del ejemplo incluido:

```bash
cd TiBox-backend
cp .env.example .env
```

Variables principales:

- Aplicación: `APP_KEY`, `PORT`, `HOST`, `APP_URL`, `LOG_LEVEL`, `SESSION_DRIVER`, `LIMITER_STORE`
- Base de datos: `DB_CONNECTION`, `PG_HOST`, `PG_PORT`, `PG_USER`, `PG_PASSWORD`, `PG_DB_NAME`
- Seguridad y archivos: `CORS_ORIGIN`, `ATTACHMENT_DISK`, `UPLOADS_PATH`
- Integración con IA y Telegram:
  - `AI_SERVICE_URL` (por defecto `http://127.0.0.1:4100`)
  - `AI_SERVICE_SECRET` (debe coincidir exactamente con el valor configurado en `TiBox-ai-service`)

### Frontend (`TiBox-Frontend`)

Crear `.env` a partir del ejemplo incluido:

```bash
cd TiBox-Frontend
cp .env.example .env
```

Variable principal:

- `VITE_API_URL` (por defecto `http://localhost:3333`)

### Microservicio de IA y Telegram (`TiBox-ai-service`)

Crear el archivo `TiBox-ai-service/.env` con las variables del servicio:

- Servicio y enlace con backend: `PORT` (por defecto `4100`), `HOST`, `TIBOX_BACKEND_URL`, `AI_SERVICE_SECRET`
- Proveedor de IA: `AI_MODE` (`gemini`, `local` o `auto`), `AI_PRIMARY_PROVIDER` (`gemini` o `local`)
- Gemini: `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS`
- Modo local (on-premise): `LOCAL_WHISPER_URL`, `LOCAL_WHISPER_MODEL`, `LOCAL_WHISPER_LANGUAGE`, `LOCAL_OLLAMA_URL`, `LOCAL_OLLAMA_MODEL`, `LOCAL_TIMEOUT_MS`
- Telegram: `TELEGRAM_ENABLED`, `TELEGRAM_MODE` (`polling` o `webhook`), `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_URL`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_POLLING_INTERVAL_MS`

> Nota: los ajustes de IA y Telegram también pueden configurarse y probarse desde la interfaz de TiBox en **Casos e Informes → IA y Telegram**. Para detalles de despliegue independiente o modo local con Whisper + Ollama, consulta [TiBox-ai-service/README.md](TiBox-ai-service/README.md).

### Puertos por defecto en desarrollo

- **Backend**: `http://localhost:3333`
- **Frontend**: `http://localhost:5173`
- **AI Service**: `http://localhost:4100`

## Base de datos

Crear una base de datos PostgreSQL con el nombre configurado en `PG_DB_NAME`.

Ejecutar migraciones desde el backend:

```bash
cd TiBox-backend
node ace migration:run
```

Si se requieren datos iniciales (roles, permisos, catálogo de soporte, tipos de equipo y datos demo):

```bash
node ace db:seed
```

> Nota: los seeders incluyen usuarios y datos de demostración. Antes de ejecutarlos en producción, revisa especialmente los seeders de usuarios (`04_user_seeder.ts`) y de inventario demo (`06_inventory_demo_seeder.ts`).

## Ejecución en desarrollo

Backend:

```bash
cd TiBox-backend
npm run dev
```

Frontend:

```bash
cd TiBox-Frontend
npm run dev
```

Microservicio de IA y Telegram *(opcional si no se usan funciones de IA/Telegram)*:

```bash
cd TiBox-ai-service
npm run dev
```

## Scripts útiles

Backend (`TiBox-backend`):

```bash
npm run build
npm run start
npm run typecheck
npm run test
npm run lint
npm run format
```

Frontend (`TiBox-Frontend`):

```bash
npm run build
npm run preview
npm run test
npm run test:watch
npm run lint
```

AI Service (`TiBox-ai-service`):

```bash
npm run build
npm run start
npm run typecheck
npm run test
```

## Estructura general

```text
TiBox-backend/
  app/
  config/
  database/
  start/
  storage/
  tests/

TiBox-Frontend/
  public/
  src/
    app/
    features/      # alerts, auth, chat, info, inventory, landing, loans, maintenance, settings, support, users
    shared/

TiBox-ai-service/
  src/
    ai/
    config/
    telegram/
  tests/
  Dockerfile
```

## Documentación adicional

- [MANUAL_USUARIO.md](MANUAL_USUARIO.md): guía de uso funcional del sistema.
- [structure Backend.md](structure%20Backend.md): referencia estructural del backend.
- [structure Frontend.md](structure%20Frontend.md): referencia estructural del frontend.
- [TiBox-ai-service/README.md](TiBox-ai-service/README.md): configuración y despliegue del microservicio de IA y bot de Telegram.

## Archivos no incluidos en Git

Por seguridad y mantenimiento, no se deben subir al repositorio:

- `.env`
- `node_modules/`
- `build/` y `dist/`
- archivos de log (`*.log`)
- archivos cargados por usuarios en `TiBox-backend/storage/uploads/`
- configuración persistida con credenciales en `TiBox-ai-service/storage/settings.json`

Los archivos `.env.example` sí deben mantenerse en el repositorio para documentar la configuración requerida.
