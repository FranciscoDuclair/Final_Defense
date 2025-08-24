import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import Layout from './components/Layout/Layout'
import Login from './pages/Auth/Login'
import Dashboard from './pages/Dashboard/Dashboard'
import Users from './pages/Users/Users'
import Students from './pages/Students/Students'
import Parents from './pages/Parents/Parents'
import Notifications from './pages/Notifications/Notifications'
import StudyGroups from './pages/StudyGroups/StudyGroups'
import Library from './pages/Library/Library'
import Verification from './pages/Verification/Verification'
import Profile from './pages/Profile/Profile'
import NotFound from './pages/NotFound'

// Protected Route Component
const ProtectedRoute = ({ children, requiredRoles = [] }) => {
  const { user, isAuthenticated } = useAuth()
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  
  if (requiredRoles.length > 0 && !requiredRoles.includes(user?.role?.name)) {
    return <Navigate to="/dashboard" replace />
  }
  
  return children
}

// App Routes Component
const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      
      {/* Protected Routes */}
      <Route path="/" element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="users" element={
          <ProtectedRoute requiredRoles={['Director', 'Admin', 'Staff']}>
            <Users />
          </ProtectedRoute>
        } />
        <Route path="students" element={
          <ProtectedRoute requiredRoles={['Director', 'Admin', 'Staff', 'Teacher']}>
            <Students />
          </ProtectedRoute>
        } />
        <Route path="parents" element={
          <ProtectedRoute requiredRoles={['Director', 'Admin', 'Staff']}>
            <Parents />
          </ProtectedRoute>
        } />
        <Route path="notifications" element={
          <ProtectedRoute requiredRoles={['Director', 'Admin', 'Staff', 'Teacher']}>
            <Notifications />
          </ProtectedRoute>
        } />
        <Route path="study-groups" element={
          <ProtectedRoute requiredRoles={['Director', 'Admin', 'Staff', 'Teacher']}>
            <StudyGroups />
          </ProtectedRoute>
        } />
        <Route path="library" element={
          <ProtectedRoute requiredRoles={['Director', 'Admin', 'Staff']}>
            <Library />
          </ProtectedRoute>
        } />
        <Route path="verification" element={
          <ProtectedRoute requiredRoles={['Director', 'Admin', 'Staff', 'Teacher', 'Gate Man']}>
            <Verification />
          </ProtectedRoute>
        } />
        <Route path="profile" element={<Profile />} />
      </Route>
      
      {/* 404 Route */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

// Main App Component
const App = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
