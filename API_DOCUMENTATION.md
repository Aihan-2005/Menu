# 📡 API Documentation

## Base URL

```
Development: http://localhost:5000/api
Production: https://api.yourdomain.com/api
```

## Authentication

Most admin endpoints require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <token>
```

Tokens are obtained via the `/api/auth/login` endpoint and expire after 7 days (configurable).

---

## Authentication Endpoints

### Register Admin

**POST** `/api/auth/register`

Register a new admin user (for initial setup only).

**Request Body:**
```json
{
  "username": "admin",
  "email": "admin@cafe.com",
  "password": "securepassword123"
}
```

**Response:** `201 Created`
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "admin",
    "email": "admin@cafe.com",
    "role": "admin"
  }
}
```

**Validation:**
- Username: min 3 characters
- Email: valid email format
- Password: min 6 characters

---

### Login

**POST** `/api/auth/login`

Authenticate and receive JWT token.

**Request Body:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response:** `200 OK`
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "admin",
    "email": "admin@cafe.com",
    "role": "admin"
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid credentials
- `400 Bad Request`: Validation errors

---

### Get Current User

**GET** `/api/auth/me`

Get current authenticated user information.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "id": "507f1f77bcf86cd799439011",
  "username": "admin",
  "email": "admin@cafe.com",
  "role": "admin"
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid or missing token

---

## Product Endpoints

### Get All Products

**GET** `/api/products`

Get all available products. Public endpoint.

**Query Parameters:**
- `category` (optional): Filter by category (`drinks`, `cakes`, `tea`, `food`, `desserts`)
- `available` (optional): Filter by availability (`true`/`false`)

**Example:**
```
GET /api/products?category=drinks&available=true
```

**Response:** `200 OK`
```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Espresso",
    "description": "Rich and bold Italian espresso shot",
    "category": "drinks",
    "price": 3.50,
    "imageUrl": "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400",
    "isAvailable": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

---

### Get Product by ID

**GET** `/api/products/:id`

Get a specific product by ID. Public endpoint.

**Response:** `200 OK`
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": "Espresso",
  "description": "Rich and bold Italian espresso shot",
  "category": "drinks",
  "price": 3.50,
  "imageUrl": "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400",
  "isAvailable": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `404 Not Found`: Product not found

---

### Create Product

**POST** `/api/products`

Create a new product. Admin only.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "name": "New Coffee",
  "description": "Delicious new coffee blend",
  "category": "drinks",
  "price": 4.50,
  "imageUrl": "https://example.com/image.jpg",
  "isAvailable": true
}
```

**Response:** `201 Created`
```json
{
  "_id": "507f1f77bcf86cd799439012",
  "name": "New Coffee",
  "description": "Delicious new coffee blend",
  "category": "drinks",
  "price": 4.50,
  "imageUrl": "https://example.com/image.jpg",
  "isAvailable": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Validation:**
- `name`: Required, string
- `description`: Required, string
- `category`: Required, one of: `drinks`, `cakes`, `tea`, `food`, `desserts`
- `price`: Required, number >= 0
- `imageUrl`: Optional, string
- `isAvailable`: Optional, boolean (default: true)

---

### Update Product

**PUT** `/api/products/:id`

Update an existing product. Admin only.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "name": "Updated Coffee",
  "price": 5.00,
  "isAvailable": false
}
```

**Response:** `200 OK`
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": "Updated Coffee",
  "description": "Rich and bold Italian espresso shot",
  "category": "drinks",
  "price": 5.00,
  "imageUrl": "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400",
  "isAvailable": false,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T01:00:00.000Z"
}
```

**Error Responses:**
- `404 Not Found`: Product not found

---

### Delete Product

**DELETE** `/api/products/:id`

Delete a product. Admin only.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "message": "Product deleted successfully"
}
```

**Error Responses:**
- `404 Not Found`: Product not found

---

## Order Endpoints

### Get All Orders

**GET** `/api/orders`

Get all orders. Admin only. By default, excludes closed orders.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `status` (optional): Filter by status (`pending`, `preparing`, `served`, `closed`)
- `tableId` (optional): Filter by table ID

**Example:**
```
GET /api/orders?status=pending
```

**Response:** `200 OK`
```json
[
  {
    "_id": "507f1f77bcf86cd799439013",
    "tableId": {
      "_id": "507f1f77bcf86cd799439014",
      "tableNumber": 1,
      "qrCode": "table-1"
    },
    "tableNumber": 1,
    "items": [
      {
        "productId": "507f1f77bcf86cd799439011",
        "productName": "Espresso",
        "quantity": 2,
        "price": 3.50,
        "subtotal": 7.00
      }
    ],
    "totalAmount": 7.00,
    "status": "pending",
    "notes": null,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

---

### Get Orders by Table

**GET** `/api/orders/table/:tableId`

Get all active orders for a specific table. Public endpoint.

**Response:** `200 OK`
```json
[
  {
    "_id": "507f1f77bcf86cd799439013",
    "tableId": {
      "_id": "507f1f77bcf86cd799439014",
      "tableNumber": 1
    },
    "tableNumber": 1,
    "items": [
      {
        "productId": "507f1f77bcf86cd799439011",
        "productName": "Espresso",
        "quantity": 2,
        "price": 3.50,
        "subtotal": 7.00
      }
    ],
    "totalAmount": 7.00,
    "status": "pending",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

---

### Get Order by ID

**GET** `/api/orders/:id`

Get a specific order by ID. Admin only.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "_id": "507f1f77bcf86cd799439013",
  "tableId": {
    "_id": "507f1f77bcf86cd799439014",
    "tableNumber": 1,
    "qrCode": "table-1"
  },
  "tableNumber": 1,
  "items": [
    {
      "productId": {
        "_id": "507f1f77bcf86cd799439011",
        "name": "Espresso",
        "description": "Rich and bold Italian espresso shot",
        "imageUrl": "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400"
      },
      "productName": "Espresso",
      "quantity": 2,
      "price": 3.50,
      "subtotal": 7.00
    }
  ],
  "totalAmount": 7.00,
  "status": "pending",
  "notes": null,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `404 Not Found`: Order not found

---

### Create Order

**POST** `/api/orders`

Create a new order. Public endpoint.

**Request Body:**
```json
{
  "tableId": "507f1f77bcf86cd799439014",
  "items": [
    {
      "productId": "507f1f77bcf86cd799439011",
      "quantity": 2
    },
    {
      "productId": "507f1f77bcf86cd799439012",
      "quantity": 1
    }
  ],
  "notes": "Extra hot please"
}
```

**Response:** `201 Created`
```json
{
  "_id": "507f1f77bcf86cd799439013",
  "tableId": {
    "_id": "507f1f77bcf86cd799439014",
    "tableNumber": 1
  },
  "tableNumber": 1,
  "items": [
    {
      "productId": "507f1f77bcf86cd799439011",
      "productName": "Espresso",
      "quantity": 2,
      "price": 3.50,
      "subtotal": 7.00
    },
    {
      "productId": "507f1f77bcf86cd799439012",
      "productName": "Cappuccino",
      "quantity": 1,
      "price": 4.50,
      "subtotal": 4.50
    }
  ],
  "totalAmount": 11.50,
  "status": "pending",
  "notes": "Extra hot please",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Validation:**
- `tableId`: Required, valid table ID
- `items`: Required, array with at least one item
- `items[].productId`: Required, valid product ID
- `items[].quantity`: Required, integer >= 1
- `notes`: Optional, string (max 500 characters)

**Error Responses:**
- `404 Not Found`: Table or product not found
- `400 Bad Request`: Product not available or validation error

---

### Update Order Status

**PATCH** `/api/orders/:id/status`

Update order status. Admin only.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "status": "preparing"
}
```

**Response:** `200 OK`
```json
{
  "_id": "507f1f77bcf86cd799439013",
  "tableId": {
    "_id": "507f1f77bcf86cd799439014",
    "tableNumber": 1,
    "qrCode": "table-1"
  },
  "tableNumber": 1,
  "items": [...],
  "totalAmount": 11.50,
  "status": "preparing",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T01:00:00.000Z"
}
```

**Validation:**
- `status`: Required, one of: `pending`, `preparing`, `served`, `closed`

**Error Responses:**
- `404 Not Found`: Order not found
- `400 Bad Request`: Invalid status

---

### Close Order

**DELETE** `/api/orders/:id`

Close an order (sets status to 'closed'). Admin only.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "message": "Order closed successfully",
  "order": {
    "_id": "507f1f77bcf86cd799439013",
    "status": "closed",
    ...
  }
}
```

**Error Responses:**
- `404 Not Found`: Order not found

---

## Table Endpoints

### Get All Tables

**GET** `/api/tables`

Get all tables. Public endpoint.

**Response:** `200 OK`
```json
[
  {
    "_id": "507f1f77bcf86cd799439014",
    "tableNumber": 1,
    "qrCode": "table-1",
    "isActive": true,
    "capacity": 4,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

---

### Get Table by ID

**GET** `/api/tables/:id`

Get a specific table by ID. Public endpoint.

**Response:** `200 OK`
```json
{
  "_id": "507f1f77bcf86cd799439014",
  "tableNumber": 1,
  "qrCode": "table-1",
  "isActive": true,
  "capacity": 4,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `404 Not Found`: Table not found

---

### Get Table by QR Code

**GET** `/api/tables/qr/:qrCode`

Get a table by its QR code string. Public endpoint.

**Example:**
```
GET /api/tables/qr/table-1
```

**Response:** `200 OK`
```json
{
  "_id": "507f1f77bcf86cd799439014",
  "tableNumber": 1,
  "qrCode": "table-1",
  "isActive": true,
  "capacity": 4,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `404 Not Found`: Table not found

---

### Create Table

**POST** `/api/tables`

Create a new table. Admin only.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "tableNumber": 11,
  "qrCode": "table-11",
  "capacity": 4,
  "isActive": true
}
```

**Response:** `201 Created`
```json
{
  "_id": "507f1f77bcf86cd799439015",
  "tableNumber": 11,
  "qrCode": "table-11",
  "isActive": true,
  "capacity": 4,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Validation:**
- `tableNumber`: Required, integer >= 1, unique
- `qrCode`: Required, string, unique
- `capacity`: Required, integer between 1-20
- `isActive`: Optional, boolean (default: true)

---

### Update Table

**PUT** `/api/tables/:id`

Update an existing table. Admin only.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "isActive": false,
  "capacity": 6
}
```

**Response:** `200 OK`
```json
{
  "_id": "507f1f77bcf86cd799439014",
  "tableNumber": 1,
  "qrCode": "table-1",
  "isActive": false,
  "capacity": 6,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T01:00:00.000Z"
}
```

**Error Responses:**
- `404 Not Found`: Table not found

---

### Delete Table

**DELETE** `/api/tables/:id`

Delete a table. Admin only.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "message": "Table deleted successfully"
}
```

**Error Responses:**
- `404 Not Found`: Table not found

---

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "message": "Validation error",
  "errors": [
    {
      "msg": "Table ID required",
      "param": "tableId",
      "location": "body"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "message": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "message": "Admin access required"
}
```

### 404 Not Found
```json
{
  "message": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "message": "Internal server error"
}
```

In development mode, the error response may include a `stack` field with the error stack trace.

---

## Rate Limiting

Currently, there is no rate limiting implemented. For production, consider implementing:
- Express rate-limiter middleware
- Per-IP rate limits
- Per-user rate limits for authenticated endpoints

---

## Pagination

Currently, all list endpoints return all results. For production with large datasets, consider implementing pagination:

```
GET /api/products?page=1&limit=20
```

Response:
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "pages": 5
  }
}
```

---

## Webhooks (Future)

For future integrations, consider adding webhook support:

```
POST /api/webhooks/orders
```

This would allow external systems to be notified when orders are created or updated.

