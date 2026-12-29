const express = require('express');
const router = express.Router();
const {
  createProject,
  getMyProjects,
  getProjectMembers,
  addProjectMember,
} = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, createProject);
router.get('/', protect, getMyProjects);
router.get('/:projectId/members', protect, getProjectMembers);
router.post('/:projectId/members', protect, addProjectMember);

module.exports = router;
