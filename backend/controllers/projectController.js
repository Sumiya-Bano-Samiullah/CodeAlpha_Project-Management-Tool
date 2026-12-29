const db = require('../config/db');

// Create New Group Project
const createProject = async (req, res) => {
  const { project_title, project_description } = req.body;
  const ownerId = req.user.user_id;

  try {
    if (!project_title) {
      return res.status(400).json({ message: 'Project title is required' });
    }

    const [result] = await db.query(
      'INSERT INTO projects (project_title, project_description, project_owner_id) VALUES (?, ?, ?)',
      [project_title, project_description || '', ownerId]
    );

    const projectId = result.insertId;

    // Creator ko automatically admin member bana dein
    await db.query(
      'INSERT INTO project_members (member_project_id, member_user_id, member_role) VALUES (?, ?, ?)',
      [projectId, ownerId, 'admin']
    );

    res.status(201).json({
      project_id: projectId,
      project_title,
      project_description,
      project_owner_id: ownerId,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get User's Projects (Jismein wo owner ya member hai)
const getMyProjects = async (req, res) => {
  const userId = req.user.user_id;

  try {
    const [projects] = await db.query(
      `SELECT p.*, u.user_name AS owner_name 
       FROM projects p
       JOIN project_members pm ON p.project_id = pm.member_project_id
       JOIN users u ON p.project_owner_id = u.user_id
       WHERE pm.member_user_id = ?
       ORDER BY p.project_created_at DESC`,
      [userId]
    );

    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Project Members
const getProjectMembers = async (req, res) => {
  const { projectId } = req.params;

  try {
    const [members] = await db.query(
      `SELECT u.user_id, u.user_name, u.user_email, pm.member_role
       FROM project_members pm
       JOIN users u ON pm.member_user_id = u.user_id
       WHERE pm.member_project_id = ?`,
      [projectId]
    );

    res.json(members);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add Member to Project (Email ke zariye)
const addProjectMember = async (req, res) => {
  const { projectId } = req.params;
  const { user_email } = req.body;

  try {
    const [users] = await db.query('SELECT user_id, user_name FROM users WHERE user_email = ?', [user_email]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found with this email' });
    }

    const memberUserId = users[0].user_id;

    await db.query(
      'INSERT INTO project_members (member_project_id, member_user_id, member_role) VALUES (?, ?, ?)',
      [projectId, memberUserId, 'member']
    );

    // Notification save aur real-time emit karein
    const notifMsg = `You were added to a new project!`;
    await db.query(
      'INSERT INTO notifications (notification_user_id, notification_message) VALUES (?, ?)',
      [memberUserId, notifMsg]
    );

    const io = req.app.get('io');
    if (io) {
      io.to(`user_${memberUserId}`).emit('newNotification', { message: notifMsg });
    }

    res.status(201).json({ message: 'Member added successfully', member: users[0] });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'User is already a member of this project' });
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createProject, getMyProjects, getProjectMembers, addProjectMember };
