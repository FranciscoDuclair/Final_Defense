import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { dashboardAPI } from '../../services/api'
import { 
  Users, 
  GraduationCap, 
  Bell, 
  BookOpen, 
  Shield, 
  TrendingUp,
  TrendingDown,
  Activity
} from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'

const Dashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [overview, verificationStats, notificationStats, studyGroupStats, libraryStats] = await Promise.all([
          dashboardAPI.getOverview(),
          dashboardAPI.getVerificationStats(),
          dashboardAPI.getNotificationStats(),
          dashboardAPI.getStudyGroupStats(),
          dashboardAPI.getLibraryStats()
        ])

        setStats({
          overview: overview.data,
          verification: verificationStats.data,
          notifications: notificationStats.data,
          studyGroups: studyGroupStats.data,
          library: libraryStats.data
        })
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const StatCard = ({ title, value, change, icon: Icon, color = 'primary' }) => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center">
        <div className={`p-3 rounded-full bg-${color}-100`}>
          <Icon className={`h-6 w-6 text-${color}-600`} />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-semibold text-gray-900">{value}</p>
        </div>
      </div>
      {change && (
        <div className="mt-4 flex items-center">
          {change > 0 ? (
            <TrendingUp className="h-4 w-4 text-green-500" />
          ) : (
            <TrendingDown className="h-4 w-4 text-red-500" />
          )}
          <span className={`ml-2 text-sm ${
            change > 0 ? 'text-green-600' : 'text-red-600'
          }`}>
            {Math.abs(change)}% from last month
          </span>
        </div>
      )}
    </div>
  )

  const sampleChartData = [
    { name: 'Mon', verifications: 65, notifications: 28, studyGroups: 12 },
    { name: 'Tue', verifications: 59, notifications: 48, studyGroups: 15 },
    { name: 'Wed', verifications: 80, notifications: 40, studyGroups: 18 },
    { name: 'Thu', verifications: 81, notifications: 19, studyGroups: 22 },
    { name: 'Fri', verifications: 56, notifications: 96, studyGroups: 25 },
    { name: 'Sat', verifications: 55, notifications: 27, studyGroups: 8 },
    { name: 'Sun', verifications: 40, notifications: 39, studyGroups: 10 }
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.firstName}! 👋
        </h1>
        <p className="text-gray-600 mt-2">
          Here's what's happening with your school system today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Users"
          value={stats?.overview?.totalUsers || 0}
          change={12}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Active Students"
          value={stats?.overview?.activeStudents || 0}
          change={8}
          icon={GraduationCap}
          color="green"
        />
        <StatCard
          title="Notifications Sent"
          value={stats?.notifications?.totalSent || 0}
          change={-3}
          icon={Bell}
          color="yellow"
        />
        <StatCard
          title="Study Groups"
          value={stats?.studyGroups?.totalGroups || 0}
          change={15}
          icon={BookOpen}
          color="purple"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Activity Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Weekly Activity</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={sampleChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="verifications" stroke="#3b82f6" strokeWidth={2} />
              <Line type="monotone" dataKey="notifications" stroke="#f59e0b" strokeWidth={2} />
              <Line type="monotone" dataKey="studyGroups" stroke="#8b5cf6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Verification Stats */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Verification Methods</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={[
              { method: 'Face Recognition', count: stats?.verification?.faceRecognition || 0 },
              { method: 'QR Code', count: stats?.verification?.qrCode || 0 },
              { method: 'Manual', count: stats?.verification?.manual || 0 }
            ]}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="method" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {[
              { action: 'New student registered', time: '2 minutes ago', type: 'success' },
              { action: 'Study group created', time: '15 minutes ago', type: 'info' },
              { action: 'Notification sent', time: '1 hour ago', type: 'warning' },
              { action: 'Library item uploaded', time: '2 hours ago', type: 'info' },
              { action: 'Student verified', time: '3 hours ago', type: 'success' }
            ].map((activity, index) => (
              <div key={index} className="flex items-center space-x-3">
                <div className={`w-2 h-2 rounded-full ${
                  activity.type === 'success' ? 'bg-green-500' :
                  activity.type === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
                }`} />
                <div className="flex-1">
                  <p className="text-sm text-gray-900">{activity.action}</p>
                  <p className="text-xs text-gray-500">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button 
            onClick={() => navigate('/verification')}
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center cursor-pointer"
          >
            <Shield className="h-8 w-8 text-primary-600 mx-auto mb-2" />
            <span className="text-sm font-medium text-gray-900">Verify Student</span>
          </button>
          <button 
            onClick={() => navigate('/notifications')}
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center cursor-pointer"
          >
            <Bell className="h-8 w-8 text-primary-600 mx-auto mb-2" />
            <span className="text-sm font-medium text-gray-900">Send Notification</span>
          </button>
          <button 
            onClick={() => navigate('/study-groups')}
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center cursor-pointer"
          >
            <BookOpen className="h-8 w-8 text-primary-600 mx-auto mb-2" />
            <span className="text-sm font-medium text-gray-900">Create Study Group</span>
          </button>
          <button 
            onClick={() => navigate('/dashboard')}
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center cursor-pointer"
          >
            <Activity className="h-8 w-8 text-primary-600 mx-auto mb-2" />
            <span className="text-sm font-medium text-gray-900">View Reports</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
