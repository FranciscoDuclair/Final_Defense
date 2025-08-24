# 🎓 Smart School Management System

A comprehensive, secure, and interactive school management system with facial recognition, real-time communication, and role-based access control.

## 🏗️ Architecture Overview

- **Backend**: Node.js + Express + Sequelize (MySQL) + JWT + FCM
- **Web Admin**: React.js + TailwindCSS + shadcn/ui
- **Mobile App**: React Native (Expo) + Firebase ML Kit + FCM

## 👥 User Roles

- **Director**: Super admin with full system oversight
- **Staff/Admin**: Manage library, notifications, groups
- **Teacher**: Verify students, send notifications, create study groups
- **Gate Man**: Verify students at school gate
- **Student**: Passive verification, active in study groups
- **Parent**: Receive notifications only

## 🚀 Core Features

1. **Student Verification (UC7)**: Face recognition + QR code fallback
2. **Notifications System (UC4)**: Text + file/media with FCM delivery
3. **Study Groups (UC8)**: Teacher-created groups with chat support
4. **Digital Library**: PDF/media upload and management
5. **Admin Dashboards**: Role-based monitoring and analytics
6. **Security**: JWT authentication, role-based access, comprehensive logging

## 📁 Project Structure

```
smart-school-system/
├── backend/           # Node.js + Express API
├── web-admin/         # React.js Admin Panel
├── mobile-app/        # React Native Mobile App
├── docs/              # API documentation & schemas
└── thunder-collection/ # API testing collections
```

## 🛠️ Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- Expo CLI
- Firebase project setup

### Installation
```bash
# Install all dependencies
npm run install:all

# Setup environment variables
cp backend/.env.example backend/.env
cp web-admin/.env.example web-admin/.env
cp mobile-app/.env.example mobile-app/.env

# Setup database
npm run db:migrate
npm run db:seed

# Start development servers
npm run dev:backend    # Backend API
npm run dev:web        # Web Admin Panel
npm run dev:mobile     # Mobile App
```

## 🔧 Environment Variables

### Backend (.env)
```env
DB_URL=mysql://user:password@localhost:3306/smart_school
JWT_SECRET=your_jwt_secret
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY=your_private_key
FIREBASE_CLIENT_EMAIL=your_client_email
FCM_SERVER_KEY=your_fcm_server_key
```

### Web Admin (.env)
```env
VITE_API_URL=http://localhost:5000/api
VITE_FIREBASE_CONFIG=your_firebase_config
```

### Mobile App (.env)
```env
EXPO_PUBLIC_API_URL=http://localhost:5000/api
EXPO_PUBLIC_FIREBASE_CONFIG=your_firebase_config
```

## 📚 API Documentation

- **Base URL**: `http://localhost:5000/api`
- **Authentication**: JWT Bearer token required
- **Testing**: Use provided Thunder Client collection

## 🚀 Deployment

### Backend (Render/Railway)
```bash
cd backend
npm run build
# Deploy to Render/Railway with environment variables
```

### Web Admin
```bash
cd web-admin
npm run build
# Deploy static files to hosting service
```

### Mobile App
```bash
cd mobile-app
eas build --platform android
# Upload APK to Google Play Store
```

## 🔒 Security Features

- JWT-based authentication
- Role-based access control (RBAC)
- Input validation and sanitization
- SQL injection prevention (Sequelize)
- Comprehensive audit logging
- Rate limiting and CORS protection

## 📱 Mobile App Features

- Face recognition using Firebase ML Kit
- QR code scanning with expo-barcode-scanner
- Push notifications via FCM
- Study group participation
- Digital library access
- Offline capability for basic features

## 🌐 Web Admin Features

- Role-based dashboards
- User and permission management
- Notification system with file uploads
- Study group monitoring
- Library management
- Analytics and reporting
- Real-time updates

## 🧪 Testing

Use the provided Thunder Client collection for API testing:
- Import `thunder-collection/smart-school-api.json`
- Set up environment variables for JWT tokens
- Test all endpoints with proper authentication

## 📄 License

MIT License - see LICENSE file for details

## 🤝 Contributing

This is an internship project following F2 specification. All changes must align with the validated requirements and use case diagrams.
