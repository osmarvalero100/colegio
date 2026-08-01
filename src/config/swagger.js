const swaggerJSDoc = require('swagger-jsdoc');

const baseUrl = process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 3000}`;

const schemas = {
  Rol: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      codigo: { type: 'string', example: 'ADMIN' },
      nombre: { type: 'string' },
      descripcion: { type: 'string', nullable: true },
    },
  },
  Tutor: {
    type: 'object',
    required: ['nombre', 'telefono'],
    properties: {
      id: { type: 'integer' },
      nombre: { type: 'string' },
      telefono: { type: 'string' },
      email: { type: 'string', nullable: true },
    },
  },
  Especialidad: {
    type: 'object',
    required: ['nombre'],
    properties: { id: { type: 'integer' }, nombre: { type: 'string' } },
  },
  PersonalAdministrativo: {
    type: 'object',
    required: ['nombre', 'apellido'],
    properties: {
      id: { type: 'integer' },
      nombre: { type: 'string' },
      apellido: { type: 'string' },
      email: { type: 'string', nullable: true },
      telefono: { type: 'string', nullable: true },
      cargo: { type: 'string', nullable: true },
    },
  },
  AnioLectivo: {
    type: 'object',
    required: ['anio'],
    properties: {
      id: { type: 'integer' },
      anio: { type: 'integer', example: 2026 },
      fecha_inicio: { type: 'string', format: 'date', nullable: true },
      fecha_fin: { type: 'string', format: 'date', nullable: true },
      estado: { type: 'string', enum: ['Activo', 'Cerrado'], example: 'Activo' },
    },
  },
  PeriodoAcademico: {
    type: 'object',
    required: ['anio_lectivo_id', 'numero', 'nombre'],
    properties: {
      id: { type: 'integer' },
      anio_lectivo_id: { type: 'integer' },
      numero: { type: 'integer', example: 1 },
      nombre: { type: 'string', example: 'Periodo 1' },
      fecha_inicio: { type: 'string', format: 'date', nullable: true },
      fecha_fin: { type: 'string', format: 'date', nullable: true },
      ponderacion: { type: 'number', example: 25 },
    },
  },
  Grado: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      grado: { type: 'string', example: '9°' },
      nivel: { type: 'string', example: 'Bachillerato', nullable: true },
      seccion: { type: 'string', example: 'A', nullable: true },
      capacidad: { type: 'integer', nullable: true },
    },
  },
  Estudiante: {
    type: 'object',
    required: ['nombre', 'apellido', 'tutor_id'],
    properties: {
      id: { type: 'integer' },
      nombre: { type: 'string' },
      apellido: { type: 'string' },
      fecha_nacimiento: { type: 'string', format: 'date', nullable: true },
      direccion: { type: 'string', nullable: true },
      telefono: { type: 'string', nullable: true },
      email: { type: 'string', nullable: true },
      tutor_id: { type: 'integer' },
    },
  },
  Profesor: {
    type: 'object',
    required: ['nombre', 'apellido', 'especialidad_id'],
    properties: {
      id: { type: 'integer' },
      nombre: { type: 'string' },
      apellido: { type: 'string' },
      email: { type: 'string', nullable: true },
      telefono: { type: 'string', nullable: true },
      especialidad_id: { type: 'integer' },
    },
  },
  Materia: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      nombre: { type: 'string' },
      codigo: { type: 'string', nullable: true },
    },
  },
  MateriaProfesor: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      materia_id: { type: 'integer' },
      profesor_id: { type: 'integer' },
    },
  },
  Matricula: {
    type: 'object',
    required: ['estudiante_id', 'grado_id', 'anio_lectivo_id'],
    properties: {
      id: { type: 'integer' },
      estudiante_id: { type: 'integer' },
      grado_id: { type: 'integer' },
      anio_lectivo_id: { type: 'integer' },
      fecha_matricula: { type: 'string', format: 'date', nullable: true },
      estado: { type: 'string', enum: ['Activa', 'Pendiente', 'Retirada'], example: 'Activa' },
    },
  },
  Horario: {
    type: 'object',
    required: ['materia_id', 'profesor_id', 'grado_id', 'anio_lectivo_id', 'dia', 'hora_inicio', 'hora_fin'],
    properties: {
      id: { type: 'integer' },
      materia_id: { type: 'integer' },
      profesor_id: { type: 'integer' },
      grado_id: { type: 'integer' },
      anio_lectivo_id: { type: 'integer' },
      dia: { type: 'string', enum: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'] },
      hora_inicio: { type: 'string', format: 'time', example: '07:00' },
      hora_fin: { type: 'string', format: 'time', example: '08:00' },
      aula: { type: 'string', nullable: true },
    },
  },
  Nota: {
    type: 'object',
    required: ['estudiante_id', 'materia_id', 'periodo_id', 'nota'],
    properties: {
      id: { type: 'integer' },
      estudiante_id: { type: 'integer' },
      materia_id: { type: 'integer' },
      periodo_id: { type: 'integer' },
      nota: { type: 'number', minimum: 1, maximum: 5, example: 4.2 },
      porcentaje: { type: 'number', example: 100 },
      observaciones: { type: 'string', nullable: true },
    },
  },
  Asistencia: {
    type: 'object',
    required: ['estudiante_id', 'materia_id', 'fecha', 'estado'],
    properties: {
      id: { type: 'integer' },
      estudiante_id: { type: 'integer' },
      materia_id: { type: 'integer' },
      fecha: { type: 'string', format: 'date' },
      estado: { type: 'string', enum: ['Presente', 'Tarde', 'Ausente', 'Justificado'] },
      observaciones: { type: 'string', nullable: true },
    },
  },
  ConceptoPago: {
    type: 'object',
    required: ['nombre'],
    properties: {
      id: { type: 'integer' },
      nombre: { type: 'string' },
      monto_sugerido: { type: 'number', nullable: true, example: 350000 },
    },
  },
  Pago: {
    type: 'object',
    required: ['estudiante_id', 'concepto_id'],
    properties: {
      id: { type: 'integer' },
      estudiante_id: { type: 'integer' },
      concepto_id: { type: 'integer' },
      periodo_referencia: { type: 'string', nullable: true, example: 'Julio 2026' },
      monto: { type: 'number', example: 350000 },
      fecha_emision: { type: 'string', format: 'date', nullable: true },
      fecha_vencimiento: { type: 'string', format: 'date', nullable: true },
      fecha_pago: { type: 'string', format: 'date', nullable: true },
      estado: { type: 'string', enum: ['Pagado', 'Pendiente', 'Vencido'] },
      metodo_pago: { type: 'string', nullable: true },
    },
  },
  Usuario: {
    type: 'object',
    required: ['username', 'password', 'rol_id'],
    properties: {
      id: { type: 'integer' },
      username: { type: 'string' },
      password: { type: 'string', writeOnly: true, example: '********' },
      rol_id: { type: 'integer' },
      estudiante_id: { type: 'integer', nullable: true },
      profesor_id: { type: 'integer', nullable: true },
      personal_administrativo_id: { type: 'integer', nullable: true },
      tutor_id: { type: 'integer', nullable: true },
    },
  },
  TipoNotificacion: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      codigo: { type: 'string' },
      descripcion: { type: 'string', nullable: true },
    },
  },
  Notificacion: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      tipo_id: { type: 'integer' },
      usuario_id: { type: 'integer' },
      titulo: { type: 'string' },
      mensaje: { type: 'string' },
      referencia_tabla: { type: 'string', nullable: true },
      referencia_id: { type: 'integer', nullable: true },
      leida: { type: 'boolean' },
      fecha_creacion: { type: 'string', format: 'date-time' },
      fecha_lectura: { type: 'string', format: 'date-time', nullable: true },
    },
  },
  LoginRequest: {
    type: 'object',
    required: ['username', 'password'],
    properties: {
      username: { type: 'string' },
      password: { type: 'string' },
    },
  },
  LoginResponse: {
    type: 'object',
    properties: {
      token: { type: 'string' },
      user: { type: 'object' },
    },
  },
  ErrorResponse: {
    type: 'object',
    properties: {
      error: {
        type: 'object',
        properties: {
          code: { type: 'string' },
          message: { type: 'string' },
          details: {
            type: 'array',
            items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } },
          },
        },
      },
    },
  },
};

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ERP Colegio San Rafael — API',
      version: '1.0.0',
      description:
        'API REST del sistema académico del Colegio San Rafael. Incluye gestión de estudiantes, matrículas, notas, asistencia, horarios, pagos, usuarios, roles y notificaciones. Autenticación por JWT (Bearer).',
    },
    servers: [{ url: baseUrl, description: 'Servidor actual' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas,
    },
    tags: [
      { name: 'Auth', description: 'Autenticación y sesión' },
      { name: 'Estudiantes', description: 'Gestión de estudiantes' },
      { name: 'Tutores', description: 'Gestión de tutores' },
      { name: 'Profesores', description: 'Gestión de profesores' },
      { name: 'Especialidades', description: 'Catálogo de especialidades' },
      { name: 'Materias', description: 'Catálogo de materias' },
      { name: 'Grados', description: 'Catálogo de grados' },
      { name: 'Años Lectivos', description: 'Años lectivos' },
      { name: 'Periodos Académicos', description: 'Periodos dentro del año lectivo' },
      { name: 'Conceptos de Pago', description: 'Catálogo de conceptos de pago' },
      { name: 'Matrículas', description: 'Gestión de matrículas' },
      { name: 'Horarios', description: 'Gestión de horarios' },
      { name: 'Notas', description: 'Gestión de notas' },
      { name: 'Asistencia', description: 'Gestión de asistencia' },
      { name: 'Pagos', description: 'Gestión de pagos' },
      { name: 'Usuarios', description: 'Gestión de usuarios' },
      { name: 'Roles', description: 'Catálogo de roles' },
      { name: 'Notificaciones', description: 'Notificaciones del usuario autenticado' },
      { name: 'Sistema', description: 'Endpoints de sistema' },
    ],
  },
  apis: ['src/modules/**/*.routes.js'],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = { swaggerSpec };
