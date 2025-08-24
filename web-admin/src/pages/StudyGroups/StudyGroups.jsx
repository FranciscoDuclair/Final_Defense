import React, { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { studyGroupsAPI } from '../../services/api'
import { 
  Users, 
  Plus, 
  MessageCircle, 
  FileText, 
  Settings,
  Search,
  Filter,
  Calendar,
  UserPlus,
  UserMinus,
  Edit,
  Trash2,
  Send,
  Paperclip,
  Image,
  File,
  MoreVertical,
  X
} from 'lucide-react'
import { toast } from 'react-hot-toast'

const StudyGroups = () => {
  const { user } = useAuth()
  const [studyGroups, setStudyGroups] = useState([])
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [showJoinForm, setShowJoinForm] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    subject: '',
    maxMembers: 20,
    isPrivate: false,
    coverImage: null
  })

  // Join form state
  const [joinData, setJoinData] = useState({
    groupId: '',
    message: ''
  })

  // Chat state
  const [newMessage, setNewMessage] = useState('')
  const [attachments, setAttachments] = useState([])

  useEffect(() => {
    fetchStudyGroups()
  }, [])

  const fetchStudyGroups = async () => {
    try {
      const response = await studyGroupsAPI.getAll()
      if (response.success) {
        setStudyGroups(response.data.studyGroups || [])
      }
    } catch (error) {
      console.error('Failed to fetch study groups:', error)
    }
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      setFormData(prev => ({
        ...prev,
        coverImage: file
      }))
    }
  }

  const handleCreateGroup = async (e) => {
    e.preventDefault()
    if (!formData.name || !formData.description) {
      toast.error('Please fill in all required fields')
      return
    }

    setLoading(true)
    try {
      const formDataToSend = new FormData()
      formDataToSend.append('name', formData.name)
      formDataToSend.append('description', formData.description)
      formDataToSend.append('subject', formData.subject)
      formDataToSend.append('maxMembers', formData.maxMembers)
      formDataToSend.append('isPrivate', formData.isPrivate)

      if (formData.coverImage) {
        formDataToSend.append('coverImage', formData.coverImage)
      }

      const response = await studyGroupsAPI.create(formDataToSend)

      if (response.success) {
        toast.success('Study group created successfully!')
        setShowCreateForm(false)
        setFormData({
          name: '',
          description: '',
          subject: '',
          maxMembers: 20,
          isPrivate: false,
          coverImage: null
        })
        fetchStudyGroups()
      } else {
        toast.error(response.message || 'Failed to create study group')
      }
    } catch (error) {
      toast.error('Failed to create study group. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleJoinGroup = async (e) => {
    e.preventDefault()
    if (!joinData.groupId) {
      toast.error('Please select a study group')
      return
    }

    setLoading(true)
    try {
      const response = await studyGroupsAPI.join(joinData.groupId, {
        message: joinData.message
      })

      if (response.success) {
        toast.success('Request to join study group sent!')
        setShowJoinForm(false)
        setJoinData({ groupId: '', message: '' })
        fetchStudyGroups()
      } else {
        toast.error(response.message || 'Failed to join study group')
      }
    } catch (error) {
      toast.error('Failed to join study group. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() && attachments.length === 0) {
      toast.error('Please enter a message or attach a file')
      return
    }

    if (!selectedGroup) return

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('content', newMessage)
      formData.append('type', 'text')

      attachments.forEach((file, index) => {
        formData.append('attachments', file)
      })

      const response = await studyGroupsAPI.sendMessage(selectedGroup.id, formData)

      if (response.success) {
        setNewMessage('')
        setAttachments([])
        // Refresh messages
        const updatedGroup = await studyGroupsAPI.getById(selectedGroup.id)
        if (updatedGroup.success) {
          setSelectedGroup(updatedGroup.data.studyGroup)
        }
        toast.success('Message sent successfully!')
      } else {
        toast.error(response.message || 'Failed to send message')
      }
    } catch (error) {
      toast.error('Failed to send message. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleFileAttachment = (e) => {
    const files = Array.from(e.target.files)
    setAttachments(prev => [...prev, ...files])
  }

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }

  const filteredGroups = studyGroups.filter(group => {
    const matchesSearch = group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         group.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         group.subject.toLowerCase().includes(searchTerm.toLowerCase())
    
    if (filterType === 'all') return matchesSearch
    if (filterType === 'my-groups') return matchesSearch && group.isMember
    if (filterType === 'public') return matchesSearch && !group.isPrivate
    if (filterType === 'private') return matchesSearch && group.isPrivate
    
    return matchesSearch
  })

  const getFileIcon = (fileName) => {
    const extension = fileName.split('.').pop().toLowerCase()
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension)) {
      return <Image className="h-4 w-4" />
    } else if (['pdf'].includes(extension)) {
      return <FileText className="h-4 w-4" />
    } else {
      return <File className="h-4 w-4" />
    }
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Sidebar - Study Groups List */}
      <div className="w-1/3 bg-white border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-gray-900">Study Groups</h1>
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-primary-600 text-white p-2 rounded-md hover:bg-primary-700"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          {/* Search and Filter */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search study groups..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md"
              />
            </div>
            
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="all">All Groups</option>
              <option value="my-groups">My Groups</option>
              <option value="public">Public Groups</option>
              <option value="private">Private Groups</option>
            </select>
          </div>
        </div>

        {/* Groups List */}
        <div className="flex-1 overflow-y-auto">
          {filteredGroups.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No study groups found</p>
            </div>
          ) : (
            <div className="space-y-2 p-2">
              {filteredGroups.map((group) => (
                <div
                  key={group.id}
                  onClick={() => setSelectedGroup(group)}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedGroup?.id === group.id
                      ? 'bg-primary-50 border-primary-200 border'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                      <Users className="h-5 w-5 text-primary-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">{group.name}</h3>
                      <p className="text-sm text-gray-500 truncate">{group.subject}</p>
                      <div className="flex items-center space-x-2 text-xs text-gray-400">
                        <span>{group.memberCount || 0} members</span>
                        {group.isPrivate && <span>• Private</span>}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Side - Group Details and Chat */}
      <div className="flex-1 flex flex-col">
        {selectedGroup ? (
          <>
            {/* Group Header */}
            <div className="bg-white border-b border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                    <Users className="h-6 w-6 text-primary-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{selectedGroup.name}</h2>
                    <p className="text-gray-600">{selectedGroup.subject}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button className="p-2 text-gray-400 hover:text-gray-600">
                    <Settings className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <p className="text-gray-600 mt-2">{selectedGroup.description}</p>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {selectedGroup.messages && selectedGroup.messages.length > 0 ? (
                selectedGroup.messages.map((message) => (
                  <div key={message.id} className="flex space-x-3">
                    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-gray-600">
                        {message.sender?.firstName?.charAt(0) || 'U'}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-gray-900">
                          {message.sender?.firstName} {message.sender?.lastName}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(message.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-gray-200">
                        <p className="text-gray-800">{message.content}</p>
                        {message.attachments && message.attachments.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {message.attachments.map((attachment, index) => (
                              <div key={index} className="flex items-center space-x-2 text-sm text-blue-600">
                                {getFileIcon(attachment.name)}
                                <span className="underline cursor-pointer">{attachment.name}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No messages yet. Start the conversation!</p>
                </div>
              )}
            </div>

            {/* Message Input */}
            <div className="bg-white border-t border-gray-200 p-4">
              <form onSubmit={handleSendMessage} className="space-y-3">
                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {attachments.map((file, index) => (
                      <div key={index} className="flex items-center space-x-2 bg-gray-100 px-2 py-1 rounded">
                        {getFileIcon(file.name)}
                        <span className="text-sm text-gray-700">{file.name}</span>
                        <button
                          type="button"
                          onClick={() => removeAttachment(index)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="flex space-x-3">
                  <div className="flex-1">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type your message..."
                      className="w-full p-3 border border-gray-300 rounded-md"
                    />
                  </div>
                  <label className="cursor-pointer p-3 border border-gray-300 rounded-md hover:bg-gray-50">
                    <Paperclip className="h-5 w-5 text-gray-500" />
                    <input
                      type="file"
                      multiple
                      onChange={handleFileAttachment}
                      className="hidden"
                      accept="image/*,.pdf,.doc,.docx,.txt"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-3 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                  >
                    <Send className="h-5 w-5" />
                  </button>
                </div>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Study Group</h3>
              <p className="text-gray-500">Choose a group from the list to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {/* Create Group Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Create Study Group</h3>
              <button
                onClick={() => setShowCreateForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Group Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-300 rounded-md"
                  placeholder="Enter group name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="3"
                  className="w-full p-3 border border-gray-300 rounded-md"
                  placeholder="Describe the purpose of this group"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subject
                </label>
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-300 rounded-md"
                  placeholder="e.g., Mathematics, Science, Literature"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max Members
                  </label>
                  <input
                    type="number"
                    name="maxMembers"
                    value={formData.maxMembers}
                    onChange={handleInputChange}
                    min="2"
                    max="100"
                    className="w-full p-3 border border-gray-300 rounded-md"
                  />
                </div>

                <div className="flex items-center mt-6">
                  <input
                    type="checkbox"
                    name="isPrivate"
                    checked={formData.isPrivate}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-primary-600 border-gray-300 rounded"
                  />
                  <label className="ml-2 text-sm text-gray-700">Private Group</label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cover Image (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="w-full p-2 border border-gray-300 rounded-md"
                />
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Create Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Group Modal */}
      {showJoinForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Join Study Group</h3>
              <button
                onClick={() => setShowJoinForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleJoinGroup} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Study Group
                </label>
                <select
                  value={joinData.groupId}
                  onChange={(e) => setJoinData(prev => ({ ...prev, groupId: e.target.value }))}
                  className="w-full p-3 border border-gray-300 rounded-md"
                  required
                >
                  <option value="">Select a study group</option>
                  {studyGroups
                    .filter(group => !group.isMember && !group.isPrivate)
                    .map(group => (
                      <option key={group.id} value={group.id}>
                        {group.name} - {group.subject}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message (Optional)
                </label>
                <textarea
                  value={joinData.message}
                  onChange={(e) => setJoinData(prev => ({ ...prev, message: e.target.value }))}
                  rows="3"
                  className="w-full p-3 border border-gray-300 rounded-md"
                  placeholder="Why do you want to join this group?"
                />
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowJoinForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                >
                  {loading ? 'Joining...' : 'Join Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default StudyGroups
