import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { User,UserRole , AuthContextType } from '../types';
import { apiService, LoginRequest } from '../services/apiService';

/**
 * Authentication context for the application.
 * Manages user login/logout state and JWT token persistence.
 */

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * Clear authentication storage
   */
  const clearAuthStorage = () => {
    localStorage.removeItem('tracknow_user');
    localStorage.removeItem('authToken');
  };

  /**
   * Initialize authentication state from localStorage
   */
  useEffect(() => {
    const initializeAuth = () => {
      try {
        const storedUser = localStorage.getItem('tracknow_user');
        const storedToken = localStorage.getItem('authToken');
        
        if (storedUser && storedToken) {
          const parsedUser = JSON.parse(storedUser);
          
          if (parsedUser.id && parsedUser.role && parsedUser.name) {
            setUser(parsedUser);
          } else {
            clearAuthStorage();
          }
        } else {
          clearAuthStorage();
        }
      } catch (error) {
        console.error('Error loading user from localStorage:', error);
        clearAuthStorage();
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  /**
   * Authenticate user with email and password
   */
  const login = async (username: string, password: string): Promise<boolean> => {
    if (!username?.trim() || !password?.trim()) {
      console.error('Login failed: Missing credentials');
      return false;
    }

    setIsLoading(true);
    
    try {
      const loginData: LoginRequest = {
        email: username.trim().toLowerCase(),
        password: password
      };
      
      const response = await apiService.login(loginData);
      
      if (!response.token || !response.user) {
        throw new Error('Invalid response from authentication service');
      }
      
      localStorage.setItem('authToken', response.token);
      
      const userData: User = {
        id: response.user.id,
        username: response.user.email,
        name: response.user.name,
        role: response.user.role as UserRole,
        department: response.user.department || 'Not Assigned',
        location: response.user.location || 'Not Assigned',
        subsidiary: response.user.subsidiary || 'Not Assigned',
        isApprover: response.user.isApprover
      };
      
      setUser(userData);
      localStorage.setItem('tracknow_user', JSON.stringify(userData));
      
      return true;
    } catch (error) {
      console.error('Login error:', error);
      clearAuthStorage();
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Logout user and clear authentication state
   */
  const logout = useCallback(async () => {
    setIsLoading(true);
    
    try {
      await apiService.logout();
    } catch (error) {
      console.error('Server logout error:', error);
    } finally {
      setUser(null);
      clearAuthStorage();
      setIsLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Hook to access authentication context
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};