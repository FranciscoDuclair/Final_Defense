import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Users, 
  GraduationCap, 
  UserCheck, 
  Bell, 
  MessageSquare, 
  BookOpen, 
  QrCode,
  TrendingUp,
  TrendingDown,
  Activity
} from 'lucide-react';
import { cn } from '../lib/utils';

interface DashboardStats {
  totalUsers: number;
  totalStudents: number;
  totalParents: number;
  totalNotifications: number;
  totalStudyGroups: number;
  totalLibraryItems: number;
  totalVerifications: number;
  recentActivity: Array<{
    id: string;
    type: string;
    description: string;
    timestamp: string;
    user: string;
  }>;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalStudents: 0,
    totalParents: 0,
    totalNotifications: 0,
    totalStudyGroups: 0,
    totalLibraryItems: 0,
    totalVerifications: 0,
    recentActivity: []
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading dashboard data
    const loadDashboardData = async () => {
      try {
        // In a real app, this would fetch from the API
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setStats({
          totalUsers: 45,
          totalStudents: 320,
          totalParents: 280,
          totalNotifications: 156,
          totalStudyGroups: 24,
          totalLibraryItems: 89,
          totalVerifications: 1247,
          recentActivity: [
            {
              id: '1',
              type: 'verification',
              description: 'Student John Doe verified via face recognition',
              timestamp: '2024-01-15T10:30:00Z',
              user: 'Gate Man'
            },
            {
              id: '2',
              type: 'notification',
              description: 'New notification sent to all parents',
              timestamp: '2024-01-15T09:15:00Z',
              user: 'Admin'
            },
            {
              id: '3',
              type: 'study_group',
              description: 'New study group "Advanced Mathematics" created',
              timestamp: '2024-01-15T08:45:00Z',
              user: 'Teacher Smith'
            }
          ]
        });
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const getRoleBasedContent = () => {
    switch (user?.role.name) {
      case 'Director':
        return {
          title: 'Director Dashboard',
          description: 'Global overview of the entire school system',
          showAllMetrics: true
        };
      case 'Staff':
      case 'Admin':
        return {
          title: 'Admin Dashboard',
          description: 'Administrative overview and management',
          showAllMetrics: true
        };
      case 'Teacher':
        return {
          title: 'Teacher Dashboard',
          description: 'Your classes, students, and teaching resources',
          showAllMetrics: false
        };
      case 'Gate Man':
        return {
          title: 'Gate Management',
          description: 'Student verification and access control',
          showAllMetrics: false
        };
      default:
        return {
          title: 'Dashboard',
          description: 'Welcome to Smart School System',
          showAllMetrics: false
        };
    }
  };

  const content = getRoleBasedContent();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">{content.title}</h1>
        <p className="text-muted-foreground">{content.description}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-card p-6 rounded-lg border border-border">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-muted-foreground">Total Users</p>
              <p className="text-2xl font-bold text-foreground">{stats.totalUsers}</p>
            </div>
          </div>
        </div>

        <div className="bg-card p-6 rounded-lg border border-border">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <GraduationCap className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-muted-foreground">Students</p>
              <p className="text-2xl font-bold text-foreground">{stats.totalStudents}</p>
            </div>
          </div>
        </div>

        <div className="bg-card p-6 rounded-lg border border-border">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Bell className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-muted-foreground">Notifications</p>
              <p className="text-2xl font-bold text-foreground">{stats.totalNotifications}</p>
            </div>
          </div>
        </div>

        <div className="bg-card p-6 rounded-lg border border-border">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <QrCode className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-muted-foreground">Verifications</p>
              <p className="text-2xl font-bold text-foreground">{stats.totalVerifications}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Metrics for Admin/Director */}
      {content.showAllMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-card p-6 rounded-lg border border-border">
            <div className="flex items-center">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <UserCheck className="h-6 w-6 text-indigo-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Parents</p>
                <p className="text-2xl font-bold text-foreground">{stats.totalParents}</p>
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-lg border border-border">
            <div className="flex items-center">
              <div className="p-2 bg-pink-100 rounded-lg">
                <MessageSquare className="h-6 w-6 text-pink-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Study Groups</p>
                <p className="text-2xl font-bold text-foreground">{stats.totalStudyGroups}</p>
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-lg border border-border">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <BookOpen className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Library Items</p>
                <p className="text-2xl font-bold text-foreground">{stats.totalLibraryItems}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="bg-card p-6 rounded-lg border border-border">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground">Recent Activity</h3>
          <Activity className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="space-y-4">
          {stats.recentActivity.map((activity) => (
            <div key={activity.id} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
              <div className="flex-shrink-0 w-2 h-2 bg-primary rounded-full mt-2"></div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground">{activity.description}</p>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="text-xs text-muted-foreground">{activity.user}</span>
                  <span className="text-xs text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(activity.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
