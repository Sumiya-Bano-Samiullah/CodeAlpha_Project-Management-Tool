const db = require('../config/db');

// Create Task Card
const createTask = async (req, res) => {
  const { task_project_id, task_title, task_description, task_priority, task_assigned_to, task_due_date } = req.body;
  const createdBy = req.user.user_id;

  try {
    if (!task_project_id || !task_title) {
      return res.status(400).json({ message: 'Project ID and Task Title are required' });
    }

    const [result] = await db.query(
      `INSERT INTO tasks 
      (task_project_id, task_title, task_description, task_priority, task_assigned_to, task_created_by, task_due_date) 
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        task_project_id,
        task_title,
        task_description || '',
        task_priority || 'medium',
        task_assigned_to || null,
        createdBy,
        task_due_date || null,
      ]
    );

    const [newTask] = await db.query(
      `SELECT t.*, u.user_name AS assigned_user_name 
       FROM tasks t 
       LEFT JOIN users u ON t.task_assigned_to = u.user_id 
       WHERE t.task_id = ?`,
      [result.insertId]
    );

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${task_project_id}`).emit('taskCreated', newTask[0]);

      if (task_assigned_to) {
        const notifMsg = `New task assigned to you: "${task_title}"`;
        await db.query(
          'INSERT INTO notifications (notification_user_id, notification_message) VALUES (?, ?)',
          [task_assigned_to, notifMsg]
        );
        io.to(`user_${task_assigned_to}`).emit('newNotification', { message: notifMsg });
      }
    }

    res.status(201).json(newTask[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get All Tasks of a Project
const getProjectTasks = async (req, res) => {
  const { projectId } = req.params;

  try {
    const [tasks] = await db.query(
      `SELECT t.*, u.user_name AS assigned_user_name 
       FROM tasks t 
       LEFT JOIN users u ON t.task_assigned_to = u.user_id 
       WHERE t.task_project_id = ?
       ORDER BY t.task_created_at DESC`,
      [projectId]
    );

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update Task Status or Details
const updateTask = async (req, res) => {
  const { taskId } = req.params;
  const { task_status, task_title, task_description, task_priority, task_assigned_to } = req.body;

  try {
    const [existing] = await db.query('SELECT * FROM tasks WHERE task_id = ?', [taskId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const oldTask = existing[0];

    await db.query(
      `UPDATE tasks SET 
        task_status = COALESCE(?, task_status),
        task_title = COALESCE(?, task_title),
        task_description = COALESCE(?, task_description),
        task_priority = COALESCE(?, task_priority),
        task_assigned_to = COALESCE(?, task_assigned_to)
       WHERE task_id = ?`,
      [task_status, task_title, task_description, task_priority, task_assigned_to, taskId]
    );

    const [updatedTask] = await db.query(
      `SELECT t.*, u.user_name AS assigned_user_name 
       FROM tasks t 
       LEFT JOIN users u ON t.task_assigned_to = u.user_id 
       WHERE t.task_id = ?`,
      [taskId]
    );

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${oldTask.task_project_id}`).emit('taskUpdated', updatedTask[0]);
    }

    res.json(updatedTask[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete Task
const deleteTask = async (req, res) => {
  const { taskId } = req.params;

  try {
    const [existing] = await db.query('SELECT * FROM tasks WHERE task_id = ?', [taskId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const projectId = existing[0].task_project_id;
    await db.query('DELETE FROM tasks WHERE task_id = ?', [taskId]);

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${projectId}`).emit('taskDeleted', Number(taskId));
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createTask, getProjectTasks, updateTask, deleteTask };
