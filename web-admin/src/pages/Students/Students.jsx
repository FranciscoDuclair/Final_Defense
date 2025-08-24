import React from 'react'
import { GraduationCap } from 'lucide-react'

const Students = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-3 mb-6">
          <GraduationCap className="h-8 w-8 text-primary-600" />
          <h1 className="text-2xl font-bold text-gray-900">Students Management</h1>
        </div>
        <p className="text-gray-600">
          This page will contain student management functionality including registration, profile management, and academic tracking.
        </p>
        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Coming Soon:</strong> Student registration, profile management, academic records, and parent association management.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Students
