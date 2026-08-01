const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

function determinarPersona(u) {
  if (u.estudiante_id) return { personType: 'estudiante', personId: u.estudiante_id };
  if (u.profesor_id) return { personType: 'profesor', personId: u.profesor_id };
  if (u.personal_administrativo_id) return { personType: 'administrativo', personId: u.personal_administrativo_id };
  if (u.tutor_id) return { personType: 'tutor', personId: u.tutor_id };
  return { personType: null, personId: null };
}

async function obtenerNombrePersona(u) {
  const { personType, personId } = determinarPersona(u);
  if (!personId) return '';
  let fila = null;
  if (personType === 'estudiante') {
    [fila] = await query('SELECT nombre, apellido FROM estudiantes WHERE id = ?', [personId]);
  } else if (personType === 'profesor') {
    [fila] = await query('SELECT nombre, apellido FROM profesores WHERE id = ?', [personId]);
  } else if (personType === 'administrativo') {
    [fila] = await query('SELECT nombre, apellido FROM personal_administrativo WHERE id = ?', [personId]);
  } else if (personType === 'tutor') {
    [fila] = await query('SELECT nombre FROM tutores WHERE id = ?', [personId]);
  }
  if (!fila) return '';
  return [fila.nombre, fila.apellido].filter(Boolean).join(' ');
}

async function login({ username, password }) {
  const [user] = await query(
    `SELECT u.*, r.codigo AS rolCodigo, r.nombre AS rolNombre
     FROM usuarios u JOIN roles r ON r.id = u.rol_id
     WHERE u.username = ?`,
    [username]
  );

  if (!user) {
    throw new ApiError(401, 'CREDENCIALES_INVALIDAS', 'Usuario o contraseña incorrectos');
  }

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) {
    throw new ApiError(401, 'CREDENCIALES_INVALIDAS', 'Usuario o contraseña incorrectos');
  }

  const { personType, personId } = determinarPersona(user);
  const personaNombre = await obtenerNombrePersona(user);

  const payload = {
    userId: user.id,
    username: user.username,
    rolId: user.rol_id,
    rolCodigo: user.rolCodigo,
    rolNombre: user.rolNombre,
    personType,
    personId,
    personaNombre,
  };

  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });

  return { token, user: payload };
}

async function refresh(payload) {
  if (!payload || !payload.userId) {
    throw new ApiError(401, 'INVALID_TOKEN', 'Token inválido');
  }
  const [user] = await query(
    `SELECT u.*, r.codigo AS rolCodigo, r.nombre AS rolNombre
     FROM usuarios u JOIN roles r ON r.id = u.rol_id
     WHERE u.id = ?`,
    [payload.userId]
  );
  if (!user) {
    throw new ApiError(401, 'INVALID_TOKEN', 'Usuario no encontrado');
  }
  const { personType, personId } = determinarPersona(user);
  const personaNombre = await obtenerNombrePersona(user);
  const nuevoPayload = {
    userId: user.id,
    username: user.username,
    rolId: user.rol_id,
    rolCodigo: user.rolCodigo,
    rolNombre: user.rolNombre,
    personType,
    personId,
    personaNombre,
  };
  const token = jwt.sign(nuevoPayload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
  return { token, user: nuevoPayload };
}

async function me(userId) {
  const [user] = await query(
    `SELECT u.id, u.username, u.rol_id, r.codigo AS rolCodigo, r.nombre AS rolNombre,
            u.estudiante_id, u.profesor_id, u.personal_administrativo_id, u.tutor_id
     FROM usuarios u JOIN roles r ON r.id = u.rol_id
     WHERE u.id = ?`,
    [userId]
  );
  if (!user) {
    throw new ApiError(404, 'USUARIO_NO_ENCONTRADO', 'Usuario no encontrado');
  }
  const { personType, personId } = determinarPersona(user);
  const personaNombre = await obtenerNombrePersona(user);
  return { id: user.id, username: user.username, rolId: user.rol_id, rolCodigo: user.rolCodigo, rolNombre: user.rolNombre, personType, personId, personaNombre };
}

module.exports = { login, refresh, me, determinarPersona };
