const db = require('../config/db');

// Add Comment to a Task
const addComment = async (req, res) => {
  const { comment_task_id, comment_message } = req.body;
  const userId = req.user.user_id;

  try {
    if (!comment_task_id || !comment_message) {
      return res.status(400).json({ message: 'Task ID and comment message are required' });
    }

    const [result] = await db.query(
      'INSERT INTO comments (comment_task_id, comment_user_id, comment_message) VALUES (?, ?, ?)',
      [comment_task_id, userId, comment_message]
    );

    const [newComment] = await db.query(
      `SELECT c.*, u.user_name 
       FROM comments c 
       JOIN users u ON c.comment_user_id = u.user_id 
       WHERE c.comment_id = ?`,
      [result.insertId]
    );

    const [tasks] = await db.query('SELECT * FROM tasks WHERE task_id = ?', [comment_task_id]);
    if (tasks.length > 0) {
      const task = tasks[0];
      const io = req.app.get('io');

      if (io) {
        io.to(`project_${task.task_project_id}`).emit('commentAdded', newComment[0]);

        // Task creator aur assigned user dono ko collect karein (comment likhne wale ko chor kar)
        const recipients = new Set();
        if (task.task_assigned_to && task.task_assigned_to !== userId) {
          recipients.add(task.task_assigned_to);
        }
        if (task.task_created_by && task.task_created_by !== userId) {
          recipients.add(task.task_created_by);
        }

        const notifMsg = `New comment on task "${task.task_title}"`;
        for (const recipientId of recipients) {
          await db.query(
            'INSERT INTO notifications (notification_user_id, notification_message) VALUES (?, ?)',
            [recipientId, notifMsg]
          );
          io.to(`user_${recipientId}`).emit('newNotification', { message: notifMsg });
        }
      }
    }

    res.status(201).json(newComment[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Comments of a Task
const getTaskComments = async (req, res) => {
  const { taskId } = req.params;

  try {
    const [comments] = await db.query(
      `SELECT c.*, u.user_name 
       FROM comments c 
       JOIN users u ON c.comment_user_id = u.user_id 
       WHERE c.comment_task_id = ?
       ORDER BY c.comment_created_at ASC`,
      [taskId]
    );

    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get User Notifications
const getNotifications = async (req, res) => {
  const userId = req.user.user_id;

  try {
    const [notifications] = await db.query(
      'SELECT * FROM notifications WHERE notification_user_id = ? ORDER BY notification_created_at DESC LIMIT 20',
      [userId]
    );

    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mark Notifications as Read
const markNotificationsRead = async (req, res) => {
  const userId = req.user.user_id;

  try {
    await db.query('UPDATE notifications SET notification_is_read = TRUE WHERE notification_user_id = ?', [userId]);
    res.json({ message: 'Notifications marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { addComment, getTaskComments, getNotifications, markNotificationsRead };
