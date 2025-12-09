const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs').promises;
const { getDb } = require('../db');

// Upload photo (with role-based approval flow)
async function uploadPhoto(req, res) {
  const { fileName, category, fileData } = req.body;
  const user = req.user;

  if (!fileName || !category || !fileData) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const db = await getDb();
  try {
    const photoId = uuidv4();
    const uploadDir = path.join(__dirname, '..', 'uploads', 'pending');
    
    // Ensure directory exists
    await fs.mkdir(uploadDir, { recursive: true });
    
    const filePath = path.join(uploadDir, `${photoId}_${fileName}`);
    
    // Decode base64 and save file
    const base64Data = fileData.replace(/^data:image\/\w+;base64,/, '');
    await fs.writeFile(filePath, base64Data, 'base64');

    // Super users can upload directly, regular users need approval
    if (user.role === 'super_user' || user.role === 'super_super_user') {
      // Move to final location immediately
      const finalDir = path.join(__dirname, '..', 'uploads', category);
      await fs.mkdir(finalDir, { recursive: true });
      const finalPath = path.join(finalDir, `${photoId}_${fileName}`);
      await fs.rename(filePath, finalPath);
      
      return res.json({ 
        ok: true, 
        message: 'Photo uploaded successfully',
        photoId 
      });
    } else {
      // Add to pending_photos for approval
      await db.run(
        'INSERT INTO pending_photos (id, user_id, user_name, file_name, file_path, category, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        photoId, user.sub, user.name, fileName, filePath, category, 'pending'
      );
      
      return res.json({ 
        ok: true, 
        message: 'Photo submitted for approval',
        photoId 
      });
    }
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Upload failed' });
  } finally {
    await db.close();
  }
}

// Get pending photos (super_super_user only)
async function getPendingPhotos(req, res) {
  const db = await getDb();
  try {
    const photos = await db.all(
      'SELECT * FROM pending_photos WHERE status = ? ORDER BY uploaded_at DESC',
      'pending'
    );
    res.json({ photos });
  } catch (err) {
    console.error('Get pending photos error:', err);
    res.status(500).json({ error: 'Failed to fetch pending photos' });
  } finally {
    await db.close();
  }
}

// Approve photo (super_super_user only)
async function approvePhoto(req, res) {
  const { photoId } = req.params;
  const user = req.user;

  const db = await getDb();
  try {
    const photo = await db.get('SELECT * FROM pending_photos WHERE id = ?', photoId);
    
    if (!photo) {
      await db.close();
      return res.status(404).json({ error: 'Photo not found' });
    }

    if (photo.status !== 'pending') {
      await db.close();
      return res.status(400).json({ error: 'Photo already reviewed' });
    }

    // Move file to final location
    const finalDir = path.join(__dirname, '..', 'uploads', photo.category);
    await fs.mkdir(finalDir, { recursive: true });
    const finalPath = path.join(finalDir, path.basename(photo.file_path));
    await fs.rename(photo.file_path, finalPath);

    // Update status
    await db.run(
      'UPDATE pending_photos SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?',
      'approved', user.sub, photoId
    );

    res.json({ ok: true, message: 'Photo approved' });
  } catch (err) {
    console.error('Approve photo error:', err);
    res.status(500).json({ error: 'Failed to approve photo' });
  } finally {
    await db.close();
  }
}

// Reject photo (super_super_user only)
async function rejectPhoto(req, res) {
  const { photoId } = req.params;
  const user = req.user;

  const db = await getDb();
  try {
    const photo = await db.get('SELECT * FROM pending_photos WHERE id = ?', photoId);
    
    if (!photo) {
      await db.close();
      return res.status(404).json({ error: 'Photo not found' });
    }

    if (photo.status !== 'pending') {
      await db.close();
      return res.status(400).json({ error: 'Photo already reviewed' });
    }

    // Delete file
    try {
      await fs.unlink(photo.file_path);
    } catch (err) {
      console.warn('Failed to delete file:', err);
    }

    // Update status
    await db.run(
      'UPDATE pending_photos SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?',
      'rejected', user.sub, photoId
    );

    res.json({ ok: true, message: 'Photo rejected' });
  } catch (err) {
    console.error('Reject photo error:', err);
    res.status(500).json({ error: 'Failed to reject photo' });
  } finally {
    await db.close();
  }
}

// Delete user (super_super_user only)
async function deleteUser(req, res) {
  const { userId } = req.params;
  const currentUser = req.user;

  // Prevent self-deletion
  if (userId === currentUser.sub) {
    return res.status(400).json({ error: 'Cannot delete your own account' });
  }

  const db = await getDb();
  try {
    await db.run('DELETE FROM users WHERE id = ?', userId);
    res.json({ ok: true, message: 'User deleted' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Failed to delete user' });
  } finally {
    await db.close();
  }
}

// Get all users (super_super_user only)
async function getAllUsers(req, res) {
  const db = await getDb();
  try {
    const users = await db.all(
      'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ users });
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  } finally {
    await db.close();
  }
}

// Update user role (super_super_user only)
async function updateUserRole(req, res) {
  const { userId } = req.params;
  const { role } = req.body;
  const currentUser = req.user;

  const validRoles = ['user', 'super_user', 'super_super_user'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  // Prevent changing own role
  if (userId === currentUser.sub) {
    return res.status(400).json({ error: 'Cannot change your own role' });
  }

  const db = await getDb();
  try {
    await db.run('UPDATE users SET role = ? WHERE id = ?', role, userId);
    res.json({ ok: true, message: 'User role updated' });
  } catch (err) {
    console.error('Update role error:', err);
    res.status(500).json({ error: 'Failed to update role' });
  } finally {
    await db.close();
  }
}

module.exports = {
  uploadPhoto,
  getPendingPhotos,
  approvePhoto,
  rejectPhoto,
  deleteUser,
  getAllUsers,
  updateUserRole,
};
