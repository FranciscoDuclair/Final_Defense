import React from 'react'
import { UserCheck } from 'lucide-react'

const Parents = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-3 mb-6">
          <UserCheck className="h-8 w-8 text-primary-600" />
          <h1 className="text-2xl font-bold text-gray-900">Parents Management</h1>
        </div>
        <p className="text-gray-600">
          This page will contain parent management functionality including contact information, notification preferences, and student associations.
        </p>
        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Coming Soon:</strong> Parent registration, contact management, notification preferences, and student association management.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Parents
