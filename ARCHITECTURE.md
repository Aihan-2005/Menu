# 🏗️ System Architecture

## Overview

This document describes the architecture of the QR-based Digital Café Ordering System. The system is built as a full-stack application with a clear separation between frontend and backend, designed for scalability and maintainability.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                          │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │   Customer   │  │    Admin     │  │   Mobile     │       │
│  │   Browser    │  │   Browser    │  │   Device     │       │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘       │
│         │                 │                  │               │
│         └─────────────────┼──────────────────┘               │
│                           │                                   │
└───────────────────────────┼───────────────────────────────────┘
                            │
                            │ HTTPS/REST API
                            │
┌───────────────────────────┼───────────────────────────────────┐
│                    API GATEWAY LAYER                           │
├───────────────────────────┼───────────────────────────────────┤
│                           │                                   │
│                    ┌──────▼──────┐                            │
│                    │   Express   │                            │
│                    │   Server    │                            │
│                    └──────┬──────┘                            │
│                           │                                   │
│         ┌──────────────────┼──────────────────┐                │
│         │                  │                  │                │
│    ┌────▼────┐      ┌──────▼──────┐    ┌─────▼─────┐        │
│    │  Auth   │      │   Routes     │    │ Middleware │        │
│    │ Middleware     │              │    │           │        │
│    └─────────┘      └──────┬───────┘    └───────────┘        │
│                           │                                   │
└───────────────────────────┼───────────────────────────────────┘
                            │
                            │
┌───────────────────────────┼───────────────────────────────────┐
│                      SERVICE LAYER                            │
├───────────────────────────┼───────────────────────────────────┤
│                           │                                   │
│         ┌──────────────────┼──────────────────┐                │
│         │                  │                  │                │
│    ┌────▼────┐      ┌──────▼──────┐    ┌─────▼─────┐        │
│    │  Order  │      │   Product    │    │   Table   │        │
│    │ Service │      │   Service    │    │  Service  │        │
│    └────┬────┘      └──────┬───────┘    └─────┬─────┘        │
│         │                  │                  │                │
└─────────┼──────────────────┼──────────────────┼───────────────┘
          │                  │                  │
          └──────────────────┼──────────────────┘
                             │
┌────────────────────────────┼──────────────────────────────────┐
│                      DATA LAYER                                │
├────────────────────────────┼───────────────────────────────────┤
│                             │                                   │
│                    ┌────────▼────────┐                         │
│                    │    MongoDB      │                         │
│                    │   Database      │                         │
│                    └─────────────────┘                         │
│                                                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │  Users   │  │ Products │  │  Orders  │  │  Tables  │        │
│  │          │  │          │  │          │  │          │        │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘        │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Frontend
- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: React Hooks (useState, useEffect)
- **HTTP Client**: Axios
- **Build Tool**: Next.js built-in bundler

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: MongoDB (with Mongoose ODM)
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs
- **Validation**: express-validator
- **Build Tool**: TypeScript Compiler (tsc)

## System Components

### 1. Frontend Application (Next.js)

#### Pages Structure
```
frontend/
├── app/
│   ├── page.tsx              # Landing page
│   ├── menu/
│   │   └── page.tsx          # Customer menu (QR destination)
│   ├── admin/
│   │   ├── login/
│   │   │   └── page.tsx      # Admin login
│   │   └── dashboard/
│   │       └── page.tsx      # Admin dashboard
│   ├── layout.tsx            # Root layout
│   └── globals.css           # Global styles
├── components/
│   ├── Cart.tsx              # Shopping cart sidebar
│   ├── MenuCategory.tsx      # Menu category display
│   ├── OrderStatus.tsx        # Order status display
│   └── admin/
│       ├── OrderCard.tsx     # Order card component
│       └── OrderModal.tsx    # Order details modal
├── lib/
│   └── api.ts                # API client (Axios)
└── types/
    └── index.ts              # TypeScript type definitions
```

#### Key Features
- **Server-Side Rendering (SSR)**: Next.js App Router for optimal performance
- **Client-Side Interactivity**: React hooks for dynamic UI updates
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Type Safety**: Full TypeScript coverage

### 2. Backend API (Express)

#### Structure
```
backend/
├── src/
│   ├── server.ts             # Express app setup
│   ├── models/               # Mongoose schemas
│   │   ├── User.ts
│   │   ├── Product.ts
│   │   ├── Order.ts
│   │   └── Table.ts
│   ├── routes/               # API route handlers
│   │   ├── auth.ts
│   │   ├── products.ts
│   │   ├── orders.ts
│   │   └── tables.ts
│   ├── middleware/           # Express middleware
│   │   └── auth.ts
│   └── scripts/              # Utility scripts
│       ├── seed.ts
│       └── generateQR.ts
```

#### API Endpoints

**Authentication**
- `POST /api/auth/register` - Register admin (initial setup)
- `POST /api/auth/login` - Admin login
- `GET /api/auth/me` - Get current user (protected)

**Products**
- `GET /api/products` - Get all products (public)
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (admin)
- `PUT /api/products/:id` - Update product (admin)
- `DELETE /api/products/:id` - Delete product (admin)

**Orders**
- `GET /api/orders` - Get all orders (admin)
- `GET /api/orders/table/:tableId` - Get orders by table (public)
- `GET /api/orders/:id` - Get order by ID (admin)
- `POST /api/orders` - Create order (public)
- `PATCH /api/orders/:id/status` - Update order status (admin)
- `DELETE /api/orders/:id` - Close order (admin)

**Tables**
- `GET /api/tables` - Get all tables
- `GET /api/tables/:id` - Get table by ID
- `GET /api/tables/qr/:qrCode` - Get table by QR code
- `POST /api/tables` - Create table (admin)
- `PUT /api/tables/:id` - Update table (admin)
- `DELETE /api/tables/:id` - Delete table (admin)

### 3. Database Schema (MongoDB)

#### Collections

**Users**
```typescript
{
  _id: ObjectId
  username: string (unique)
  email: string (unique)
  password: string (hashed)
  role: 'admin' | 'staff'
  createdAt: Date
  updatedAt: Date
}
```

**Products**
```typescript
{
  _id: ObjectId
  name: string
  description: string
  category: 'drinks' | 'cakes' | 'tea' | 'food' | 'desserts'
  price: number
  imageUrl?: string
  isAvailable: boolean
  createdAt: Date
  updatedAt: Date
}
```

**Tables**
```typescript
{
  _id: ObjectId
  tableNumber: number (unique)
  qrCode: string (unique)
  isActive: boolean
  capacity: number
  createdAt: Date
  updatedAt: Date
}
```

**Orders**
```typescript
{
  _id: ObjectId
  tableId: ObjectId (ref: Table)
  tableNumber: number
  items: [{
    productId: ObjectId (ref: Product)
    productName: string
    quantity: number
    price: number
    subtotal: number
  }]
  totalAmount: number
  status: 'pending' | 'preparing' | 'served' | 'closed'
  notes?: string
  createdAt: Date
  updatedAt: Date
}
```

#### Indexes
- **Orders**: `{ tableId: 1, status: 1 }`, `{ createdAt: -1 }`
- **Users**: `username`, `email` (unique indexes)
- **Tables**: `tableNumber`, `qrCode` (unique indexes)

## Data Flow

### Customer Order Flow

1. **QR Code Scan**
   - Customer scans QR code on table
   - QR code contains URL: `/menu?table=TABLE_ID`
   - Frontend extracts `table` parameter from URL

2. **Menu Loading**
   - Frontend calls `GET /api/tables/:id` to verify table
   - Frontend calls `GET /api/products` to load menu
   - Products filtered by `isAvailable: true`

3. **Cart Management**
   - Customer adds items to cart (client-side state)
   - Cart stored in React state (no backend call until submission)

4. **Order Submission**
   - Frontend calls `POST /api/orders` with:
     - `tableId`: Table ID from URL
     - `items`: Array of `{ productId, quantity }`
   - Backend validates:
     - Table exists and is active
     - Products exist and are available
     - Calculates totals
   - Order created with status `pending`

5. **Order Tracking**
   - Frontend polls `GET /api/orders/table/:tableId` every 5 seconds
   - Displays order status updates

### Admin Order Management Flow

1. **Authentication**
   - Admin logs in at `/admin/login`
   - Frontend calls `POST /api/auth/login`
   - JWT token stored in `localStorage`
   - Token included in all subsequent requests via Axios interceptor

2. **Dashboard Loading**
   - Frontend calls `GET /api/orders` (with auth token)
   - Backend validates JWT token via `authenticate` middleware
   - Returns all active orders (status != 'closed')
   - Orders grouped by table number on frontend

3. **Order Status Updates**
   - Admin clicks "Mark as Preparing/Served"
   - Frontend calls `PATCH /api/orders/:id/status`
   - Backend validates admin role via `requireAdmin` middleware
   - Order status updated in database
   - Frontend refreshes order list

4. **Order Closure**
   - Admin clicks "Close Order"
   - Frontend calls `DELETE /api/orders/:id`
   - Order status set to `closed`
   - Order removed from active orders list

## Security Architecture

### Authentication & Authorization

1. **JWT-Based Authentication**
   - Tokens signed with secret key (stored in environment)
   - Token expiration: 7 days (configurable)
   - Token stored in `localStorage` (frontend)

2. **Password Security**
   - Passwords hashed with bcryptjs (12 rounds)
   - Never stored or transmitted in plain text
   - Password comparison done server-side

3. **Route Protection**
   - Public routes: Product listing, order creation
   - Protected routes: Admin endpoints
   - Middleware chain: `authenticate` → `requireAdmin`

4. **Input Validation**
   - Express-validator for request validation
   - TypeScript for compile-time type safety
   - Mongoose schema validation for database

### CORS Configuration
- Frontend URL whitelisted in backend CORS
- Credentials enabled for cookie-based auth (future)

### Error Handling
- Consistent error response format
- No sensitive information exposed in errors
- Proper HTTP status codes

## Scalability Considerations

### Current Architecture
- Monolithic backend (single Express server)
- Single MongoDB instance
- Stateless API (JWT tokens)

### Horizontal Scaling Options

1. **Load Balancing**
   - Multiple backend instances behind load balancer
   - Stateless design supports this

2. **Database Scaling**
   - MongoDB replica sets for read scaling
   - Sharding for write scaling (if needed)

3. **Caching Layer**
   - Redis for frequently accessed data (products, tables)
   - Cache invalidation on updates

4. **CDN**
   - Static assets (images) served via CDN
   - Next.js static export for menu pages

### Future Enhancements

1. **Real-Time Updates**
   - WebSocket/Server-Sent Events for order status
   - Replace polling with push notifications

2. **Microservices**
   - Split into: Auth Service, Order Service, Product Service
   - API Gateway for routing

3. **Message Queue**
   - RabbitMQ/Kafka for order processing
   - Async order fulfillment

4. **Analytics**
   - Separate analytics service
   - Event streaming for business intelligence

## Deployment Architecture

### Recommended Stack

**Development**
- Local MongoDB
- Node.js dev server (tsx watch)
- Next.js dev server

**Production**
- **Backend**: Railway, Render, Heroku, AWS EC2
- **Frontend**: Vercel, Netlify, AWS S3 + CloudFront
- **Database**: MongoDB Atlas (cloud)
- **CDN**: Cloudflare (for static assets)

### Environment Variables

**Backend**
- `PORT`: Server port
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT signing
- `JWT_EXPIRES_IN`: Token expiration time
- `FRONTEND_URL`: Frontend URL for CORS

**Frontend**
- `NEXT_PUBLIC_API_URL`: Backend API URL

## Performance Optimizations

1. **Database**
   - Indexes on frequently queried fields
   - Lean queries (no unnecessary data)

2. **Frontend**
   - Next.js automatic code splitting
   - Image optimization (Next.js Image component)
   - Lazy loading for components

3. **API**
   - Response compression (gzip)
   - Pagination for large datasets
   - Caching headers

## Monitoring & Logging

### Recommended Tools
- **Application Monitoring**: Sentry, New Relic
- **Logging**: Winston, Pino
- **Uptime Monitoring**: UptimeRobot, Pingdom
- **Analytics**: Google Analytics, Mixpanel

### Key Metrics
- API response times
- Error rates
- Order processing time
- Database query performance
- Frontend page load times

## Testing Strategy

### Unit Tests
- Backend: Jest, Supertest
- Frontend: Jest, React Testing Library

### Integration Tests
- API endpoint testing
- Database integration tests

### E2E Tests
- Playwright, Cypress for user flows

## Conclusion

This architecture provides a solid foundation for a production-ready café ordering system. The separation of concerns, type safety, and scalable design patterns ensure the system can grow with business needs while maintaining code quality and performance.

