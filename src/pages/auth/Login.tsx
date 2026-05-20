import React, { useState } from 'react';
import { Item } from '../../types';
import {
  Box, TextField, Button, Typography, Alert,
  InputAdornment, IconButton, CircularProgress
} from '@mui/material';
import { Person, Lock, Visibility, VisibilityOff } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import apiService from '../../services/apiService';
import TracknowLogo from '../../Tracknow_logo.svg';

const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Item[]>([]);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const success = await login(username, password);
      if (success) { navigate('/'); }
      else { setError('Invalid username or password'); }
    } catch { setError('An error occurred during login'); }
    finally { setLoading(false); }
  };

  const inputSx = {
    mb: 2,
    '& .MuiOutlinedInput-root': {
      background: 'rgba(255,255,255,0.05)',
      borderRadius: '10px',
      color: '#e5e7eb',
      '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
      '&:hover fieldset': { borderColor: 'rgba(99,102,241,0.6)' },
      '&.Mui-focused fieldset': { borderColor: '#6366f1', borderWidth: 1.5 },
    },
    '& .MuiInputLabel-root': { color: '#6b7280' },
    '& .MuiInputLabel-root.Mui-focused': { color: '#6366f1' },
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0d0f1a 0%, #111827 50%, #0a1628 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 2, position: 'relative', overflow: 'hidden',
    }}>
      {/* Ambient glows */}
      <Box sx={{ position: 'absolute', top: '15%', left: '20%', width: 350, height: 350, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <Box sx={{ position: 'absolute', bottom: '20%', right: '15%', width: 280, height: 280, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <Box sx={{ width: '100%', maxWidth: 460, position: 'relative', zIndex: 1 }}>
        {/* Logo + Title */}
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Box sx={{
            width: 60, height: 60, borderRadius: '16px',
            background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(99,102,241,0.35)', mb: 2,
          }}>
            <img src={TracknowLogo} alt="TrackNow" style={{ width: 36, height: 36, filter: 'brightness(0) invert(1)' }} />
          </Box>
          <Typography variant="h4" sx={{ color: '#f9fafb', fontWeight: 800, letterSpacing: '-0.5px', mb: 1 }}>
            TrackNow
          </Typography>
          <Typography sx={{ color: '#6b7280', fontSize: '15px' }}>
            Purchase Requisition Management System
          </Typography>
        </Box>

        {/* Card */}
        <Box sx={{
          background: 'rgba(255,255,255,0.04)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '20px',
          p: 4,
          boxShadow: '0 24px 64px rgba(0,0,0,0.4)',
        }}>
          <Typography sx={{ color: '#e5e7eb', fontWeight: 700, fontSize: '20px', mb: 0.5 }}>
            Sign in
          </Typography>
          <Typography sx={{ color: '#6b7280', fontSize: '14px', mb: 3 }}>
            Enter your credentials to access the system
          </Typography>

          {error && (
            <Alert severity="error" sx={{
              mb: 2.5, borderRadius: '10px',
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
              color: '#fca5a5', '& .MuiAlert-icon': { color: '#ef4444' },
            }}>{error}</Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <TextField fullWidth label="Email / Username" variant="outlined" value={username}
              onChange={e => setUsername(e.target.value)} required placeholder="you@company.com"
              sx={inputSx}
              InputProps={{ startAdornment: <InputAdornment position="start"><Person sx={{ color: '#4b5563', fontSize: 20 }} /></InputAdornment> }}
            />
            <TextField fullWidth label="Password" type={showPassword ? 'text' : 'password'}
              variant="outlined" value={password} onChange={e => setPassword(e.target.value)}
              required placeholder="••••••••" sx={{ ...inputSx, mb: 3 }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><Lock sx={{ color: '#4b5563', fontSize: 20 }} /></InputAdornment>,
                endAdornment: <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" sx={{ color: '#4b5563', '&:hover': { color: '#6366f1' } }}>
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>,
              }}
            />
            <Button type="submit" fullWidth variant="contained" size="large" disabled={loading} sx={{
              height: 50, fontSize: 15, fontWeight: 700, borderRadius: '10px',
              background: loading ? '#374151' : 'linear-gradient(135deg, #6366f1, #4f46e5)',
              textTransform: 'none', letterSpacing: '0.02em',
              boxShadow: loading ? 'none' : '0 4px 20px rgba(99,102,241,0.4)',
              '&:hover': { background: 'linear-gradient(135deg, #818cf8, #6366f1)', boxShadow: '0 6px 28px rgba(99,102,241,0.5)', transform: 'translateY(-1px)' },
              '&:disabled': { background: '#1f2937', color: '#4b5563' },
              transition: 'all 0.2s ease',
            }}>
              {loading ? <><CircularProgress size={18} sx={{ color: '#6b7280', mr: 1 }} />Signing in...</> : 'Sign In →'}
            </Button>
          </Box>
        </Box>

        <Typography sx={{ textAlign: 'center', color: '#374151', fontSize: '12px', mt: 3 }}>
          TrackNow v2.0 · Secure Purchase Requisition Platform
        </Typography>
      </Box>
    </Box>
  );
};

export default Login;
