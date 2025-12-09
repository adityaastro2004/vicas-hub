import React, { useState, useEffect } from 'react';
import { 
  Container, Typography, Box, Paper, Tabs, Tab, Button, 
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Chip, Alert, CircularProgress, Dialog, DialogTitle, DialogContent, 
  DialogActions, Select, MenuItem, FormControl, InputLabel 
} from '@mui/material';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000';

function AdminPanel() {
  const [tab, setTab] = useState(0);
  const [pendingPhotos, setPendingPhotos] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [roleDialog, setRoleDialog] = useState({ open: false, userId: null, currentRole: '' });

  const token = localStorage.getItem('accessToken');

  const fetchPendingPhotos = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/gallery/pending`, {
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch pending photos');
      setPendingPhotos(data.photos);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/gallery/users`, {
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch users');
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 0) fetchPendingPhotos();
    if (tab === 1) fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function handleApprove(photoId) {
    try {
      const res = await fetch(`${API_BASE}/api/gallery/approve/${photoId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to approve');
      fetchPendingPhotos();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleReject(photoId) {
    try {
      const res = await fetch(`${API_BASE}/api/gallery/reject/${photoId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reject');
      fetchPendingPhotos();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteUser(userId) {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/gallery/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete user');
      fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdateRole(userId, newRole) {
    try {
      const res = await fetch(`${API_BASE}/api/gallery/users/${userId}/role`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update role');
      setRoleDialog({ open: false, userId: null, currentRole: '' });
      fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  const getRoleChip = (role) => {
    const colors = {
      super_super_user: 'error',
      super_user: 'primary',
      user: 'default',
    };
    const labels = {
      super_super_user: 'Super Super User',
      super_user: 'PhD Student',
      user: 'Student',
    };
    return <Chip label={labels[role]} color={colors[role]} size="small" />;
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>Admin Panel</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      
      <Paper sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)}>
          <Tab label="Pending Photos" />
          <Tab label="User Management" />
        </Tabs>
      </Paper>

      {loading && <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>}

      {!loading && tab === 0 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>User</TableCell>
                <TableCell>File Name</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Uploaded At</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pendingPhotos.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center">No pending photos</TableCell>
                </TableRow>
              ) : (
                pendingPhotos.map((photo) => (
                  <TableRow key={photo.id}>
                    <TableCell>{photo.user_name}</TableCell>
                    <TableCell>{photo.file_name}</TableCell>
                    <TableCell>{photo.category}</TableCell>
                    <TableCell>{new Date(photo.uploaded_at).toLocaleString()}</TableCell>
                    <TableCell>
                      <Button size="small" color="success" onClick={() => handleApprove(photo.id)} sx={{ mr: 1 }}>
                        Approve
                      </Button>
                      <Button size="small" color="error" onClick={() => handleReject(photo.id)}>
                        Reject
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {!loading && tab === 1 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Created At</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{getRoleChip(user.role)}</TableCell>
                  <TableCell>{new Date(user.created_at).toLocaleString()}</TableCell>
                  <TableCell>
                    <Button 
                      size="small" 
                      onClick={() => setRoleDialog({ open: true, userId: user.id, currentRole: user.role })}
                      sx={{ mr: 1 }}
                    >
                      Change Role
                    </Button>
                    <Button size="small" color="error" onClick={() => handleDeleteUser(user.id)}>
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={roleDialog.open} onClose={() => setRoleDialog({ open: false, userId: null, currentRole: '' })}>
        <DialogTitle>Change User Role</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Role</InputLabel>
            <Select
              value={roleDialog.currentRole}
              label="Role"
              onChange={(e) => setRoleDialog({ ...roleDialog, currentRole: e.target.value })}
            >
              <MenuItem value="user">Student</MenuItem>
              <MenuItem value="super_user">PhD Student</MenuItem>
              <MenuItem value="super_super_user">Super Super User</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleDialog({ open: false, userId: null, currentRole: '' })}>Cancel</Button>
          <Button onClick={() => handleUpdateRole(roleDialog.userId, roleDialog.currentRole)} variant="contained">
            Update
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default AdminPanel;
