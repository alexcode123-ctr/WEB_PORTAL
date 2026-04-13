class BscController {
  // Perspectivas
  static async getPerspectives(req, res) {
    try {
      const result = await req.db.query('SELECT * FROM perspectives ORDER BY order_index ASC');
      
      // Obtener indicadores anidados (como un Dashboard completo)
      const indicatorsResult = await req.db.query(`
        SELECT i.*, iv.current_value, iv.gap, iv.status, iv.date_recorded 
        FROM indicators i
        LEFT JOIN LATERAL (
          SELECT * FROM indicator_values iv 
          WHERE iv.indicator_id = i.id 
          ORDER BY date_recorded DESC LIMIT 1
        ) iv ON true
      `);

      const perspectives = result.rows.map(p => ({
        ...p,
        indicators: indicatorsResult.rows.filter(i => i.perspective_id === p.id)
      }));

      // ===========================
      // BSC AUTOMATION: PROYECTOS Y FINANZAS
      // ===========================
      const projectsRes = await req.db.query('SELECT status, budget FROM projects');
      const tasksRes = await req.db.query('SELECT status FROM project_tasks');
      
      const totalProjects = projectsRes.rows.length;
      const completedProjects = projectsRes.rows.filter(p => p.status === 'Terminado').length;
      
      const totalTasks = tasksRes.rows.length;
      const completedTasks = tasksRes.rows.filter(t => t.status === 'completed').length;
      const taskRatio = totalTasks > 0 ? completedTasks / totalTasks : 0;
      const projRatio = totalProjects > 0 ? completedProjects / totalProjects : 0;

      // Extracción de Presupuestos Acumulados
      const budgetRes = await req.db.query("SELECT SUM(budget) as total FROM projects");
      const budgetExecRes = await req.db.query("SELECT SUM(budget) as total FROM projects WHERE status = 'Terminado'");
      
      const totalBudget = parseFloat(budgetRes.rows[0].total || 0);
      const executedBudget = parseFloat(budgetExecRes.rows[0].total || 0);
      const budgetRatio = totalBudget > 0 ? executedBudget / totalBudget : 0;

      const automatedPerspective = {
        id: 'auto-projects',
        name: 'Operaciones Renovable (Automática)',
        description: 'Métricas calculadas en tiempo real de la base de datos de proyectos.',
        indicators: [
          {
            id: 'auto-ind-1',
            name: 'Progreso General de Tareas',
            description: 'Porcentaje de progreso de todas las tareas del sistema',
            unit: '%',
            baseline: '0.00',
            target: '100.00',
            current_value: (taskRatio * 100).toFixed(2),
            gap: (100 - (taskRatio * 100)).toFixed(2),
            status: taskRatio >= 0.8 ? 'verde' : taskRatio >= 0.5 ? 'amarillo' : 'rojo'
          },
          {
            id: 'auto-ind-2',
            name: 'Proyectos Terminados',
            description: 'Cantidad de proyectos finalizados vs meta',
            unit: 'Proyectos',
            baseline: '0',
            target: Math.max(totalProjects, 1).toString(),
            current_value: completedProjects.toString(),
            gap: (totalProjects - completedProjects).toString(),
            status: projRatio >= 0.8 ? 'verde' : projRatio >= 0.5 ? 'amarillo' : 'rojo'
          },
          {
            id: 'auto-ind-3',
            name: 'Ejecución Presupuestaria',
            description: 'Presupuesto recuperado/ejecutado por proyectos terminados',
            unit: '$ USD',
            baseline: '0.00',
            target: totalBudget.toFixed(2),
            current_value: executedBudget.toFixed(2),
            gap: (totalBudget - executedBudget).toFixed(2),
            status: budgetRatio >= 0.8 ? 'verde' : budgetRatio >= 0.5 ? 'amarillo' : 'rojo'
          }
        ]
      };

      res.json([...perspectives, automatedPerspective]);
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ message: 'Error en el servidor' });
    }
  }

  // Indicadores
  static async createIndicator(req, res) {
    try {
      const { name, description, perspective_id, unit, baseline, target, weight } = req.body;
      const result = await req.db.query(
        `INSERT INTO indicators (name, description, perspective_id, unit, baseline, target, weight)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [name, description, perspective_id, unit, baseline, target, weight]
      );
      res.status(201).json({ message: 'Indicador creado', indicator: result.rows[0] });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ message: 'Error en el servidor' });
    }
  }

  static async deleteIndicator(req, res) {
    try {
      const { id } = req.params;
      const result = await req.db.query('DELETE FROM indicators WHERE id = $1 RETURNING id', [id]);
      if (result.rows.length === 0) return res.status(404).json({ message: 'Indicador no encontrado' });
      res.json({ message: 'Indicador eliminado permanentemente' });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ message: 'Error en el servidor' });
    }
  }

  // Registro de valores y lógica de BSC
  static async recordIndicatorValue(req, res) {
    try {
      const { indicator_id, current_value, notes } = req.body;
      const recorded_by = req.user ? req.user.id : null;

      // Evaluar la meta
      const indResult = await req.db.query('SELECT target FROM indicators WHERE id = $1', [indicator_id]);
      if (indResult.rows.length === 0) return res.status(404).json({ message: 'Indicador no encontrado' });
      
      const target = parseFloat(indResult.rows[0].target);
      const value = parseFloat(current_value);
      
      // LOGICA DE BSC: cálculo de brecha y estado
      // Asumimos que más alto es mejor, brecha = target - current_value
      // Si value >= target (status verde)
      // Si value >= target * 0.8 (status amarillo)
      // Si value < target * 0.8 (status rojo)
      const gap = target - value;
      let status = 'rojo';
      if (value >= target) status = 'verde';
      else if (value >= target * 0.8) status = 'amarillo';

      const result = await req.db.query(
        `INSERT INTO indicator_values (indicator_id, current_value, gap, status, notes, recorded_by)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [indicator_id, value, gap, status, notes, recorded_by]
      );
      res.status(201).json({ message: 'Valor registrado', record: result.rows[0] });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ message: 'Error en el servidor' });
    }
  }
}

module.exports = BscController;
