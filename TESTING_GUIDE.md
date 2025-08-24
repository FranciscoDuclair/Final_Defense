# 🧪 Smart School System - Comprehensive Testing Guide

## ** 🎯 OVERVIEW**

This guide provides comprehensive testing instructions for the enhanced Smart School System, covering all implemented features including Student Verification (UC7), Notifications (UC4), and Study Groups (UC8).

## ** 🚀 PRE-TESTING SETUP**

### **1. Environment Setup**
```bash
# Backend (Port 5000)
cd backend
npm install
npm start

# Frontend (Port 5173)
cd web-admin
npm install
npm run dev
```

### **2. Database Setup**
```bash
# Create database
npx sequelize-cli db:create

# Run migrations
npx sequelize-cli db:migrate

# Seed sample data
npx sequelize-cli db:seed:all
```

### **3. Environment Variables**
Ensure `backend/.env` contains:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=smart_school_db
JWT_SECRET=your_jwt_secret
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=your_client_email
FIREBASE_PRIVATE_KEY=your_private_key
```

## ** 🔐 AUTHENTICATION TESTING**

### **Login Test Cases**
1. **Valid Director Login**
   - Email: `director@school.com`
   - Password: `password123`
   - Expected: Successful login, redirect to dashboard

2. **Valid Admin Login**
   - Email: `admin@school.com`
   - Password: `password123`
   - Expected: Successful login, redirect to dashboard

3. **Valid Teacher Login**
   - Email: `teacher1@school.com`
   - Password: `password123`
   - Expected: Successful login, redirect to dashboard

4. **Invalid Credentials**
   - Email: `invalid@email.com`
   - Password: `wrongpassword`
   - Expected: Error message, stay on login page

### **Token Validation**
1. **Protected Route Access**
   - Access `/dashboard` without token
   - Expected: Redirect to login page

2. **Token Expiration**
   - Wait for token to expire
   - Expected: Automatic logout, redirect to login

## ** 🎭 STUDENT VERIFICATION TESTING (UC7)**

### **Face Recognition Verification**

#### **Test Case 1: Direct Student ID Verification**
```http
POST /api/verification/face
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "studentId": 1,
  "location": "Main Gate"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Student verified via face recognition",
  "data": {
    "student": {
      "id": 1,
      "studentId": "STU001",
      "firstName": "John",
      "lastName": "Doe",
      "grade": "10",
      "section": "A"
    },
    "verification": {
      "method": "Face Recognition",
      "type": "Entry",
      "timestamp": "2025-08-23T10:00:00.000Z",
      "location": "Main Gate",
      "confidence": 95.0
    }
  }
}
```

#### **Test Case 2: Face Recognition with Image**
```http
POST /api/verification/face
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "faceImage": "base64_encoded_image_data",
  "location": "Library"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Student verified via face recognition",
  "data": {
    "student": {
      "id": 2,
      "studentId": "STU002",
      "firstName": "Jane",
      "lastName": "Smith"
    },
    "verification": {
      "method": "Face Recognition",
      "confidence": 95.0
    }
  }
}
```

#### **Test Case 3: Invalid Student ID**
```http
POST /api/verification/face
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "studentId": 999,
  "location": "Main Gate"
}
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Student not found or inactive"
}
```

### **QR Code Verification**

#### **Test Case 1: Valid QR Code**
```http
POST /api/verification/qr
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "qrData": "STUDENT:1:1735000000000",
  "location": "Main Gate"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Student verified via QR code",
  "data": {
    "student": {
      "id": 1,
      "studentId": "STU001",
      "firstName": "John",
      "lastName": "Doe"
    },
    "verification": {
      "method": "QR Code",
      "confidence": 100.0
    }
  }
}
```

#### **Test Case 2: Expired QR Code**
```http
POST /api/verification/qr
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "qrData": "STUDENT:1:1734000000000",
  "location": "Main Gate"
}
```

**Expected Response:**
```json
{
  "success": false,
  "message": "QR code has expired"
}
```

#### **Test Case 3: Invalid QR Format**
```http
POST /api/verification/qr
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "qrData": "INVALID:FORMAT",
  "location": "Main Gate"
}
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Invalid QR code format"
}
```

### **Verification Statistics**

#### **Test Case: Get Verification Stats**
```http
GET /api/verification/stats
Authorization: Bearer <JWT_TOKEN>
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "total": 150,
      "successful": 145,
      "failed": 5,
      "successRate": 96.67
    },
    "byMethod": {
      "Face Recognition": 80,
      "QR Code": 65,
      "Manual": 5
    },
    "byLocation": {
      "Main Gate": 100,
      "Library": 30,
      "Classroom": 20
    }
  }
}
```

## ** 🔔 NOTIFICATIONS TESTING (UC4)**

### **Create Notification**

#### **Test Case 1: Text-Only Notification**
```http
POST /api/notifications
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "title": "Test Notification",
  "message": "This is a test notification",
  "type": "General",
  "priority": "Normal",
  "targetType": "All"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Notification created and sent successfully",
  "data": {
    "notification": {
      "id": 1,
      "title": "Test Notification",
      "message": "This is a test notification",
      "type": "General",
      "priority": "Normal",
      "targetType": "All",
      "deliveryStatus": "Sent"
    }
  }
}
```

#### **Test Case 2: Notification with File Attachments**
```http
POST /api/notifications
Authorization: Bearer <JWT_TOKEN>
Content-Type: multipart/form-data

{
  "title": "Important Document",
  "message": "Please review the attached document",
  "type": "Academic",
  "priority": "High",
  "targetType": "Grade",
  "targetIds": ["10"],
  "attachments": [file1.pdf, file2.jpg]
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Notification created and sent successfully",
  "data": {
    "notification": {
      "id": 2,
      "title": "Important Document",
      "attachments": [
        {
          "id": 1,
          "filename": "file1.pdf",
          "size": 1024000
        },
        {
          "id": 2,
          "filename": "file2.jpg",
          "size": 512000
        }
      ]
    }
  }
}
```

#### **Test Case 3: Scheduled Notification**
```http
POST /api/notifications
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "title": "Scheduled Reminder",
  "message": "Don't forget about tomorrow's meeting",
  "type": "General",
  "priority": "Normal",
  "targetType": "All",
  "scheduledAt": "2025-08-24T09:00:00.000Z"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Scheduled notification created successfully",
  "data": {
    "notification": {
      "id": 3,
      "scheduledAt": "2025-08-24T09:00:00.000Z",
      "deliveryStatus": "Scheduled"
    }
  }
}
```

### **Get Notifications**

#### **Test Case: Get All Notifications**
```http
GET /api/notifications?type=General&priority=High&page=1&limit=10
Authorization: Bearer <JWT_TOKEN>
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": 1,
        "title": "Test Notification",
        "message": "This is a test notification",
        "type": "General",
        "priority": "High",
        "createdAt": "2025-08-23T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "pages": 3
    }
  }
}
```

### **Notification Statistics**

#### **Test Case: Get Notification Stats**
```http
GET /api/notifications/stats
Authorization: Bearer <JWT_TOKEN>
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "total": 150,
      "sent": 145,
      "pending": 5,
      "deliveryRate": 96.67
    },
    "byType": {
      "General": 80,
      "Academic": 40,
      "Emergency": 10,
      "Library": 20
    },
    "byPriority": {
      "Low": 20,
      "Normal": 100,
      "High": 25,
      "Urgent": 5
    }
  }
}
```

## ** 👥 STUDY GROUPS TESTING (UC8)**

### **Create Study Group**

#### **Test Case 1: Basic Study Group**
```http
POST /api/study-groups
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "name": "Math Study Group",
  "description": "Advanced mathematics study group for grade 10",
  "subject": "Mathematics",
  "maxMembers": 15,
  "isPrivate": false
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Study group created successfully",
  "data": {
    "studyGroup": {
      "id": 1,
      "name": "Math Study Group",
      "description": "Advanced mathematics study group for grade 10",
      "subject": "Mathematics",
      "maxMembers": 15,
      "isPrivate": false,
      "createdBy": 1,
      "memberCount": 1
    }
  }
}
```

#### **Test Case 2: Study Group with Cover Image**
```http
POST /api/study-groups
Authorization: Bearer <JWT_TOKEN>
Content-Type: multipart/form-data

{
  "name": "Science Club",
  "description": "Science experiments and discussions",
  "subject": "Science",
  "maxMembers": 20,
  "isPrivate": true,
  "coverImage": [image_file]
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Study group created successfully",
  "data": {
    "studyGroup": {
      "id": 2,
      "name": "Science Club",
      "coverImage": "uploads/cover_images/science_club.jpg"
    }
  }
}
```

### **Join Study Group**

#### **Test Case: Join Public Study Group**
```http
POST /api/study-groups/1/join
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "message": "I'm interested in joining this math study group"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Successfully joined study group",
  "data": {
    "membership": {
      "groupId": 1,
      "userId": 2,
      "role": "Member",
      "joinedAt": "2025-08-23T10:00:00.000Z"
    }
  }
}
```

### **Send Message**

#### **Test Case 1: Text Message**
```http
POST /api/study-groups/1/messages
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "content": "Hello everyone! Let's start with calculus today.",
  "type": "text"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Message sent successfully",
  "data": {
    "message": {
      "id": 1,
      "content": "Hello everyone! Let's start with calculus today.",
      "type": "text",
      "senderId": 2,
      "groupId": 1,
      "createdAt": "2025-08-23T10:00:00.000Z"
    }
  }
}
```

#### **Test Case 2: Message with File Attachments**
```http
POST /api/study-groups/1/messages
Authorization: Bearer <JWT_TOKEN>
Content-Type: multipart/form-data

{
  "content": "Here are the practice problems for today",
  "type": "text",
  "attachments": [math_problems.pdf, solution_guide.docx]
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Message sent successfully",
  "data": {
    "message": {
      "id": 2,
      "content": "Here are the practice problems for today",
      "attachments": [
        {
          "id": 1,
          "filename": "math_problems.pdf",
          "size": 2048000
        },
        {
          "id": 2,
          "filename": "solution_guide.docx",
          "size": 1536000
        }
      ]
    }
  }
}
```

### **Get Study Group Messages**

#### **Test Case: Get Group Messages**
```http
GET /api/study-groups/1/messages?page=1&limit=20
Authorization: Bearer <JWT_TOKEN>
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": 1,
        "content": "Hello everyone! Let's start with calculus today.",
        "type": "text",
        "sender": {
          "id": 2,
          "firstName": "Jane",
          "lastName": "Smith"
        },
        "createdAt": "2025-08-23T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 15,
      "pages": 1
    }
  }
}
```

### **Study Group Statistics**

#### **Test Case: Get Study Group Stats**
```http
GET /api/dashboard/study-group-stats
Authorization: Bearer <JWT_TOKEN>
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "total": 25,
      "active": 20,
      "totalMembers": 150,
      "totalMessages": 500
    },
    "bySubject": {
      "Mathematics": 8,
      "Science": 6,
      "Literature": 4,
      "History": 3,
      "Other": 4
    },
    "activity": {
      "messagesToday": 25,
      "newGroupsThisWeek": 3,
      "activeUsers": 45
    }
  }
}
```

## ** 📊 DASHBOARD TESTING**

### **Dashboard Overview**

#### **Test Case: Get Role-Based Dashboard**
```http
GET /api/dashboard/overview
Authorization: Bearer <JWT_TOKEN>
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "role": "Director",
    "overview": {
      "totalUsers": 150,
      "activeStudents": 120,
      "totalNotifications": 500,
      "totalStudyGroups": 25,
      "totalLibraryItems": 300
    },
    "recentActivity": [
      {
        "type": "student_verification",
        "message": "John Doe verified at Main Gate",
        "timestamp": "2025-08-23T10:00:00.000Z"
      }
    ]
  }
}
```

## ** 🧪 FRONTEND INTEGRATION TESTING**

### **1. Navigation Testing**
- [ ] Login page loads correctly
- [ ] Dashboard loads after successful login
- [ ] All navigation links work
- [ ] Role-based menu items display correctly

### **2. Verification Page Testing**
- [ ] Face recognition form loads
- [ ] Image upload works
- [ ] QR code input works
- [ ] Verification results display correctly
- [ ] Statistics charts render properly

### **3. Notifications Page Testing**
- [ ] Create notification form loads
- [ ] File upload works
- [ ] Target selection works
- [ ] Notification list displays correctly
- [ ] Statistics display properly

### **4. Study Groups Page Testing**
- [ ] Study group list loads
- [ ] Create group form works
- [ ] Join group functionality works
- [ ] Chat interface loads
- [ ] File sharing works
- [ ] Real-time updates work

## ** 🔧 ERROR HANDLING TESTING**

### **1. Validation Errors**
- [ ] Required fields validation
- [ ] File type validation
- [ ] File size validation
- [ ] Date format validation

### **2. Permission Errors**
- [ ] Unauthorized access attempts
- [ ] Role-based restrictions
- [ ] Resource ownership validation

### **3. Network Errors**
- [ ] Server offline handling
- [ ] Timeout handling
- [ ] Connection error recovery

## ** 📱 MOBILE RESPONSIVENESS TESTING**

### **1. Breakpoint Testing**
- [ ] Desktop (1200px+)
- [ ] Tablet (768px - 1199px)
- [ ] Mobile (320px - 767px)

### **2. Touch Interaction**
- [ ] Touch targets are appropriate size
- [ ] Swipe gestures work
- [ ] Mobile navigation is accessible

## ** 🚀 PERFORMANCE TESTING**

### **1. Load Testing**
- [ ] Dashboard loads in <3 seconds
- [ ] API responses in <1 second
- [ ] File uploads complete successfully

### **2. Memory Testing**
- [ ] No memory leaks during navigation
- [ ] Large file handling doesn't crash
- [ ] Chat history doesn't consume excessive memory

## ** 🔒 SECURITY TESTING**

### **1. Authentication**
- [ ] JWT tokens are secure
- [ ] Password requirements are enforced
- [ ] Session timeout works correctly

### **2. Authorization**
- [ ] Role-based access control works
- [ ] Users can't access unauthorized resources
- [ ] API endpoints are properly protected

### **3. Input Validation**
- [ ] SQL injection prevention
- [ ] XSS prevention
- [ ] File upload security

## ** 📋 TESTING CHECKLIST**

### **Pre-Testing**
- [ ] Environment variables configured
- [ ] Database created and migrated
- [ ] Sample data seeded
- [ ] Both servers running

### **Core Features**
- [ ] Authentication system
- [ ] Student verification (UC7)
- [ ] Notifications system (UC4)
- [ ] Study groups (UC8)
- [ ] Dashboard analytics

### **Integration**
- [ ] Frontend-backend communication
- [ ] File upload functionality
- [ ] Real-time features
- [ ] Error handling

### **Post-Testing**
- [ ] All test cases passed
- [ ] Performance benchmarks met
- [ ] Security requirements satisfied
- [ ] Documentation updated

## ** 🐛 COMMON ISSUES & SOLUTIONS**

### **1. CORS Errors**
**Issue:** Frontend can't connect to backend
**Solution:** Ensure CORS is configured for `http://localhost:5173`

### **2. File Upload Failures**
**Issue:** Files not uploading
**Solution:** Check `MAX_FILE_SIZE` and `UPLOAD_PATH` in backend

### **3. JWT Token Issues**
**Issue:** Authentication failures
**Solution:** Verify `JWT_SECRET` is set in `.env`

### **4. Database Connection**
**Issue:** Sequelize connection errors
**Solution:** Check MySQL service and credentials

## ** 📞 SUPPORT**

For testing issues or questions:
1. Check the console logs for error messages
2. Verify environment configuration
3. Ensure all dependencies are installed
4. Check network connectivity between frontend and backend

---

**Happy Testing! 🎉**
