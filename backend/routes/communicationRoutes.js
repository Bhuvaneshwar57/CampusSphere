const express = require('express');
const { body } = require('express-validator');
const comm = require('../controllers/communicationController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticateJWT);

// Announcements
router.get('/announcements', comm.listAnnouncements);
router.post(
  '/announcements',
  authorizeRoles('professor', 'hod', 'super_admin'),
  [body('title').trim().notEmpty(), body('content').trim().notEmpty()],
  validateRequest,
  comm.createAnnouncement
);
router.delete('/announcements/:id', authorizeRoles('professor', 'hod', 'super_admin'), comm.deleteAnnouncement);

// Notifications
router.get('/notifications', comm.listNotifications);
router.patch('/notifications/read-all', comm.markAllNotificationsRead);
router.patch('/notifications/:id/read', comm.markNotificationRead);

// Messages & Academic Doubts
router.get('/messages/contacts', comm.getMessageContacts);
router.get('/messages', comm.listMessages);
router.post(
  '/messages',
  [body('receiverId').isInt(), body('subjectLine').trim().notEmpty(), body('body').trim().notEmpty()],
  validateRequest,
  comm.sendMessage
);
router.patch('/messages/:id/read', comm.markMessageRead);

// Events, Placements & Internships
router.get('/events', comm.listEvents);
router.post(
  '/events',
  authorizeRoles('hod', 'super_admin'),
  [body('title').trim().notEmpty(), body('description').trim().notEmpty(), body('eventDate').notEmpty()],
  validateRequest,
  comm.createEvent
);

// Feedback
router.get('/feedback', comm.listFeedback);
router.post(
  '/feedback',
  authorizeRoles('student'),
  [body('rating').isInt({ min: 1, max: 5 }), body('comments').trim().notEmpty()],
  validateRequest,
  comm.submitFeedback
);

// Library
router.get('/library', comm.getLibrary);

module.exports = router;
