# QR café menu and ordering

A restaurant can publish a menu under its own slug, associate QR codes with tables and manage incoming orders. The customer interface and staff dashboard run in Next.js. An Express API stores restaurant, product, table, order and session records in MongoDB.

## Follow an order

| User | Entry point | Task |
| --- | --- | --- |
| Customer | `/menu/[slug]` | Browse the restaurant's products and submit a cart |
| Restaurant staff | `/admin/login` | Open the dashboard to manage orders, products and tables |
| Platform administrator | `/super-admin` | Manage restaurants across the installation |

## Local setup

Use a fresh MongoDB database. The server checks for legacy records without a restaurant identifier at startup. In `backend/.env`, set `MONGODB_URI`, `FRONTEND_URL` (for example `http://localhost:3000`) and a random `JWT_SECRET` of at least 32 characters. The API defaults to port `5000`.

From the repository root:

```sh
npm run install:all
```

Run `npm run dev` from the root to start both processes. Check `http://localhost:3000/api/health` for database readiness. Use a MongoDB replica set or Atlas for order placement and restaurant creation, which use transactions.

The browser calls relative `/api` URLs. Next.js forwards those requests to `http://127.0.0.1:5000` by default. Set `BACKEND_URL` in `frontend/.env.local` if Express uses another origin. Set the backend's `FRONTEND_URL` to the origin users open in their browser. To create a platform administrator, supply `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_USERNAME` and `SUPER_ADMIN_PASSWORD` and run `npm run seed` inside `backend/`.

## Source and documentation

[Environment validation](backend/src/config/env.ts) · [API routes](backend/src/routes) · [Customer menu](frontend/components/menu) · [Architecture](ARCHITECTURE.md)

## License

This project is proprietary software. All rights reserved.

## Restaurant dashboard and AI insights

Owners and managers can open Analytics in the restaurant dashboard to see order counts, registered order totals, daily trends, and popular products over 7 or 30 calendar days in Asia/Tehran. Totals include all order states and do not represent payment collected. Waiters can view the live order queue, manage bookings and release occupied tables. Order status changes are restricted to owners and managers. Owners and managers can manage the order queue, products, menu appearance and reports.

To enable AI insights, set `OPENAI_API_KEY` in the backend environment. Optionally set `OPENAI_MODEL` (defaults to `gpt-4.1-mini`). When an owner or manager requests an insight, the server sends aggregate order statistics and top product names to OpenAI. For a chat request, it also sends the question and up to six recent messages. The reports and on-screen summaries work without an API key.

Owners, managers and waiters can book a table for a time range and mark guests as present. Check-in creates a QR ordering session, and orders from that session are linked to the reservation. Releasing the table ends the session and moves the reservation into history. The booking form and dashboard use Tehran time.
