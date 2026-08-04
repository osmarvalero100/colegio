const bcrypt = require('bcrypt');
const { query, getConnection } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

const CAMPOS = 'u.id, u.username, u.rol_id, u.estudiante_id, u.profesor_id, u.personal_administrativo_id, u.tutor_id';

async function listar({ search = '', rol_id, page = 1, limit = 100 }) {
  const offset = (page - 1) * limit;
  const condiciones = [];
  const params = [];
  if (search) {
    condiciones.push('(u.username LIKE ? OR pa.nombre LIKE ? OR p.nombre LIKE ? OR e.nombre LIKE ? OR t.nombre LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (rol_id) { condiciones.push('u.rol_id = ?'); params.push(rol_id); }
  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const rows = await query(
    `SELECT ${CAMPOS}, r.codigo AS rolCodigo, r.nombre AS rolNombre,
            COALESCE(CONCAT(pa.nombre,' ',pa.apellido), CONCAT(p.nombre,' ',p.apellido),
                     CONCAT(e.nombre,' ',e.apellido), t.nombre) AS persona_nombre
     FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     LEFT JOIN personal_administrativo pa ON pa.id = u.personal_administrativo_id
     LEFT JOIN profesores p ON p.id = u.profesor_id
     LEFT JOIN estudiantes e ON e.id = u.estudiante_id
     LEFT JOIN tutores t ON t.id = u.tutor_id
     ${where} ORDER BY u.id LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(
    `SELECT COUNT(*) AS n FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     LEFT JOIN personal_administrativo pa ON pa.id = u.personal_administrativo_id
     LEFT JOIN profesores p ON p.id = u.profesor_id
     LEFT JOIN estudiantes e ON e.id = u.estudiante_id
     LEFT JOIN tutores t ON t.id = u.tutor_id
     ${where}`,
    params
  );
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query(
    `SELECT ${CAMPOS}, r.codigo AS rolCodigo, r.nombre AS rolNombre,
            COALESCE(CONCAT(pa.nombre,' ',pa.apellido), CONCAT(p.nombre,' ',p.apellido),
                     CONCAT(e.nombre,' ',e.apellido), t.nombre) AS persona_nombre
     FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     LEFT JOIN personal_administrativo pa ON pa.id = u.personal_administrativo_id
     LEFT JOIN profesores p ON p.id = u.profesor_id
     LEFT JOIN estudiantes e ON e.id = u.estudiante_id
     LEFT JOIN tutores t ON t.id = u.tutor_id
     WHERE u.id = ?`,
    [id]
  );
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado');
  return rows[0];
}

function contarFks({ estudiante_id, profesor_id, personal_administrativo_id, tutor_id }) {
  return [estudiante_id, profesor_id, personal_administrativo_id, tutor_id].filter((v) => v != null && v !== '' && v !== 0).length;
}

async function crear(data) {
  const { username, password, rol_id, estudiante_id, profesor_id, personal_administrativo_id, tutor_id, persona } = data;
  if (!username || !password || !rol_id) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'username, password y rol_id son requeridos');
  }
  const [rol] = await query('SELECT id, codigo FROM roles WHERE id = ?', [rol_id]);
  if (!rol) throw new ApiError(400, 'INVALID_REFERENCE', 'El rol no existe');

  const [userDup] = await query('SELECT id FROM usuarios WHERE username = ?', [username]);
  if (userDup) throw new ApiError(409, 'DUPLICADO', 'El username ya está en uso');

  const conn = await getConnection();
  try {
    await conn.beginTransaction();
    let pidAdmin = personal_administrativo_id || null;
    let pidProfesor = profesor_id || null;
    let pidEstudiante = estudiante_id || null;
    let pidTutor = tutor_id || null;

    if (rol.codigo === 'ADMIN' || rol.codigo === 'SECRETARIA') {
      if (!pidAdmin) {
        if (!persona || !persona.nombre || !persona.apellido) {
          throw new ApiError(400, 'PERSONA_REQUERIDA', 'Para un rol ADMIN/SECRETARIA debe enviar persona (nombre y apellido) o personal_administrativo_id');
        }
        const [pa] = await conn.query(
          'INSERT INTO personal_administrativo (nombre, apellido, email, telefono, cargo) VALUES (?,?,?,?,?)',
          [persona.nombre, persona.apellido, persona.email || null, persona.telefono || null, persona.cargo || null]
        );
        pidAdmin = pa.insertId;
      } else {
        const [paRows] = await conn.query('SELECT id FROM personal_administrativo WHERE id = ?', [pidAdmin]);
        if (!paRows[0]) throw new ApiError(400, 'INVALID_REFERENCE', 'El personal administrativo no existe');
      }
    } else {
      if (pidAdmin) {
        const [paRows] = await conn.query('SELECT id FROM personal_administrativo WHERE id = ?', [pidAdmin]);
        if (!paRows[0]) throw new ApiError(400, 'INVALID_REFERENCE', 'El personal administrativo no existe');
      }
    }

    if (pidProfesor) {
      const [profRows] = await conn.query('SELECT id FROM profesores WHERE id = ?', [pidProfesor]);
      if (!profRows[0]) throw new ApiError(400, 'INVALID_REFERENCE', 'El profesor no existe');
    }
    if (pidEstudiante) {
      const [estRows] = await conn.query('SELECT id FROM estudiantes WHERE id = ?', [pidEstudiante]);
      if (!estRows[0]) throw new ApiError(400, 'INVALID_REFERENCE', 'El estudiante no existe');
    }
    if (pidTutor) {
      const [tutRows] = await conn.query('SELECT id FROM tutores WHERE id = ?', [pidTutor]);
      if (!tutRows[0]) throw new ApiError(400, 'INVALID_REFERENCE', 'El tutor no existe');
    }

    const n = contarFks({ estudiante_id: pidEstudiante, profesor_id: pidProfesor, personal_administrativo_id: pidAdmin, tutor_id: pidTutor });
    if (n !== 1) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'El usuario debe estar vinculado a exactamente una persona (estudiante, profesor, administrativo o tutor)');
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await conn.query(
      `INSERT INTO usuarios (username, password, rol_id, estudiante_id, profesor_id, personal_administrativo_id, tutor_id)
       VALUES (?,?,?,?,?,?,?)`,
      [username, hash, rol_id, pidEstudiante, pidProfesor, pidAdmin, pidTutor]
    );
    await conn.commit();
    return obtenerPorId(result.insertId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function actualizar(id, data) {
  const usuario = await obtenerPorId(id);
  const { username, rol_id, password } = data;
  if (username && username !== usuario.username) {
    const [dup] = await query('SELECT id FROM usuarios WHERE username = ? AND id <> ?', [username, id]);
    if (dup) throw new ApiError(409, 'DUPLICADO', 'El username ya está en uso');
  }
  const campos = [];
  const params = [];
  if (username) { campos.push('username = ?'); params.push(username); }
  if (rol_id) {
    const [rol] = await query('SELECT id FROM roles WHERE id = ?', [rol_id]);
    if (!rol) throw new ApiError(400, 'INVALID_REFERENCE', 'El rol no existe');
    campos.push('rol_id = ?'); params.push(rol_id);
  }
  if (password) {
    if (password.length < 6) throw new ApiError(400, 'VALIDATION_ERROR', 'La contraseña debe tener al menos 6 caracteres');
    const hash = await bcrypt.hash(password, 10);
    campos.push('password = ?'); params.push(hash);
  }
  if (!campos.length) return usuario;
  params.push(id);
  await query(`UPDATE usuarios SET ${campos.join(', ')} WHERE id = ?`, params);
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM usuarios WHERE id = ?', [id]);
  return { id };
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar };
