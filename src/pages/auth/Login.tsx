import React, {useState } from 'react';
import { Item } from '../../types';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Alert,
  InputAdornment,
  IconButton,
  Divider
} from '@mui/material';
import {
  Person,
  Lock,
  Visibility,
  VisibilityOff
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import apiService from '../../services/apiService';
import TracknowLogo from "../../Tracknow_logo.svg";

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
      if (success) {
        navigate('/');
      } else {
        setError('Invalid username or password');
      }
    } catch (err) {
      setError('An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'radial-gradient(ellipse at 60% 40%, #1a0000 0%, #000000 70%)',
        padding: 2,
      }}
    >
      {/* Decorative glow */}
      <Box sx={{
        position: 'absolute',
        width: 400,
        height: 400,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(244,67,54,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <Card sx={{
        width: '100%',
        maxWidth: 420,
        background: 'rgba(18,18,18,0.95)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(244,67,54,0.15)',
        borderRadius: '20px',
        boxShadow: '0 24px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.03)',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Top accent line */}
        <Box sx={{
          position: 'absolute',
          top: 0, left: 0, right: 0,
          height: 3,
          background: 'linear-gradient(90deg, #f44336, #ff7961, #f44336)',
        }} />

        <CardContent sx={{ p: 4 }}>
          {/* Logo area */}
          <Box textAlign="center" mb={4} mt={1}>
            <img
              src={TracknowLogo}
              alt="Tracknow Logo"
              style={{ width: '200px', height: 'auto', margin: '0 auto', display: 'block' }}
            />
            <Typography
              variant="body2"
              sx={{
                color: '#666',
                mt: 1.5,
                fontSize: '13px',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              Sign in to your account
            </Typography>
          </Box>

          {error && (
            <Alert
              severity="error"
              sx={{
                mb: 3,
                backgroundColor: 'rgba(244,67,54,0.1)',
                border: '1px solid rgba(244,67,54,0.3)',
                color: '#ff7961',
                '& .MuiAlert-icon': { color: '#f44336' },
              }}
            >
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Username"
              variant="outlined"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              placeholder="Enter your email"
              sx={{
                mb: 2.5,
                '& .MuiOutlinedInput-root': {
                  backgroundColor: 'rgba(255,255,255,0.03)',
                  color: '#ffffff',
                  borderRadius: '10px',
                  '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
                  '&:hover fieldset': { borderColor: 'rgba(244,67,54,0.4)' },
                  '&.Mui-focused fieldset': { borderColor: '#f44336', borderWidth: 1.5 },
                },
                '& .MuiInputLabel-root': { color: '#666' },
                '& .MuiInputLabel-root.Mui-focused': { color: '#f44336' },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Person sx={{ color: '#555', fontSize: 20 }} />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              fullWidth
              label="Password"
              type={showPassword ? 'text' : 'password'}
              variant="outlined"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              sx={{
                mb: 3.5,
                '& .MuiOutlinedInput-root': {
                  backgroundColor: 'rgba(255,255,255,0.03)',
                  color: '#ffffff',
                  borderRadius: '10px',
                  '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
                  '&:hover fieldset': { borderColor: 'rgba(244,67,54,0.4)' },
                  '&.Mui-focused fieldset': { borderColor: '#f44336', borderWidth: 1.5 },
                },
                '& .MuiInputLabel-root': { color: '#666' },
                '& .MuiInputLabel-root.Mui-focused': { color: '#f44336' },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock sx={{ color: '#555', fontSize: 20 }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                      sx={{ color: '#555', '&:hover': { color: '#f44336' } }}
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={loading}
              sx={{
                height: 50,
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: '0.05em',
                borderRadius: '10px',
                background: loading
                  ? '#333'
                  : 'linear-gradient(135deg, #f44336 0%, #c62828 100%)',
                color: '#ffffff',
                textTransform: 'none',
                boxShadow: loading ? 'none' : '0 4px 20px rgba(244,67,54,0.35)',
                transition: 'all 0.2s ease',
                '&:hover': {
                  background: 'linear-gradient(135deg, #ff5252 0%, #d32f2f 100%)',
                  boxShadow: '0 6px 28px rgba(244,67,54,0.5)',
                  transform: 'translateY(-1px)',
                },
                '&:disabled': {
                  background: '#1e1e1e',
                  color: '#444',
                },
              }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </Box>

          <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,0.06)' }} />

          <Typography
            variant="caption"
            sx={{ display: 'block', textAlign: 'center', color: '#333', fontSize: '11px' }}
          >
            TrackNow — Purchase Requisition System
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Login;
