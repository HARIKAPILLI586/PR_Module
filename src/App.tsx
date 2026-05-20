import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/auth/Login';
import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import CreatePR from './pages/employee/CreatePR';
import ApproverDashboard from './pages/approver/ApproverDashboard';
import './styles/globalStyles.css';

const theme = createTheme({
  palette: {
    primary: {
      main: '#3f51b5',
    },
    secondary: {
      main: '#f50057',
    },
  },
});

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div>Loading...</div>;
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div>Loading...</div>;
  }

  let redirectElement:React.ReactElement | null = null;

  if (user) {
  if (user.role === 'EMPLOYEE' || (user.role === 'BUYER')) {
    redirectElement = <Navigate to="/employee/dashboard" replace />;
  } else {
    // All other roles go to approver dashboard
    redirectElement = <Navigate to="/approver/dashboard" replace />;
  }
} else {
  redirectElement = <Navigate to="/login" replace />;
}

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={
        <ProtectedRoute>
          {redirectElement}
        </ProtectedRoute>
      } />
      <Route path="/employee/dashboard" element={
        <ProtectedRoute>
          <EmployeeDashboard />
        </ProtectedRoute>
      } />
      <Route path="/employee/create-pr" element={
        <ProtectedRoute>
          <CreatePR />
        </ProtectedRoute>
      } />
      <Route path="/employee/create-pr/:id" element={
        <ProtectedRoute>
          <CreatePR />
        </ProtectedRoute>
      } />
      <Route path="/employee/edit-pr/:id" element={
        <ProtectedRoute>
          <CreatePR />
        </ProtectedRoute>
      } />
      <Route path="/approver/dashboard" element={
        <ProtectedRoute>
          <ApproverDashboard />
        </ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
