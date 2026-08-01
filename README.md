# ERP Colegio San Rafael — Backend

API REST del sistema académico y administrativo del **Colegio San Rafael**. Proporciona los servicios de autenticación, gestión de estudiantes, matrículas, notas, asistencia, horarios, pagos, usuarios, roles y notificaciones.

- **Stack:** Node.js ≥ 18 · Express 4 · MySQL 8 (pool `mysql2`) · JWT · bcrypt · node-cron
- **Documentación interactiva:** [Swagger UI](/api-docs) generada con `swagger-jsdoc` + `swagger-ui-express`
- **Frontend:** repositorio hermano en `../frontend` (HTML/CSS/JS vanilla, ES modules)

---

## 1. Estructura

```
backend/
├── .env.example                # Plantilla de variables de entorno
├── src/
│   ├── server.js               # Punto de entrada (levanta Express y el cron)
│   ├── app.js                  # App Express: /health, /api-docs, /api/*
│   ├── config/
│   │   ├── db.js               # Pool mysql2 + helper query()/ping()
│   │   └── swagger.js          # Definición OpenAPI 3.0
│   ├── middlewares/
│   │   ├── auth.js             # authRequired (valida JWT Bearer)
│   │   ├── requireRole.js      # requireRole('ADMIN', ...)
│   │   ├── validate.js         # Resultados de express-validator
│   │   └── errorHandler.js     # Errores normalizados { error: {...} }
│   ├── modules/                # 18 módulos (auth, estudiantes, pagos, ...)
│   ├── jobs/
│   │   ├── generarNotificaciones.job.js  # Cron diario 06:00
│   │   └── run.js                        # Ejecución manual del job
│   ├── services/               # Lógica reutilizable
│   └── utils/                  # ApiError y helpers
└── scripts/                    # seed y pruebas
```

---

## 2. Requisitos

- **Node.js ≥ 18**
- **MySQL 8.x**
- (Opcional) cliente `mysql` para cargar el esquema

---

## 3. Instalación

### 3.1 Base de datos

El esquema, catálogos y datos de demostración viven en `../cues-colegio-final.sql` (raíz del proyecto):

```bash
mysql -u root -p < ../cues-colegio-final.sql
```

> Restaurar el dataset demo en cualquier momento: `npm run seed`

### 3.2 Backend

```bash
cd backend
cp .env.example .env      # ajustar credenciales de BD
npm install
npm start                 # http://localhost:3000
```

Para desarrollo con reinicio automático:

```bash
npm run dev
```

Verificación:

- Health check: `http://localhost:3000/health`
- Documentación Swagger: `http://localhost:3000/api-docs`
- Especificación OpenAPI (JSON): `http://localhost:3000/api-docs.json`

---

## 4. Variables de entorno

| Variable | Obligatoria | Descripción |
|----------|-------------|-------------|
| `PORT` | no | Puerto HTTP (por defecto `3000`) |
| `PUBLIC_URL` | no | URL pública, se usa en los `servers` de Swagger |
| `DB_HOST` | sí | Host de MySQL |
| `DB_PORT` | no | Puerto de MySQL (por defecto `3306`) |
| `DB_USER` | sí | Usuario de MySQL |
| `DB_PASSWORD` | sí | Contraseña de MySQL |
| `DB_NAME` | sí | Nombre de la base de datos (`cues-colegio`) |
| `DB_POOL_LIMIT` | no | `connectionLimit` del pool (por defecto `8`) |
| `JWT_SECRET` | sí | Secreto para firmar los tokens |
| `JWT_EXPIRES_IN` | no | Duración del token (por defecto `8h`) |
| `CORS_ORIGIN` | no | Origen(es) permitido(s), separados por coma. Si se omite, `*` |
| `NODE_ENV` | no | `development` / `production` |
| `CRON_ENABLED` | no | `true`/`false` para el job diario (por defecto `true`) |

---

## 5. Autenticación

Todos los endpoints de `/api/*` (excepto `POST /api/auth/login`) requieren un token JWT en el header:

```
Authorization: Bearer <token>
```

Roles disponibles (campo `rolCodigo` del payload):

| Rol | Código |
|-----|--------|
| Administrador | `ADMIN` |
| Secretaría | `SECRETARIA` |
| Profesor | `PROFESOR` |
| Estudiante | `ESTUDIANTE` |
| Tutor | `TUTOR` |

Los endpoints protegidos devuelven:

- `401` si falta el token o es inválido.
- `403` si el rol del usuario no tiene permiso para la operación.

### Formato de errores

Todas las respuestas de error usan la forma:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Ruta no encontrada: GET /api/x",
    "details": [{ "field": "nombre", "message": "nombre requerido" }]
  }
}
```

---

## 6. Referencia de la API

Base URL: `http://localhost:3000/api`

### 6.1 Sistema

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/health` | público | Estado del servicio y uptime |
| GET | `/api-docs` | público | Swagger UI |
| GET | `/api-docs.json` | público | Especificación OpenAPI |

### 6.2 Auth

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| POST | `/api/auth/login` | público | Inicia sesión. Body: `{ "username", "password" }` → `{ token, user }` |
| POST | `/api/auth/refresh` | autenticado | Renueva el token usando uno vigente |
| GET | `/api/auth/me` | autenticado | Datos del usuario autenticado |

### 6.3 Estudiantes

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/estudiantes` | ADMIN, SECRETARIA | Lista con filtros `search`, `tutor_id`, `grado_id`, `anio_lectivo_id`, `estado_matricula`, paginación `page`/`limit` |
| GET | `/api/estudiantes/:id` | autenticado* | Detalle (roles con acceso restringido a su vínculo) |
| GET | `/api/estudiantes/:id/ficha` | autenticado* | Ficha completa (matrícula actual, tutor, promedios por materia) |
| POST | `/api/estudiantes` | ADMIN, SECRETARIA | Crea estudiante; si no va `tutor_id`, recibe `tutor: { nombre, telefono, email }` y crea el tutor junto con el estudiante |
| PUT | `/api/estudiantes/:id` | ADMIN, SECRETARIA | Actualiza estudiante |
| DELETE | `/api/estudiantes/:id` | ADMIN | Elimina estudiante |

### 6.4 Tutores

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/tutores` | ADMIN, SECRETARIA | Lista tutores |
| GET | `/api/tutores/me/estudiantes` | autenticado | Estudiantes a cargo del tutor logueado |
| GET | `/api/tutores/:id` | ADMIN, SECRETARIA | Detalle de tutor |
| POST | `/api/tutores` | ADMIN, SECRETARIA | Crea tutor |
| PUT | `/api/tutores/:id` | ADMIN, SECRETARIA | Actualiza tutor |
| DELETE | `/api/tutores/:id` | ADMIN | Elimina tutor |

### 6.5 Profesores

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/profesores` | ADMIN, SECRETARIA | Lista profesores |
| GET | `/api/profesores/me/materias` | autenticado | Materias del profesor logueado |
| GET | `/api/profesores/me/horario` | autenticado | Horario del profesor logueado |
| GET | `/api/profesores/me/estudiantes` | autenticado | Estudiantes que toma el profesor logueado |
| GET | `/api/profesores/:id` | ADMIN, SECRETARIA | Detalle de profesor |
| POST | `/api/profesores` | ADMIN, SECRETARIA | Crea profesor |
| PUT | `/api/profesores/:id` | ADMIN, SECRETARIA | Actualiza profesor |
| PUT | `/api/profesores/:id/materias` | ADMIN, SECRETARIA | Asigna materias al profesor |
| DELETE | `/api/profesores/:id` | ADMIN | Elimina profesor |

### 6.6 Catálogos

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/especialidades` | autenticado | Lista especialidades |
| GET | `/api/especialidades/:id` | autenticado | Detalle |
| POST | `/api/especialidades` | ADMIN | Crea especialidad |
| PUT | `/api/especialidades/:id` | ADMIN | Actualiza especialidad |
| DELETE | `/api/especialidades/:id` | ADMIN | Elimina especialidad |
| GET | `/api/materias` | autenticado | Lista materias |
| GET | `/api/materias/:id` | autenticado | Detalle |
| POST | `/api/materias` | ADMIN | Crea materia |
| PUT | `/api/materias/:id` | ADMIN | Actualiza materia |
| PUT | `/api/materias/:id/profesores` | ADMIN, SECRETARIA | Asigna profesores a la materia |
| DELETE | `/api/materias/:id` | ADMIN | Elimina materia |
| GET | `/api/grados` | autenticado | Lista grados |
| GET | `/api/grados/:id` | autenticado | Detalle |
| POST | `/api/grados` | ADMIN | Crea grado |
| PUT | `/api/grados/:id` | ADMIN | Actualiza grado |
| DELETE | `/api/grados/:id` | ADMIN | Elimina grado |
| GET | `/api/roles` | autenticado | Lista roles |

### 6.7 Años lectivos y periodos

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/anios-lectivos` | autenticado | Lista años lectivos |
| GET | `/api/anios-lectivos/:id` | autenticado | Detalle |
| POST | `/api/anios-lectivos` | ADMIN | Crea año lectivo |
| PUT | `/api/anios-lectivos/:id` | ADMIN | Actualiza año lectivo |
| PATCH | `/api/anios-lectivos/:id/estado` | ADMIN | Cambia estado (`Activo`/`Cerrado`) |
| DELETE | `/api/anios-lectivos/:id` | ADMIN | Elimina año lectivo |
| GET | `/api/periodos-academicos` | autenticado | Lista periodos |
| GET | `/api/periodos-academicos/:id` | autenticado | Detalle |
| POST | `/api/periodos-academicos` | ADMIN | Crea periodo |
| PUT | `/api/periodos-academicos/:id` | ADMIN | Actualiza periodo |
| DELETE | `/api/periodos-academicos/:id` | ADMIN | Elimina periodo |

### 6.8 Matrículas

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/matriculas` | autenticado* | Lista con filtros `anio_lectivo_id`, `grado_id`, `estado`, `estudiante_id` (ESTUDIANTE/TUTOR ven solo lo suyo) |
| GET | `/api/matriculas/:id` | ADMIN, SECRETARIA | Detalle |
| POST | `/api/matriculas` | ADMIN, SECRETARIA | Crea matrícula. Valida duplicados por año y capacidad del grado → `409` |
| PATCH | `/api/matriculas/:id/estado` | ADMIN, SECRETARIA | Cambia estado (SECRETARIA solo `Pendiente→Activa→Retirada`) |
| PUT | `/api/matriculas/:id` | ADMIN, SECRETARIA | Actualiza matrícula |
| DELETE | `/api/matriculas/:id` | ADMIN | Elimina matrícula |

### 6.9 Horarios

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/horarios` | autenticado | Lista horarios |
| GET | `/api/horarios/:id` | ADMIN, SECRETARIA | Detalle |
| POST | `/api/horarios` | ADMIN, SECRETARIA | Crea horario (`materia_id`, `profesor_id`, `grado_id`, `anio_lectivo_id`, `dia`, `hora_inicio`, `hora_fin`, `aula`) |
| PUT | `/api/horarios/:id` | ADMIN, SECRETARIA | Actualiza horario |
| DELETE | `/api/horarios/:id` | ADMIN, SECRETARIA | Elimina horario |

### 6.10 Notas

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/notas` | autenticado | Lista notas |
| GET | `/api/notas/planilla` | autenticado | Planilla de notas |
| GET | `/api/notas/promedio/estudiante/:id` | autenticado* | Promedio del estudiante |
| GET | `/api/notas/:id` | ADMIN, SECRETARIA | Detalle |
| POST | `/api/notas` | ADMIN, PROFESOR | Registra nota (`estudiante_id`, `materia_id`, `periodo_id`, `nota` 1–5, `porcentaje`, `observaciones`) |
| PUT | `/api/notas/:id` | ADMIN, PROFESOR | Actualiza nota |
| DELETE | `/api/notas/:id` | ADMIN, PROFESOR | Elimina nota |

### 6.11 Asistencia

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/asistencias` | autenticado | Lista asistencias |
| GET | `/api/asistencias/resumen-mensual` | autenticado | Resumen mensual por estudiante |
| GET | `/api/asistencias/estudiante/:id` | autenticado* | Resumen de un estudiante |
| GET | `/api/asistencias/:id` | ADMIN, SECRETARIA | Detalle |
| POST | `/api/asistencias` | ADMIN, PROFESOR | Registra asistencia (`estudiante_id`, `materia_id`, `fecha`, `estado`: `Presente`/`Tarde`/`Ausente`/`Justificado`) |
| PUT | `/api/asistencias/:id` | ADMIN, PROFESOR | Actualiza asistencia |
| DELETE | `/api/asistencias/:id` | ADMIN, PROFESOR | Elimina asistencia |

### 6.12 Conceptos de pago

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/conceptos-pago` | autenticado | Lista conceptos |
| GET | `/api/conceptos-pago/:id` | autenticado | Detalle |
| POST | `/api/conceptos-pago` | ADMIN | Crea concepto (`nombre`, `monto_sugerido`) |
| PUT | `/api/conceptos-pago/:id` | ADMIN | Actualiza concepto |
| DELETE | `/api/conceptos-pago/:id` | ADMIN | Elimina concepto |

### 6.13 Pagos

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/pagos` | ADMIN, SECRETARIA, TUTOR | Lista pagos (TUTOR solo los de sus hijos). Filtros `estudiante_id`, `estado`, `concepto_id`, `periodo_referencia`, `anio`, `mes` |
| GET | `/api/pagos/resumen` | ADMIN, SECRETARIA | Resumen recaudado/pendiente/vencido por mes |
| GET | `/api/pagos/:id` | ADMIN, SECRETARIA | Detalle |
| POST | `/api/pagos` | ADMIN, SECRETARIA | Genera cobro (`estudiante_id`, `concepto_id`, `monto`, ...). El monto se sugiere desde `monto_sugerido` del concepto |
| POST | `/api/pagos/:id/pagar` | ADMIN, SECRETARIA | Marca como pagado (`fecha_pago`, `metodo_pago`) |
| PUT | `/api/pagos/:id` | ADMIN, SECRETARIA | Actualiza pago |
| DELETE | `/api/pagos/:id` | ADMIN | Elimina pago |

### 6.14 Usuarios

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/usuarios` | ADMIN | Lista usuarios |
| GET | `/api/usuarios/:id` | ADMIN | Detalle |
| POST | `/api/usuarios` | ADMIN | Crea usuario (`username`, `password`, `rol_id`, y vínculo a persona: `estudiante_id`, `profesor_id`, `tutor_id`, `personal_administrativo_id`) |
| PUT | `/api/usuarios/:id` | ADMIN | Actualiza usuario |
| DELETE | `/api/usuarios/:id` | ADMIN | Elimina usuario |

### 6.15 Notificaciones

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/notificaciones` | autenticado | Notificaciones del usuario logueado |
| GET | `/api/notificaciones/no-leidas/count` | autenticado | Número de no leídas |
| PATCH | `/api/notificaciones/leer-todas` | autenticado | Marca todas como leídas |
| PATCH | `/api/notificaciones/:id/leer` | autenticado | Marca una como leída |

> Nota: las rutas de **catálogos** (`especialidades`, `materias`, `grados`, `conceptos-pago`, `periodos-academicos`, `anios-lectivos`) siguen el mismo patrón: `GET` público-autenticado, `POST/PUT/DELETE` restringido a `ADMIN`.

---

## 7. Job de notificaciones

`src/jobs/generarNotificaciones.job.js` se ejecuta con `node-cron` todos los días a las **06:00** (si `CRON_ENABLED=true`):

1. **Pagos vencidos:** pasa `Pendiente → Vencido` y notifica a tutores y secretaría.
2. **Pagos próximos a vencer:** notifica a tutores y secretaría.
3. **Inasistencias:** notifica a secretaría cuando un estudiante acumula ≥ 3 ausencias en el mes.

Ejecución manual:

```bash
npm run job:run
```

---

## 8. Scripts

| Comando | Descripción |
|---------|-------------|
| `npm start` | Arranca el servidor |
| `npm run dev` | Arranca con recarga automática (`node --watch`) |
| `npm run seed` | Restaura el esquema y dataset demo |
| `npm run seed:gen` | Regenera el script de seed |
| `npm run job:run` | Ejecuta el job de notificaciones una vez |
| `npm run test:http` | Pruebas HTTP + control de acceso por rol |
| `npm run test:fixes` | Pruebas de servicios (regresiones) |

---

## 9. Seguridad

- Contraseñas almacenadas con **bcrypt**; nunca se devuelven en respuestas (ni hasheadas).
- JWT firmado con `JWT_SECRET` y expiración configurable (`JWT_EXPIRES_IN`).
- Control de acceso por rol validado **en el servidor** mediante middlewares.
- `CORS_ORIGIN` restringido al dominio del frontend (separar con comas para varios orígenes).
- Validación de entradas con `express-validator`.
