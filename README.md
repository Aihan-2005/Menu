# ☕ QR-Based Digital Café Ordering System

A professional, production-ready digital menu and ordering system for cafés using QR codes. Built with Next.js, React, TypeScript, Node.js, Express, and MongoDB.

## 🎯 Features

### Customer Features
- **QR Code Menu Access**: Each table has a unique QR code that opens a table-specific menu
- **Categorized Menu**: Browse items by category (Drinks, Cakes, Tea, Food, Desserts)
- **Shopping Cart**: Add items, update quantities, and remove items
- **Order Submission**: Submit orders directly from the menu
- **Order Tracking**: View order status in real-time (Pending → Preparing → Served)

### Admin Features
- **Secure Authentication**: JWT-based admin login
- **Live Order Dashboard**: View all active orders grouped by table
- **Order Management**: Update order status, view details, and close orders
- **Product Management**: Create, update, and manage menu items
- **Table Management**: Manage tables and QR codes

## 🏗️ System Architecture

### Frontend (Next.js App Router)
```
frontend/
├── app/
│   ├── menu/          # Customer menu page (QR code destination)
│   ├── admin/         # Admin panel (login + dashboard)
│   └── layout.tsx     # Root layout
├── components/
│   ├── Cart.tsx       # Shopping cart component
│   ├── MenuCategory.tsx
│   ├── OrderStatus.tsx
│   └── admin/         # Admin-specific components
└── lib/
    └── api.ts         # API client with axios
```

### Backend (Express + MongoDB)
```
backend/
├── src/
│   ├── models/        # Mongoose schemas (Order, Product, Table, User)
│   ├── routes/        # API routes (auth, orders, products, tables)
│   ├── middleware/    # Auth middleware
│   └── server.ts      # Express server setup
```

## 📊 Database Schema

### Collections

#### Users
```typescript
{
  username: string (unique)
  email: string (unique)
  password: string (hashed)
  role: 'admin' | 'staff'
}
```

#### Tables
```typescript
{
  tableNumber: number (unique)
  qrCode: string (unique)
  isActive: boolean
  capacity: number
}
```

#### Products
```typescript
{
  name: string
  description: string
  category: 'drinks' | 'cakes' | 'tea' | 'food' | 'desserts'
  price: number
  imageUrl?: string
  isAvailable: boolean
}
```

#### Orders
```typescript
{
  tableId: ObjectId (ref: Table)
  tableNumber: number
  items: [{
    productId: ObjectId
    productName: string
    quantity: number
    price: number
    subtotal: number
  }]
  totalAmount: number
  status: 'pending' | 'preparing' | 'served' | 'closed'
  notes?: string
}
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm
- MongoDB (local or Atlas)
- Git

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd menu
```

2. **Install dependencies**
```bash
npm run install:all
```

3. **Set up environment variables**

Create `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/cafe_ordering
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

Create `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

4. **Start MongoDB**
```bash
# If using local MongoDB
mongod

# Or use MongoDB Atlas (cloud)
```

5. **Seed initial data** (optional)
```bash
cd backend
npm run seed
```

6. **Start development servers**
```bash
# From root directory
npm run dev

# Or start separately:
npm run dev:backend  # Backend on http://localhost:5000
npm run dev:frontend # Frontend on http://localhost:3000
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register admin (initial setup)
- `POST /api/auth/login` - Admin login
- `GET /api/auth/me` - Get current user (protected)

### Products
- `GET /api/products` - Get all products (public)
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (admin)
- `PUT /api/products/:id` - Update product (admin)
- `DELETE /api/products/:id` - Delete product (admin)

### Orders
- `GET /api/orders` - Get all orders (admin)
- `GET /api/orders/table/:tableId` - Get orders by table (public)
- `GET /api/orders/:id` - Get order by ID (admin)
- `POST /api/orders` - Create order (public)
- `PATCH /api/orders/:id/status` - Update order status (admin)
- `DELETE /api/orders/:id` - Close order (admin)

### Tables
- `GET /api/tables` - Get all tables
- `GET /api/tables/:id` - Get table by ID
- `GET /api/tables/qr/:qrCode` - Get table by QR code
- `POST /api/tables` - Create table (admin)
- `PUT /api/tables/:id` - Update table (admin)
- `DELETE /api/tables/:id` - Delete table (admin)

## 🔐 Security Considerations

1. **JWT Authentication**: All admin endpoints require valid JWT tokens
2. **Password Hashing**: Passwords are hashed using bcrypt (12 rounds)
3. **Input Validation**: Express-validator used for request validation
4. **CORS**: Configured to allow only frontend origin
5. **Environment Variables**: Sensitive data stored in .env files
6. **Error Handling**: Proper error responses without exposing internals

## 🎨 QR Code Setup

Each table needs a unique QR code that points to:
```
http://your-domain.com/menu?table=TABLE_ID
```

To generate QR codes:
1. Use the seed script to create tables (generates table IDs)
2. Use any QR code generator (e.g., qrcode.react, online generators)
3. Print and place QR codes on tables

Example QR code URL:
```
http://localhost:3000/menu?table=507f1f77bcf86cd799439011
```

## 📱 Usage Flow

### Customer Flow
1. Customer scans QR code on table
2. Menu page loads with table-specific context
3. Customer browses menu, adds items to cart
4. Customer submits order
5. Order appears in admin dashboard
6. Customer can track order status

### Admin Flow
1. Admin logs in at `/admin/login`
2. Dashboard shows all active orders grouped by table
3. Admin can:
   - View order details
   - Update status (Pending → Preparing → Served)
   - Close order when customer leaves
4. Orders auto-refresh every 5 seconds

## 🛠️ Development

### Project Structure
- **Monorepo**: Root manages both frontend and backend
- **Workspaces**: Uses npm workspaces for dependency management
- **TypeScript**: Full type safety across frontend and backend
- **Tailwind CSS**: Utility-first CSS framework

### Scripts

**Root:**
- `npm run dev` - Start both servers concurrently
- `npm run build` - Build both projects
- `npm run install:all` - Install all dependencies

**Backend:**
- `npm run dev` - Start with tsx watch
- `npm run build` - Compile TypeScript
- `npm start` - Run production build

**Frontend:**
- `npm run dev` - Start Next.js dev server
- `npm run build` - Build for production
- `npm start` - Start production server

## 🚀 Production Deployment

### Backend Deployment
1. Set `NODE_ENV=production`
2. Use strong `JWT_SECRET`
3. Configure MongoDB Atlas connection string
4. Set up proper CORS origins
5. Use process manager (PM2, Docker, etc.)

### Frontend Deployment
1. Set `NEXT_PUBLIC_API_URL` to production API URL
2. Build: `npm run build`
3. Deploy to Vercel, Netlify, or similar
4. Configure environment variables in hosting platform

### Recommended Stack
- **Backend**: Railway, Render, Heroku, AWS EC2
- **Frontend**: Vercel, Netlify
- **Database**: MongoDB Atlas
- **CDN**: Cloudflare (for static assets)

## 🔮 Future Enhancements

### Phase 2 Features
- **Payment Integration**: Stripe, PayPal, or local payment gateways
- **Multi-branch Support**: Support multiple café locations
- **Analytics Dashboard**: Sales reports, popular items, peak hours
- **Notifications**: Push notifications for order updates
- **Loyalty Program**: Customer rewards and points
- **Inventory Management**: Track stock levels
- **Kitchen Display System**: Dedicated screen for kitchen staff
- **Customer Reviews**: Rating and feedback system

### Scalability Considerations
- **Caching**: Redis for frequently accessed data
- **WebSockets**: Real-time order updates
- **Load Balancing**: Multiple backend instances
- **Database Indexing**: Optimize query performance
- **CDN**: Serve static assets globally
- **Monitoring**: Application performance monitoring (APM)

## 📝 License

This project is proprietary software. All rights reserved.

## 👥 Support

For issues, questions, or contributions, please contact the development team.

---

**Built with ❤️ for modern cafés**

