const express = require('express');
const router = express.Router();
const galleryController = require('../controllers/galleryController');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Upload photo (all authenticated users)
router.post('/upload', authenticateToken, galleryController.uploadPhoto);

// Get pending photos (super_super_user only)
router.get('/pending', authenticateToken, requireRole('super_super_user'), galleryController.getPendingPhotos);

// Approve photo (super_super_user only)
router.post('/approve/:photoId', authenticateToken, requireRole('super_super_user'), galleryController.approvePhoto);

// Reject photo (super_super_user only)
router.post('/reject/:photoId', authenticateToken, requireRole('super_super_user'), galleryController.rejectPhoto);

// Get all users (super_super_user only)
router.get('/users', authenticateToken, requireRole('super_super_user'), galleryController.getAllUsers);

// Update user role (super_super_user only)
router.put('/users/:userId/role', authenticateToken, requireRole('super_super_user'), galleryController.updateUserRole);

// Delete user (super_super_user only)
router.delete('/users/:userId', authenticateToken, requireRole('super_super_user'), galleryController.deleteUser);

module.exports = router;
