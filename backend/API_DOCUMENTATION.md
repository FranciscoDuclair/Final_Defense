# Smart School System API Documentation

## Overview

The Smart School System API is a comprehensive RESTful API built with Node.js, Express.js, and Sequelize ORM. It provides endpoints for managing a complete school management system including user authentication, student verification, notifications, study groups, and digital library management.

## Base URL

- **Development**: `http://localhost:5000/api`
- **Production**: `https://api.smartschool.com/api`

## Authentication

All protected endpoints require a JWT token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

## Response Format

All API responses follow a consistent format:

```json
{
  "success": true/false,
  "message": "Response message",
  "data": { ... }
}
```

## Error Handling

Errors are returned with appropriate HTTP status codes:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "fieldName",
      "message": "Validation error message"
    }
  ]
}
```

---

## Endpoints

### Authentication

#### POST /auth/login
Authenticate user and receive JWT token.

**Request Body:**
```json
{
  "username": "admin",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "jwt_token_here",
    "user": {
      "id": 1,
      "username": "admin",
      "firstName": "Admin",
      "lastName": "User",
      "role": {
        "name": "Admin",
        "permissions": [...]
      }
    }
  }
}
```

#### POST /auth/register
Register a new user (currently public, will be restricted).

**Request Body:**
```json
{
  "username": "newuser",
  "email": "user@school.com",
  "password": "password123",
  "firstName": "New",
  "lastName": "User",
  "phoneNumber": "+1234567890",
  "roleId": 2
}
```

#### GET /auth/me
Get current user profile.

**Headers:** `Authorization: Bearer <token>`

---

### Users

#### GET /users
Get all users with pagination and filtering.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

**Query Parameters:**
- `page` (default: 1)
- `limit` (default: 20)
- `role` - Filter by role ID
- `search` - Search in username, email, firstName, lastName
- `isActive` - Filter by active status
- `lastLoginAfter` - Filter by last login date

#### POST /users
Create a new user.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

**Request Body (multipart/form-data):**
```
username: string (required)
email: string (required)
password: string (optional)
firstName: string (required)
lastName: string (required)
phoneNumber: string (optional)
roleId: number (required)
profileImage: file (optional)
metadata: JSON string (optional)
```

#### PUT /users/:id
Update user profile.

**Headers:** `Authorization: Bearer <token>`
**Access:** Self or Admin/Staff

#### DELETE /users/:id
Delete user (soft delete).

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

---

### Students

#### GET /students
Get all students with pagination and filtering.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher

**Query Parameters:**
- `page` (default: 1)
- `limit` (default: 20)
- `grade` - Filter by grade
- `section` - Filter by section
- `search` - Search in studentId, firstName, lastName, grade, section
- `isActive` - Filter by active status
- `enrollmentDateAfter` - Filter by enrollment date
- `enrollmentDateBefore` - Filter by enrollment date

#### POST /students
Create a new student.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

**Request Body (multipart/form-data):**
```
studentId: string (required)
firstName: string (required)
lastName: string (required)
dateOfBirth: string (required, ISO date)
gender: string (required, Male/Female/Other)
grade: string (required)
section: string (required)
address: string (optional)
emergencyContact: JSON string (optional)
medicalInfo: JSON string (optional)
enrollmentDate: string (required, ISO date)
parentIds: JSON string array (optional)
profileImage: file (optional)
metadata: JSON string (optional)
```

#### GET /students/:id
Get student by ID.

**Headers:** `Authorization: Bearer <token>`
**Access:** Self or Admin/Staff/Teacher

#### PUT /students/:id
Update student.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

#### DELETE /students/:id
Delete student (soft delete).

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

---

### Parents

#### GET /parents
Get all parents with pagination and filtering.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

**Query Parameters:**
- `page` (default: 1)
- `limit` (default: 20)
- `relationship` - Filter by relationship
- `search` - Search in firstName, lastName, email, phoneNumber
- `isActive` - Filter by active status
- `hasStudents` - Filter by whether they have associated students

#### POST /parents
Create a new parent.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@email.com",
  "phoneNumber": "+1234567890",
  "relationship": "Father",
  "address": "123 Main St",
  "occupation": "Engineer",
  "emergencyContact": {...},
  "notificationPreferences": {...},
  "metadata": {...}
}
```

#### PUT /parents/:id/notification-preferences
Update parent notification preferences.

**Headers:** `Authorization: Bearer <token>`
**Access:** Self or Admin/Staff

**Request Body:**
```json
{
  "email": true,
  "sms": false,
  "push": true,
  "frequency": "immediate"
}
```

---

### Verification (UC7)

#### POST /verification/face
Verify student using face recognition.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher, Gate Man

**Request Body:**
```json
{
  "studentId": "STU001",
  "facialData": "base64_encoded_image_data",
  "location": "Main Gate",
  "coordinates": {
    "latitude": 40.7128,
    "longitude": -74.0060
  }
}
```

#### POST /verification/qr
Verify student using QR code.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher, Gate Man

**Request Body:**
```json
{
  "qrCode": "qr_code_data_here",
  "location": "Classroom 101",
  "coordinates": {
    "latitude": 40.7128,
    "longitude": -74.0060
  }
}
```

#### GET /verification/history/:studentId
Get verification history for a student.

**Headers:** `Authorization: Bearer <token>`
**Access:** Self or Admin/Staff/Teacher

#### GET /verification/stats
Get verification statistics.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher, Gate Man

**Query Parameters:**
- `period` - today/week/month/year (default: month)
- `grade` - Filter by grade
- `section` - Filter by section

---

### Notifications (UC4)

#### POST /notifications
Create and send a new notification.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher

**Request Body (multipart/form-data):**
```
title: string (required)
message: string (required)
type: string (required, announcement/reminder/alert)
priority: string (required, low/medium/high)
targetType: string (required, role/user/student/parent)
targetIds: JSON string array (required)
attachments: files (optional)
scheduledAt: string (optional, ISO date)
metadata: JSON string (optional)
```

#### GET /notifications
Get notifications with filtering and pagination.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher

**Query Parameters:**
- `page` (default: 1)
- `limit` (default: 20)
- `type` - Filter by notification type
- `priority` - Filter by priority
- `targetType` - Filter by target type
- `isActive` - Filter by active status
- `sentAfter` - Filter by sent date

#### POST /notifications/:id/send
Manually send a scheduled notification.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

---

### Study Groups (UC8)

#### POST /study-groups
Create a new study group.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher

**Request Body:**
```json
{
  "name": "Math Study Group",
  "description": "Advanced mathematics study group",
  "subject": "Mathematics",
  "grade": "10",
  "maxMembers": 15,
  "isPrivate": false,
  "rules": "Be respectful and participate actively",
  "meetingSchedule": {
    "days": ["Monday", "Wednesday"],
    "time": "15:00",
    "duration": 60
  }
}
```

#### GET /study-groups
Get study groups with filtering and pagination.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher

**Query Parameters:**
- `page` (default: 1)
- `limit` (default: 20)
- `subject` - Filter by subject
- `grade` - Filter by grade
- `createdBy` - Filter by creator
- `isActive` - Filter by active status

#### POST /study-groups/:id/join
Join a study group.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Student

**Request Body:**
```json
{
  "joinCode": "optional_join_code_for_private_groups"
}
```

#### POST /study-groups/:id/messages
Send a message to a study group.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Group member

**Request Body (multipart/form-data):**
```
content: string (required)
messageType: string (optional, text/image/file)
attachments: files (optional)
replyTo: number (optional, message ID to reply to)
```

---

### Library

#### POST /library
Upload a new library item.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher

**Request Body (multipart/form-data):**
```
title: string (required)
description: string (optional)
category: string (required, Textbook/Reference/Novel/Magazine/Video/Audio/Document/Other)
subject: string (optional)
grade: string (optional)
tags: JSON string array (optional)
isPublic: boolean (optional, default: true)
file: file (required)
metadata: JSON string (optional)
```

#### GET /library
Get library items with filtering and pagination.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (default: 1)
- `limit` (default: 12)
- `category` - Filter by category
- `subject` - Filter by subject
- `grade` - Filter by grade
- `search` - Search in title, description, subject, tags
- `isPublic` - Filter by public status
- `uploadedBy` - Filter by uploader

#### POST /library/:id/download
Download a library item (increments download count).

**Headers:** `Authorization: Bearer <token>`

---

### Dashboard

#### GET /dashboard/overview
Get role-based dashboard overview.

**Headers:** `Authorization: Bearer <token>`

Returns different data based on user role:
- **Director**: Global system overview
- **Staff/Admin**: Comprehensive overview
- **Teacher**: Class and student focused data
- **Gate Man**: Verification focused data
- **Student**: Limited overview

#### GET /dashboard/verification-stats
Get verification statistics.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher, Gate Man

**Query Parameters:**
- `period` - today/week/month/year (default: month)
- `grade` - Filter by grade
- `section` - Filter by section

#### GET /dashboard/notification-stats
Get notification statistics.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

#### GET /dashboard/study-group-stats
Get study group statistics.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff, Teacher

#### GET /dashboard/library-stats
Get library statistics.

**Headers:** `Authorization: Bearer <token>`
**Required Role:** Admin, Staff

---

## File Uploads

The API supports file uploads for:
- User profile images
- Student profile images
- Library items (documents, images, videos, audio)
- Notification attachments

**File Size Limits:**
- Profile images: 5MB
- Library items: 50MB (configurable)
- Notification attachments: 10MB

**Supported File Types:**
- Images: JPEG, PNG, GIF, WebP
- Documents: PDF, DOC, DOCX, TXT, XLS, XLSX
- Media: MP4, AVI, MOV, MP3, WAV

---

## Rate Limiting

API endpoints are rate-limited to prevent abuse:
- **Window**: 15 minutes (configurable)
- **Limit**: 100 requests per IP (configurable)
- **Headers**: Rate limit information included in response headers

---

## Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request - Validation errors |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource not found |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |

---

## Development Setup

1. **Clone the repository**
2. **Install dependencies**: `npm install`
3. **Set up environment variables**: Copy `.env.example` to `.env`
4. **Set up database**: Configure MySQL connection
5. **Run migrations**: `npm run db:migrate`
6. **Seed database**: `npm run db:seed`
7. **Start server**: `npm run dev`

## Docker Setup

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop services
docker-compose down
```

## Testing

Use the provided Thunder Client collection (`thunder-collection_Smart_School_System.json`) to test all endpoints.

**Testing Workflow:**
1. Import the collection into Thunder Client
2. Set the environment to "Development"
3. Use the "Login" request to get an auth token
4. Copy the token to the `authToken` environment variable
5. Test other endpoints

---

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Role-Based Access Control**: Endpoint protection based on user roles
- **Input Validation**: Comprehensive request validation using express-validator
- **Rate Limiting**: Protection against abuse and DDoS attacks
- **CORS Protection**: Configurable cross-origin resource sharing
- **Helmet Security**: Security headers and protection
- **File Upload Security**: File type and size validation
- **SQL Injection Protection**: Sequelize ORM with parameterized queries

---

## Deployment

The API is containerized and ready for deployment:

- **Dockerfile**: Multi-stage build for production
- **Docker Compose**: Development environment with MySQL
- **Environment Variables**: Configurable for different environments
- **Health Checks**: Built-in health monitoring
- **Graceful Shutdown**: Proper cleanup on termination

---

## Support

For API support and questions:
- Check the health endpoint: `/health`
- Review API documentation: `/api`
- Check server logs for detailed error information
- Use the Thunder Client collection for testing

---

*Last updated: January 2024*
*Version: 1.0.0*
