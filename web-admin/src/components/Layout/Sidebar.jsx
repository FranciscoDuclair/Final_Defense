import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import { 
  Home,
  Users,
  GraduationCap,
  UserCheck,
  Bell,
  BookOpen,
  Shield,
  Settings,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'

const Sidebar = () => {
  const { user, hasPermission } = useAuth()
  const { sidebarCollapsed, toggleSidebar } = useTheme()
  const location = useLocation()

  const navigation = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: Home,
      roles: ['Director', 'Admin', 'Staff', 'Teacher', 'Gate Man']
    },
    {
      name: 'Users',
      href: '/users',
      icon: Users,
      roles: ['Director', 'Admin', 'Staff'],
      permission: 'user_management'
    },
    {
      name: 'Students',
      href: '/students',
      icon: GraduationCap,
      roles: ['Director', 'Admin', 'Staff', 'Teacher'],
      permission: 'student_management'
    },
    {
      name: 'Parents',
      href: '/parents',
      icon: UserCheck,
      roles: ['Director', 'Admin', 'Staff'],
      permission: 'student_management'
    },
    {
      name: 'Notifications',
      href: '/notifications',
      icon: Bell,
      roles: ['Director', 'Admin', 'Staff', 'Teacher'],
      permission: 'notification_management'
    },
    {
      name: 'Study Groups',
      href: '/study-groups',
      icon: BookOpen,
      roles: ['Director', 'Admin', 'Staff', 'Teacher'],
      permission: 'study_group_management'
    },
    {
      name: 'Library',
      href: '/library',
      icon: BookOpen,
      roles: ['Director', 'Admin', 'Staff'],
      permission: 'library_management'
    },
    {
      name: 'Verification',
      href: '/verification',
      icon: Shield,
      roles: ['Director', 'Admin', 'Staff', 'Teacher', 'Gate Man'],
      permission: 'verification_management'
    },
    {
      name: 'Settings',
      href: '/settings',
      icon: Settings,
      roles: ['Director', 'Admin'],
      permission: 'settings'
    }
  ]

  const filteredNavigation = navigation.filter(item => {
    // Check if user has the required role
    const hasRole = item.roles.includes(user?.role?.name)
    
    // Check if user has the required permission
    const hasRequiredPermission = !item.permission || hasPermission(item.permission)
    
    return hasRole && hasRequiredPermission
  })

  return (
    <div className={`bg-white shadow-lg transition-all duration-300 ${
      sidebarCollapsed ? 'w-16' : 'w-64'
    }`}>
      {/* Logo */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
        {!sidebarCollapsed && (
          <h1 className="text-xl font-bold text-primary-600">Smart School</h1>
        )}
        <button
          onClick={toggleSidebar}
          className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-5 w-5 text-gray-600" />
          ) : (
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="mt-6 px-2">
        <div className="space-y-1">
          {filteredNavigation.map((item) => {
            const isActive = location.pathname === item.href
            return (
              <NavLink
                key={item.name}
                to={item.href}
                className={`group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <item.icon
                  className={`mr-3 h-5 w-5 ${
                    isActive ? 'text-primary-700' : 'text-gray-400 group-hover:text-gray-500'
                  }`}
                />
                {!sidebarCollapsed && item.name}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {/* User Info */}
      {!sidebarCollapsed && (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-medium">
                {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-gray-500 capitalize truncate">
                {user?.role?.name}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Sidebar
