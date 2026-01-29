# 🚀 Setup Guide

This guide will help you set up the QR-based Digital Café Ordering System from scratch.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **npm** 9+ (comes with Node.js)
- **MongoDB** 6+ ([Download](https://www.mongodb.com/try/download/community)) or MongoDB Atlas account
- **Git** (optional, for version control)

## Quick Start

### 1. Clone or Download the Project

```bash
# If using Git
git clone <repository-url>
cd menu

# Or download and extract the project
```

### 2. Install Dependencies

From the project root:

```bash
npm run install:all
```

This will install dependencies for both frontend and backend.

Alternatively, install separately:

```bash
# Backend dependencies
cd backend
npm install
cd ..

# Frontend dependencies
cd frontend
npm install
cd ..
```

### 3. Set Up Environment Variables

#### Backend Environment Variables

Create a `.env` file in the `backend/` directory:

```bash
cd backend
touch .env
```

Add the following content to `backend/.env`:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
# For local MongoDB:
MONGODB_URI=mongodb://localhost:27017/cafe_ordering

# For MongoDB Atlas (cloud):
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/cafe_ordering?retryWrites=true&w=majority

# JWT Authentication
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
JWT_EXPIRES_IN=7d

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

**Important:** 
- Replace `JWT_SECRET` with a strong, random string (at least 32 characters)
- For production, use a secure secret generator
- Update `MONGODB_URI` if using MongoDB Atlas

#### Frontend Environment Variables

Create a `.env.local` file in the `frontend/` directory:

```bash
cd frontend
touch .env.local
```

Add the following content to `frontend/.env.local`:

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

For production, update this to your deployed backend URL:
```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api
```

### 4. Start MongoDB

#### Option A: Local MongoDB

```bash
# On macOS/Linux
mongod

# On Windows
# Start MongoDB service from Services panel
# Or run: mongod.exe
```

#### Option B: MongoDB Atlas (Cloud)

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new cluster
3. Get your connection string
4. Update `MONGODB_URI` in `backend/.env`

### 5. Seed the Database

Populate the database with sample data:

```bash
cd backend
npm run seed
```

This will create:
- Admin user (username: `admin`, password: `admin123`)
- Sample products (coffee, tea, cakes, food)
- 10 tables with QR codes

**⚠️ Important:** Change the admin password after first login!

### 6. Start Development Servers

From the project root, start both servers:

```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:5000`
- Frontend server on `http://localhost:3000`

Or start them separately:

```bash
# Terminal 1 - Backend
npm run dev:backend

# Terminal 2 - Frontend
npm run dev:frontend
```

### 7. Access the Application

- **Customer Menu**: `http://localhost:3000/menu?table=<TABLE_ID>`
  - Get table IDs from the seed script output
  - Example: `http://localhost:3000/menu?table=507f1f77bcf86cd799439011`
  
- **Admin Panel**: `http://localhost:3000/admin/login`
  - Username: `admin`
  - Password: `admin123`

- **Landing Page**: `http://localhost:3000`

## Generating QR Codes

After seeding the database, you can generate QR code URLs for each table:

```bash
cd backend
npm run generateQR
```

This will output URLs for each table that you can use with any QR code generator.

### Using QR Code Generator

1. Copy the URL for a table (e.g., `http://localhost:3000/menu?table=507f1f77bcf86cd799439011`)
2. Use an online QR generator like:
   - [QRCode Monkey](https://www.qrcode-monkey.com/)
   - [QR Code Generator](https://www.qr-code-generator.com/)
3. Print and place QR codes on tables

## Production Deployment

### Backend Deployment

#### Option 1: Railway

1. Create account at [Railway](https://railway.app/)
2. Create new project
3. Connect GitHub repository (or deploy from CLI)
4. Add environment variables:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `FRONTEND_URL`
   - `NODE_ENV=production`
5. Deploy

#### Option 2: Render

1. Create account at [Render](https://render.com/)
2. Create new Web Service
3. Connect repository
4. Build command: `cd backend && npm install && npm run build`
5. Start command: `cd backend && npm start`
6. Add environment variables

#### Option 3: Heroku

```bash
# Install Heroku CLI
heroku create your-app-name

# Set environment variables
heroku config:set MONGODB_URI=your-mongodb-uri
heroku config:set JWT_SECRET=your-secret
heroku config:set FRONTEND_URL=https://your-frontend.com
heroku config:set NODE_ENV=production

# Deploy
git push heroku main
```

### Frontend Deployment

#### Option 1: Vercel (Recommended)

1. Create account at [Vercel](https://vercel.com/)
2. Import GitHub repository
3. Set root directory to `frontend`
4. Add environment variable:
   - `NEXT_PUBLIC_API_URL` = your backend API URL
5. Deploy

#### Option 2: Netlify

1. Create account at [Netlify](https://www.netlify.com/)
2. Connect repository
3. Build settings:
   - Base directory: `frontend`
   - Build command: `npm run build`
   - Publish directory: `frontend/.next`
4. Add environment variable: `NEXT_PUBLIC_API_URL`

### Database Setup (Production)

#### MongoDB Atlas

1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create cluster (free tier available)
3. Create database user
4. Whitelist IP addresses (0.0.0.0/0 for all)
5. Get connection string
6. Update `MONGODB_URI` in backend environment variables

## Troubleshooting

### MongoDB Connection Issues

**Error:** `MongoServerError: Authentication failed`

**Solution:**
- Check MongoDB credentials
- Ensure database user has proper permissions
- Verify connection string format

**Error:** `MongooseServerSelectionError: connect ECONNREFUSED`

**Solution:**
- Ensure MongoDB is running locally
- Check MongoDB port (default: 27017)
- Verify firewall settings

### Port Already in Use

**Error:** `Port 5000 is already in use`

**Solution:**
```bash
# Change PORT in backend/.env
PORT=5001
```

Or kill the process:
```bash
# Find process
lsof -i :5000

# Kill process (replace PID)
kill -9 <PID>
```

### Frontend Can't Connect to Backend

**Error:** `Network Error` or `CORS Error`

**Solution:**
- Verify `NEXT_PUBLIC_API_URL` in `frontend/.env.local`
- Check `FRONTEND_URL` in `backend/.env`
- Ensure backend server is running
- Check CORS configuration in `backend/src/server.ts`

### Build Errors

**Error:** TypeScript compilation errors

**Solution:**
```bash
# Clean and rebuild
cd backend
rm -rf dist node_modules
npm install
npm run build
```

**Error:** Next.js build errors

**Solution:**
```bash
cd frontend
rm -rf .next node_modules
npm install
npm run build
```

### Admin Login Not Working

**Error:** `Invalid credentials`

**Solution:**
- Verify admin user exists: run seed script again
- Check database connection
- Verify password (default: `admin123`)

## Development Tips

### Hot Reload

Both servers support hot reload:
- Backend: Uses `tsx watch` - automatically restarts on file changes
- Frontend: Next.js Fast Refresh - updates without page reload

### Database Management

Use MongoDB Compass or Studio 3T for visual database management:
- Download [MongoDB Compass](https://www.mongodb.com/products/compass)
- Connect to `mongodb://localhost:27017/cafe_ordering`

### API Testing

Use tools like:
- **Postman**: Import API endpoints
- **Insomnia**: REST client
- **curl**: Command-line testing

Example:
```bash
# Test health endpoint
curl http://localhost:5000/api/health

# Test login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### Debugging

**Backend:**
- Check console logs in terminal
- Use `console.log()` for debugging
- Check MongoDB logs

**Frontend:**
- Use browser DevTools (F12)
- Check Network tab for API calls
- Check Console for errors
- Use React DevTools extension

## Next Steps

After setup:

1. **Change Admin Password**: Log in and update password
2. **Customize Products**: Add your café's menu items
3. **Generate QR Codes**: Create QR codes for all tables
4. **Test Order Flow**: Place test orders and verify admin dashboard
5. **Customize Branding**: Update colors, logos, and text
6. **Set Up Monitoring**: Add error tracking (Sentry, etc.)
7. **Configure Analytics**: Add Google Analytics or similar

## Support

For issues or questions:
- Check the [README.md](./README.md) for general information
- Review [ARCHITECTURE.md](./ARCHITECTURE.md) for system design
- See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for API details

---

**Happy coding! ☕**

