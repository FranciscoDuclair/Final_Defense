# 🚀 Smart School System - Production Deployment Guide

## ** 🎯 OVERVIEW**

This guide provides comprehensive instructions for deploying the Smart School System to production environments, including Docker containerization, environment configuration, and deployment to popular cloud platforms.

## ** 🐳 DOCKER DEPLOYMENT**

### **1. Docker Setup**

#### **Backend Dockerfile**
The backend already includes a production-ready Dockerfile:

```dockerfile
# backend/Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
```

#### **Frontend Dockerfile**
Create a production Dockerfile for the frontend:

```dockerfile
# web-admin/Dockerfile
FROM node:18-alpine as build

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80
```

#### **Nginx Configuration**
Create `web-admin/nginx.conf`:

```nginx
events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    server {
        listen 80;
        server_name localhost;
        root /usr/share/nginx/html;
        index index.html;

        location / {
            try_files $uri $uri/ /index.html;
        }

        location /api {
            proxy_pass http://backend:5000;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        location /uploads {
            proxy_pass http://backend:5000;
        }
    }
}
```

### **2. Docker Compose Production**

Update the root `docker-compose.yml` for production:

```yaml
version: '3.8'

services:
  # MySQL Database
  mysql:
    image: mysql:8.0
    container_name: smart_school_mysql
    restart: unless-stopped
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_PASSWORD}
      MYSQL_DATABASE: ${DB_NAME}
      MYSQL_USER: ${DB_USER}
      MYSQL_PASSWORD: ${DB_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql
      - ./mysql/init:/docker-entrypoint-initdb.d
    ports:
      - "3306:3306"
    networks:
      - smart_school_network

  # Backend API
  backend:
    build: ./backend
    container_name: smart_school_backend
    restart: unless-stopped
    environment:
      NODE_ENV: production
      DB_HOST: mysql
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
      DB_NAME: ${DB_NAME}
      JWT_SECRET: ${JWT_SECRET}
      JWT_EXPIRES_IN: ${JWT_EXPIRES_IN}
      FIREBASE_PROJECT_ID: ${FIREBASE_PROJECT_ID}
      FIREBASE_CLIENT_EMAIL: ${FIREBASE_CLIENT_EMAIL}
      FIREBASE_PRIVATE_KEY: ${FIREBASE_PRIVATE_KEY}
      FIREBASE_STORAGE_BUCKET: ${FIREBASE_STORAGE_BUCKET}
      MAX_FILE_SIZE: ${MAX_FILE_SIZE}
      UPLOAD_PATH: ${UPLOAD_PATH}
      RATE_LIMIT_WINDOW_MS: ${RATE_LIMIT_WINDOW_MS}
      RATE_LIMIT_MAX_REQUESTS: ${RATE_LIMIT_MAX_REQUESTS}
    volumes:
      - uploads_data:/app/uploads
    ports:
      - "5000:5000"
    depends_on:
      - mysql
    networks:
      - smart_school_network

  # Frontend Web Admin
  frontend:
    build: ./web-admin
    container_name: smart_school_frontend
    restart: unless-stopped
    ports:
      - "80:80"
    depends_on:
      - backend
    networks:
      - smart_school_network

  # Redis (for caching and sessions)
  redis:
    image: redis:7-alpine
    container_name: smart_school_redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    networks:
      - smart_school_network

  # Nginx Reverse Proxy
  nginx:
    image: nginx:alpine
    container_name: smart_school_nginx
    restart: unless-stopped
    ports:
      - "443:443"
      - "80:80"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf
      - ./nginx/ssl:/etc/nginx/ssl
      - ./nginx/logs:/var/log/nginx
    depends_on:
      - frontend
      - backend
    networks:
      - smart_school_network

volumes:
  mysql_data:
  uploads_data:

networks:
  smart_school_network:
    driver: bridge
```

### **3. Production Environment Variables**

Create `backend/.env.production`:

```env
# Database Configuration
DB_HOST=mysql
DB_USER=smart_school_user
DB_PASSWORD=strong_production_password
DB_NAME=smart_school_prod
DB_PORT=3306

# JWT Configuration
JWT_SECRET=your_super_secure_jwt_secret_here
JWT_EXPIRES_IN=24h

# Firebase Configuration
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=your_firebase_client_email
FIREBASE_PRIVATE_KEY=your_firebase_private_key
FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket

# File Upload Configuration
MAX_FILE_SIZE=10485760
UPLOAD_PATH=/app/uploads

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Security
CORS_ORIGIN=https://yourdomain.com
NODE_ENV=production

# Logging
LOG_LEVEL=info
LOG_FILE=/app/logs/app.log

# SSL/TLS
SSL_KEY_PATH=/etc/nginx/ssl/private.key
SSL_CERT_PATH=/etc/nginx/ssl/certificate.crt
```

## ** ☁️ CLOUD DEPLOYMENT**

### **1. Render Deployment**

#### **Backend Service**
1. **Connect Repository**: Link your GitHub repository to Render
2. **Create Web Service**:
   - **Name**: `smart-school-backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Port**: `5000`

3. **Environment Variables**:
   ```env
   NODE_ENV=production
   DB_HOST=your_mysql_host
   DB_USER=your_db_user
   DB_PASSWORD=your_db_password
   DB_NAME=your_db_name
   JWT_SECRET=your_jwt_secret
   FIREBASE_PROJECT_ID=your_firebase_project_id
   FIREBASE_CLIENT_EMAIL=your_firebase_client_email
   FIREBASE_PRIVATE_KEY=your_firebase_private_key
   ```

#### **Frontend Service**
1. **Create Static Site**:
   - **Name**: `smart-school-frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`

2. **Environment Variables**:
   ```env
   VITE_API_URL=https://your-backend-service.onrender.com
   ```

#### **MySQL Database**
1. **Create MySQL Service**:
   - **Name**: `smart-school-db`
   - **Database**: `smart_school_prod`
   - **User**: `smart_school_user`

### **2. Railway Deployment**

#### **Backend Service**
1. **Deploy from GitHub**:
   - Select your repository
   - Set root directory to `backend`
   - Railway will auto-detect Node.js

2. **Environment Variables**:
   ```env
   NODE_ENV=production
   PORT=5000
   DB_HOST=your_mysql_host
   DB_USER=your_db_user
   DB_PASSWORD=your_db_password
   DB_NAME=your_db_name
   JWT_SECRET=your_jwt_secret
   ```

#### **Frontend Service**
1. **Deploy from GitHub**:
   - Select your repository
   - Set root directory to `web-admin`
   - Railway will auto-detect Vite

2. **Environment Variables**:
   ```env
   VITE_API_URL=https://your-backend-service.railway.app
   ```

### **3. AWS Deployment**

#### **EC2 Instance Setup**
1. **Launch EC2 Instance**:
   - **AMI**: Ubuntu 22.04 LTS
   - **Instance Type**: t3.medium (minimum)
   - **Security Groups**: Allow ports 22, 80, 443, 5000

2. **Install Dependencies**:
   ```bash
   sudo apt update
   sudo apt install -y docker.io docker-compose nginx certbot python3-certbot-nginx
   sudo usermod -aG docker $USER
   ```

3. **Deploy Application**:
   ```bash
   git clone https://github.com/yourusername/smart-school-system.git
   cd smart-school-system
   docker-compose -f docker-compose.prod.yml up -d
   ```

#### **RDS Database**
1. **Create RDS Instance**:
   - **Engine**: MySQL 8.0
   - **Instance Class**: db.t3.micro
   - **Storage**: 20 GB
   - **Security Group**: Allow access from EC2

#### **S3 for File Storage**
1. **Create S3 Bucket**:
   - **Bucket Name**: `your-school-uploads`
   - **Region**: Same as EC2
   - **Block Public Access**: Enabled

2. **Update Backend Configuration**:
   ```env
   AWS_ACCESS_KEY_ID=your_access_key
   AWS_SECRET_ACCESS_KEY=your_secret_key
   AWS_REGION=your_region
   S3_BUCKET=your-school-uploads
   ```

## ** 🔒 SECURITY CONFIGURATION**

### **1. SSL/TLS Setup**

#### **Let's Encrypt (Free)**
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL Certificate
sudo certbot --nginx -d yourdomain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

#### **Custom SSL Certificate**
1. **Generate Private Key**:
   ```bash
   openssl genrsa -out private.key 2048
   ```

2. **Generate Certificate Signing Request**:
   ```bash
   openssl req -new -key private.key -out certificate.csr
   ```

3. **Get Certificate from CA** and place in `nginx/ssl/`

### **2. Security Headers**

Update `nginx/nginx.conf`:

```nginx
http {
    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';" always;

    # Rate Limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;

    server {
        listen 443 ssl http2;
        server_name yourdomain.com;

        ssl_certificate /etc/nginx/ssl/certificate.crt;
        ssl_certificate_key /etc/nginx/ssl/private.key;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
        ssl_prefer_server_ciphers off;

        # API Rate Limiting
        location /api {
            limit_req zone=api burst=20 nodelay;
            proxy_pass http://backend:5000;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Login Rate Limiting
        location /api/auth/login {
            limit_req zone=login burst=5 nodelay;
            proxy_pass http://backend:5000;
        }

        # Frontend
        location / {
            try_files $uri $uri/ /index.html;
        }
    }

    # Redirect HTTP to HTTPS
    server {
        listen 80;
        server_name yourdomain.com;
        return 301 https://$server_name$request_uri;
    }
}
```

### **3. Firewall Configuration**

#### **UFW (Ubuntu)**
```bash
sudo ufw enable
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw deny 5000/tcp   # Block direct backend access
```

#### **Security Groups (AWS)**
- **SSH**: Port 22 (Your IP only)
- **HTTP**: Port 80 (0.0.0.0/0)
- **HTTPS**: Port 443 (0.0.0.0/0)
- **Backend**: Port 5000 (EC2 Security Group only)

## ** 📊 MONITORING & LOGGING**

### **1. Application Logging**

#### **Backend Logging**
Update `backend/src/server.js`:

```javascript
const winston = require('winston');
const path = require('path');

// Configure Winston logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'smart-school-api' },
  transports: [
    new winston.transports.File({ 
      filename: path.join(__dirname, '../logs/error.log'), 
      level: 'error' 
    }),
    new winston.transports.File({ 
      filename: path.join(__dirname, '../logs/combined.log') 
    })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

// Replace console.log with logger
logger.info('Server starting...');
```

#### **Nginx Logging**
```nginx
http {
    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    '$status $body_bytes_sent "$http_referer" '
                    '"$http_user_agent" "$http_x_forwarded_for"';

    access_log /var/log/nginx/access.log main;
    error_log /var/log/nginx/error.log warn;
}
```

### **2. Health Checks**

#### **Backend Health Check**
```javascript
// Enhanced health check endpoint
app.get('/health', (req, res) => {
  const health = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    database: 'unknown',
    firebase: 'unknown'
  };

  // Check database connection
  sequelize.authenticate()
    .then(() => {
      health.database = 'connected';
    })
    .catch(() => {
      health.database = 'disconnected';
    });

  // Check Firebase connection
  if (admin.apps.length > 0) {
    health.firebase = 'connected';
  } else {
    health.firebase = 'disconnected';
  }

  const statusCode = (health.database === 'connected' && health.firebase === 'connected') ? 200 : 503;
  res.status(statusCode).json(health);
});
```

#### **Docker Health Checks**
```yaml
services:
  backend:
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  mysql:
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 30s
```

### **3. Performance Monitoring**

#### **PM2 Process Manager**
```bash
# Install PM2
npm install -g pm2

# Create ecosystem file
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'smart-school-backend',
    script: 'src/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production'
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
EOF

# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## ** 🔄 CI/CD PIPELINE**

### **1. GitHub Actions**

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm test

  deploy-backend:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Render
        uses: johnbeynon/render-deploy-action@v1.0.0
        with:
          service-id: ${{ secrets.RENDER_SERVICE_ID }}
          api-key: ${{ secrets.RENDER_API_KEY }}

  deploy-frontend:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Render
        uses: johnbeynon/render-deploy-action@v1.0.0
        with:
          service-id: ${{ secrets.RENDER_FRONTEND_SERVICE_ID }}
          api-key: ${{ secrets.RENDER_API_KEY }}
```

### **2. Environment Secrets**

Set these in GitHub repository settings:

- `RENDER_SERVICE_ID`: Backend service ID
- `RENDER_FRONTEND_SERVICE_ID`: Frontend service ID
- `RENDER_API_KEY`: Render API key

## ** 📱 MOBILE APP DEPLOYMENT**

### **1. Expo Build**

#### **Build Configuration**
```json
// app.json
{
  "expo": {
    "name": "Smart School System",
    "slug": "smart-school-system",
    "version": "1.0.0",
    "platforms": ["ios", "android"],
    "build": {
      "production": {
        "android": {
          "buildType": "apk"
        },
        "ios": {
          "distribution": "store"
        }
      }
    }
  }
}
```

#### **Build Commands**
```bash
# Install EAS CLI
npm install -g @expo/eas-cli

# Login to Expo
eas login

# Configure build
eas build:configure

# Build for Android
eas build --platform android --profile production

# Build for iOS
eas build --platform ios --profile production
```

### **2. App Store Deployment**

#### **Android Play Store**
1. **Create APK/AAB**:
   ```bash
   eas build --platform android --profile production
   ```

2. **Upload to Play Console**:
   - Sign in to Google Play Console
   - Create new app
   - Upload APK/AAB file
   - Fill app details and submit for review

#### **iOS App Store**
1. **Create IPA**:
   ```bash
   eas build --platform ios --profile production
   ```

2. **Upload to App Store Connect**:
   - Sign in to App Store Connect
   - Create new app
   - Upload IPA file
   - Fill app details and submit for review

## ** 🚀 DEPLOYMENT CHECKLIST**

### **Pre-Deployment**
- [ ] All tests passing
- [ ] Environment variables configured
- [ ] Database migrations ready
- [ ] SSL certificates obtained
- [ ] Domain DNS configured
- [ ] Backup strategy planned

### **Deployment**
- [ ] Backend service deployed
- [ ] Frontend service deployed
- [ ] Database service deployed
- [ ] SSL/TLS configured
- [ ] Health checks passing
- [ ] Monitoring configured

### **Post-Deployment**
- [ ] Smoke tests passing
- [ ] Performance benchmarks met
- [ ] Security scan completed
- [ ] Backup system tested
- [ ] Documentation updated
- [ ] Team notified

## ** 🆘 TROUBLESHOOTING**

### **Common Issues**

#### **1. Database Connection Failures**
```bash
# Check database status
docker exec -it smart_school_mysql mysql -u root -p

# Check backend logs
docker logs smart_school_backend

# Verify environment variables
docker exec smart_school_backend env | grep DB
```

#### **2. File Upload Issues**
```bash
# Check upload directory permissions
docker exec smart_school_backend ls -la /app/uploads

# Check disk space
docker exec smart_school_backend df -h

# Verify file size limits
docker exec smart_school_backend cat /app/.env | grep MAX_FILE_SIZE
```

#### **3. SSL/TLS Issues**
```bash
# Check certificate validity
openssl x509 -in certificate.crt -text -noout

# Test SSL connection
openssl s_client -connect yourdomain.com:443

# Check Nginx configuration
docker exec smart_school_nginx nginx -t
```

## ** 📞 SUPPORT & MAINTENANCE**

### **1. Regular Maintenance**
- **Weekly**: Check logs for errors
- **Monthly**: Update dependencies
- **Quarterly**: Security audit
- **Annually**: Performance review

### **2. Backup Strategy**
```bash
# Database backup
docker exec smart_school_mysql mysqldump -u root -p smart_school_prod > backup.sql

# File uploads backup
tar -czf uploads_backup.tar.gz uploads/

# Configuration backup
tar -czf config_backup.tar.gz .env* docker-compose*.yml nginx/
```

### **3. Scaling Considerations**
- **Horizontal Scaling**: Add more backend instances
- **Load Balancing**: Use Nginx upstream
- **Database Scaling**: Consider read replicas
- **CDN**: Use CloudFront/Akamai for static assets

---

**Happy Deploying! 🚀**
