// controllers/taskController.js
class TaskController {
  static async getTasksByProject(req, res) {
    try {
      const { projectId } = req.params;
      const result = await req.db.query(`
        SELECT t.*, u.first_name, u.last_name 
        FROM project_tasks t
        LEFT JOIN users u ON t.assigned_to = u.id
        WHERE t.project_id = $1 AND t.deleted_at IS NULL
        ORDER BY t.created_at ASC
      `, [projectId]);
      res.json(result.rows);
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ message: 'Error en el servidor' });
    }
  }

  static async createTask(req, res) {
    try {
      const { project_id, name, description, assigned_to, assigned_department, due_date } = req.body;
      const result = await req.db.query(
        `INSERT INTO project_tasks (project_id, name, description, assigned_to, assigned_department, due_date)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [project_id, name, description, assigned_to || null, assigned_department || null, due_date || null]
      );
      res.status(201).json({ message: 'Tarea creada', task: result.rows[0] });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ message: 'Error en el servidor' });
    }
  }

  static async updateTask(req, res) {
    try {
      const { id } = req.params;
      const { name, description, status, assigned_to, assigned_department, due_date } = req.body;
      const result = await req.db.query(
        `UPDATE project_tasks 
         SET name = COALESCE($1, name), description = COALESCE($2, description),
             status = COALESCE($3, status), assigned_to = COALESCE($4, assigned_to),
             assigned_department = COALESCE($5, assigned_department),
             due_date = COALESCE($6, due_date), updated_at = NOW()
         WHERE id = $7 AND deleted_at IS NULL RETURNING *`,
        [name, description, status, assigned_to, assigned_department, due_date, id]
      );
      if (result.rows.length === 0) return res.status(404).json({ message: 'Tarea no encontrada' });
      res.json({ message: 'Tarea actualizada', task: result.rows[0] });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ message: 'Error en el servidor' });
    }
  }

  static async deleteTask(req, res) {
    try {
      const { id } = req.params;
      const result = await req.db.query('UPDATE project_tasks SET deleted_at = NOW() WHERE id = $1 RETURNING id', [id]);
      if (result.rows.length === 0) return res.status(404).json({ message: 'Tarea no encontrada' });
      res.json({ message: 'Tarea eliminada' });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ message: 'Error en el servidor' });
    }
  }
}

module.exports = TaskController;
