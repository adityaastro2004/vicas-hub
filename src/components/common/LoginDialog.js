import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Alert, Box, Divider, Typography } from '@mui/material';
import { GoogleLogin } from '@react-oauth/google';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000';

export default function LoginDialog({ open, onClose, onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || (data.errors && data.errors.map(e=>e.msg).join(', ')) || 'Login failed');
      // store access token in memory/localStorage for simple usage
      if (data.accessToken) {
        localStorage.setItem('accessToken', data.accessToken);
      }

      // fetch profile
      const meRes = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { 'Authorization': `Bearer ${data.accessToken}` },
        credentials: 'include',
      });
      const me = await meRes.json();
      if (!meRes.ok) throw new Error(me.error || 'Failed to fetch profile');

      onSuccess && onSuccess(me);
      setEmail(''); setPassword('');
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSuccess(credentialResponse) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ credential: credentialResponse.credential }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Google login failed');

      if (data.accessToken) {
        localStorage.setItem('accessToken', data.accessToken);
      }

      // fetch profile
      const meRes = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { 'Authorization': `Bearer ${data.accessToken}` },
        credentials: 'include',
      });
      const me = await meRes.json();
      if (!meRes.ok) throw new Error(me.error || 'Failed to fetch profile');

      onSuccess && onSuccess(me);
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Google login failed');
    } finally {
      setLoading(false);
    }
  }

  function handleGoogleError() {
    setError('Google login failed');
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Login</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        
        {/* Google Login Button */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2, mt: 1 }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            text="signin_with"
            shape="rectangular"
            size="large"
            width="100%"
          />
        </Box>

        <Divider sx={{ my: 2 }}>
          <Typography variant="body2" color="text.secondary">OR</Typography>
        </Divider>

        {/* Email/Password Form */}
        <form onSubmit={handleSubmit}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
            <TextField label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </Box>
          <DialogActions sx={{ px: 0, pt: 2 }}>
            <Button onClick={onClose} disabled={loading}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={loading}>Sign in</Button>
          </DialogActions>
        </form>
      </DialogContent>
    </Dialog>
  );
}
