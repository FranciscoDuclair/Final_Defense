import React, { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { verificationAPI } from '../../services/api'
import { 
  Shield, 
  Camera, 
  QrCode, 
  Users, 
  Clock, 
  MapPin,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react'
import { toast } from 'react-hot-toast'

const Verification = () => {
  const { user } = useAuth()
  const [verificationMethod, setVerificationMethod] = useState('face')
  const [loading, setLoading] = useState(false)
  const [recentVerifications, setRecentVerifications] = useState([])
  const [stats, setStats] = useState(null)

  // Face Recognition State
  const [faceImage, setFaceImage] = useState(null)
  const [studentId, setStudentId] = useState('')
  const [location, setLocation] = useState('')

  // QR Code State
  const [qrData, setQrData] = useState('')
  const [qrLocation, setQrLocation] = useState('')

  useEffect(() => {
    fetchRecentVerifications()
    fetchVerificationStats()
  }, [])

  const fetchRecentVerifications = async () => {
    try {
      const response = await verificationAPI.getStats()
      if (response.success) {
        // Simulate recent verifications for demo
        setRecentVerifications([
          {
            id: 1,
            studentName: 'John Doe',
            method: 'Face Recognition',
            timestamp: new Date(Date.now() - 5 * 60 * 1000),
            location: 'Main Gate',
            status: 'success'
          },
          {
            id: 2,
            studentName: 'Jane Smith',
            method: 'QR Code',
            timestamp: new Date(Date.now() - 15 * 60 * 1000),
            location: 'Library',
            status: 'success'
          }
        ])
      }
    } catch (error) {
      console.error('Failed to fetch verification stats:', error)
    }
  }

  const fetchVerificationStats = async () => {
    try {
      const response = await verificationAPI.getStats()
      if (response.success) {
        setStats(response.data.overview)
      }
    } catch (error) {
      console.error('Failed to fetch verification stats:', error)
    }
  }

  const handleFaceVerification = async (e) => {
    e.preventDefault()
    if (!faceImage && !studentId) {
      toast.error('Please provide either a face image or student ID')
      return
    }

    setLoading(true)
    try {
      const response = await verificationAPI.faceVerification({
        faceImage: faceImage || 'base64_image_data',
        studentId: studentId || null,
        location: location || 'Unknown'
      })

      if (response.success) {
        toast.success('Student verified successfully via face recognition!')
        setFaceImage(null)
        setStudentId('')
        setLocation('')
        fetchRecentVerifications()
      } else {
        toast.error(response.message || 'Verification failed')
      }
    } catch (error) {
      toast.error('Verification failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleQRVerification = async (e) => {
    e.preventDefault()
    if (!qrData) {
      toast.error('Please scan or enter QR code data')
      return
    }

    setLoading(true)
    try {
      const response = await verificationAPI.qrVerification({
        qrData,
        location: qrLocation || 'Unknown'
      })

      if (response.success) {
        toast.success('Student verified successfully via QR code!')
        setQrData('')
        setQrLocation('')
        fetchRecentVerifications()
      } else {
        toast.error(response.message || 'Verification failed')
      }
    } catch (error) {
      toast.error('Verification failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        setFaceImage(e.target.result)
      }
      reader.readAsDataURL(file)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-3">
          <Shield className="h-8 w-8 text-primary-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Student Verification</h1>
            <p className="text-gray-600">Verify student identity using face recognition or QR codes</p>
          </div>
        </div>
      </div>

      {/* Verification Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Face Recognition */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Camera className="h-6 w-6 text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">Face Recognition</h2>
          </div>
          
          <form onSubmit={handleFaceVerification} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Face Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Student ID (Optional)
              </label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="Enter student ID for direct verification"
                className="w-full p-3 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Main Gate, Library, Classroom"
                className="w-full p-3 border border-gray-300 rounded-md"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Verifying...' : 'Verify with Face Recognition'}
            </button>
          </form>
        </div>

        {/* QR Code Verification */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-3 mb-4">
            <QrCode className="h-6 w-6 text-green-600" />
            <h2 className="text-lg font-semibold text-gray-900">QR Code Verification</h2>
          </div>
          
          <form onSubmit={handleQRVerification} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                QR Code Data
              </label>
              <textarea
                value={qrData}
                onChange={(e) => setQrData(e.target.value)}
                placeholder="Scan QR code or enter data manually"
                rows="3"
                className="w-full p-3 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location
              </label>
              <input
                type="text"
                value={qrLocation}
                onChange={(e) => setQrLocation(e.target.value)}
                placeholder="e.g., Main Gate, Library, Classroom"
                className="w-full p-3 border border-gray-300 rounded-md"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Verifying...' : 'Verify with QR Code'}
            </button>
          </form>
        </div>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Verification Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.total || 0}</div>
              <div className="text-sm text-gray-600">Total Verifications</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.successful || 0}</div>
              <div className="text-sm text-gray-600">Successful</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.failed || 0}</div>
              <div className="text-sm text-gray-600">Failed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.successRate || 0}%</div>
              <div className="text-sm text-gray-600">Success Rate</div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Verifications */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Recent Verifications</h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {recentVerifications.map((verification) => (
              <div key={verification.id} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                <div className={`p-2 rounded-full ${
                  verification.status === 'success' ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  {verification.status === 'success' ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600" />
                  )}
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-medium text-gray-900">{verification.studentName}</span>
                    <span className="text-sm text-gray-500">•</span>
                    <span className="text-sm text-gray-600">{verification.method}</span>
                  </div>
                  <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                    <div className="flex items-center space-x-1">
                      <Clock className="h-4 w-4" />
                      <span>{verification.timestamp.toLocaleTimeString()}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <MapPin className="h-4 w-4" />
                      <span>{verification.location}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Verification
