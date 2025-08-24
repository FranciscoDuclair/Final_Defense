import React from 'react'
import { Users as UsersIcon } from 'lucide-react'

const Users = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-3 mb-6">
          <UsersIcon className="h-8 w-8 text-primary-600" />
          <h1 className="text-2xl font-bold text-gray-900">Users Management</h1>
        </div>
        <p className="text-gray-600">
          This page will contain user management functionality including creating, editing, and managing user accounts.
        </p>
        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Coming Soon:</strong> User management interface with role-based access control, user creation, editing, and status management.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Users
