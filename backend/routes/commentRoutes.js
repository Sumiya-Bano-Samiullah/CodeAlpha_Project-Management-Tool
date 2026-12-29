const express = require('express');
const router = express.Router();
const {
  addComment,
  getTaskComments,
  getNotifications,
  markNotificationsRead,
} = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, addComment);
router.get('/task/:taskId', protect, getTaskComments);
router.get('/notifications', protect, getNotifications);
router.put('/notifications/read', protect, markNotificationsRead);

module.exports = router;
