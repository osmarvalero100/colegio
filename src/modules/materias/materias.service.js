const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

async function listar({ search = '', page = 1, limit = 100, conProfesores = false }) {
  const offset = (page - 1) * limit;
  const where = search ? 'WHERE (m.nombre LIKE ? OR m.codigo LIKE ?)' : '';
  const params = search ? [`%${search}%`, `%${search}%`] : [];
  const base = `FROM materias m ${where}`;
  const rows = await query(`SELECT m.* ${base} ORDER BY m.nombre LIMIT ? OFFSET ?`, [...params, Number(limit), Number(offset)]);
  const total = await query(`SELECT COUNT(*) AS n ${base}`, params);
  if (conProfesores && rows.length) {
    const ids = rows.map((r) => r.id);
    const rels = await query(
      `SELECT mp.materia_id, p.id AS profesor_id, p.nombre, p.apellido
       FROM materias_profesores mp JOIN profesores p ON p.id = mp.profesor_id
       WHERE mp.materia_id IN (?)`,
      [ids]
    );
    rows.forEach((m) => { m.profesores = rels.filter((r) => r.materia_id === m.id); });
  }
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id, conProfesores = false) {
  const rows = await query('SELECT * FROM materias WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Materia no encontrada');
  const materia = rows[0];
  if (conProfesores) {
    materia.profesores = await query(
      `SELECT p.* FROM materias_profesores mp JOIN profesores p ON p.id = mp.profesor_id WHERE mp.materia_id = ?`,
      [id]
    );
  }
  return materia;
}

async function crear(data) {
  const { nombre, codigo } = data;
  if (codigo) {
    const [existing] = await query('SELECT id FROM materias WHERE codigo = ?', [codigo]);
    if (existing) throw new ApiError(409, 'DUPLICADO', 'Ya existe una materia con ese código');
  }
  const result = await query('INSERT INTO materias (nombre, codigo) VALUES (?,?)', [nombre, codigo || null]);
  return obtenerPorId(result.insertId);
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const { nombre, codigo } = data;
  if (codigo) {
    const [existing] = await query('SELECT id FROM materias WHERE codigo = ? AND id <> ?', [codigo, id]);
    if (existing) throw new ApiError(409, 'DUPLICADO', 'Ya existe una materia con ese código');
  }
  await query('UPDATE materias SET nombre = ?, codigo = ? WHERE id = ?', [nombre, codigo || null, id]);
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM materias WHERE id = ?', [id]);
  return { id };
}

async function asignarProfesores(materiaId, profesorIds) {
  await obtenerPorId(materiaId);
  const profesorIdsValidos = Array.isArray(profesorIds) ? [...new Set(profesorIds.map(Number))] : [];
  if (profesorIdsValidos.length) {
    const count = await query('SELECT COUNT(*) AS n FROM profesores WHERE id IN (?)', [profesorIdsValidos]);
    if (count[0].n !== profesorIdsValidos.length) throw new ApiError(400, 'INVALID_REFERENCE', 'Uno o más profesores no existen');
  }
  await query('DELETE FROM materias_profesores WHERE materia_id = ?', [materiaId]);
  for (const pid of profesorIdsValidos) {
    try {
      await query('INSERT INTO materias_profesores (materia_id, profesor_id) VALUES (?,?)', [materiaId, pid]);
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') continue;
      throw err;
    }
  }
  return obtenerPorId(materiaId, true);
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar, asignarProfesores };
