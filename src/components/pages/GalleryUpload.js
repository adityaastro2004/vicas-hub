import React, { useState } from 'react';
import { 
  Container, Typography, Box, Paper, Button, 
  FormControl, InputLabel, Select, MenuItem, Alert, CircularProgress 
} from '@mui/material';
import { CloudUpload } from '@mui/icons-material';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000';

function GalleryUpload() {
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState('General');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const token = localStorage.getItem('accessToken');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  function handleFileChange(e) {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (!selectedFile.type.startsWith('image/')) {
        setError('Please select an image file');
        return;
      }
      if (selectedFile.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB');
        return;
      }
      setFile(selectedFile);
      setError(null);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) {
      setError('Please select a file');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        try {
          const res = await fetch(`${API_BASE}/api/gallery/upload`, {
            method: 'POST',
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
              fileName: file.name,
              category,
              fileData: reader.result,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Upload failed');
          
          setSuccess(data.message);
          setFile(null);
          setCategory('General');
          // Reset file input
          document.getElementById('file-input').value = '';
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      };
      reader.onerror = () => {
        setError('Failed to read file');
        setLoading(false);
      };
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  const getRoleMessage = () => {
    if (user.role === 'super_user' || user.role === 'super_super_user') {
      return 'Your photos will be uploaded directly to the gallery.';
    }
    return 'Your photos will be submitted for approval before appearing in the gallery.';
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom>Upload Photo</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {getRoleMessage()}
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <form onSubmit={handleSubmit}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Button
              variant="outlined"
              component="label"
              startIcon={<CloudUpload />}
              sx={{ py: 3 }}
            >
              {file ? file.name : 'Select Image'}
              <input
                id="file-input"
                type="file"
                accept="image/*"
                hidden
                onChange={handleFileChange}
              />
            </Button>

            <FormControl fullWidth>
              <InputLabel>Category</InputLabel>
              <Select
                value={category}
                label="Category"
                onChange={(e) => setCategory(e.target.value)}
              >
                <MenuItem value="General">General</MenuItem>
                <MenuItem value="Professor">Professor</MenuItem>
                <MenuItem value="Student">Student</MenuItem>
              </Select>
            </FormControl>

            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={!file || loading}
            >
              {loading ? <CircularProgress size={24} /> : 'Upload'}
            </Button>
          </Box>
        </form>
      </Paper>
    </Container>
  );
}

export default GalleryUpload;
