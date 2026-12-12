# QR café menu and ordering

A restaurant can publish a menu under its own slug, associate QR codes with tables and manage incoming orders. The customer interface and staff dashboard run in Next.js. An Express API stores restaurant, product, table, order and session records in MongoDB.

## Follow an order

| User | Entry point | Task |
| --- | --- | --- |
| Customer | `/menu/[slug]` | Browse the restaurant's products and submit a cart |
| Restaurant staff | `/admin/login` | Open the dashboard to manage orders, products and tables |
| Platform administrator | `/super-admin` | Manage restaurants across the installation |

## Local setup

Use Node.js 20 or newer and MongoDB Atlas or a local MongoDB replica set. The API defaults to port `5000` and the frontend to `3000`. Copy `backend/.env.example` to `backend/.env`, set the MongoDB URI, and generate a random JWT secret of at least 32 characters. Use an empty database for a first install. The server rejects pre-tenant records and MongoDB standalone instances before accepting traffic.

From the repository root:

```sh
npm ci
npm run dev
```

For a production build, run `npm run build` followed by `npm start` from the root. These commands start both web and API processes in the foreground. Keep the process running or use a service manager on the host. On an HTTPS deployment set `NODE_ENV=production` for the API and set `FRONTEND_URL` to the deployed browser origin. Check `http://localhost:3000/api/health` for database readiness.

The browser calls relative `/api` URLs. Next.js forwards those requests to `http://127.0.0.1:5000` by default. Set `BACKEND_URL` in `frontend/.env.local` if Express uses another origin. Set the backend's `FRONTEND_URL` to the origin users open in their browser. To create a platform administrator, supply `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_USERNAME` and `SUPER_ADMIN_PASSWORD` and run `npm run seed` inside `backend/`.

## Source and documentation

[Environment validation](backend/src/config/env.ts) · [API routes](backend/src/routes) · [Customer menu](frontend/components/menu) · [Architecture](ARCHITECTURE.md)

## License

This project is proprietary software. All rights reserved.

## Restaurant dashboard and AI insights

Owners and managers can open Analytics in the restaurant dashboard to see order counts, registered order totals, daily trends, and popular products over 7 or 30 calendar days in Asia/Tehran. Totals include all order states and do not represent payment collected. Waiters can view the live order queue, manage bookings and release occupied tables. Order status changes are restricted to owners and managers. Owners and managers can manage the order queue, products, menu appearance and reports.

To enable AI insights, set `OPENAI_API_KEY` in the backend environment. Optionally set `OPENAI_MODEL` (defaults to `gpt-4.1-mini`). When an owner or manager requests an insight, the server sends aggregate order statistics and top product names to OpenAI. For a chat request, it also sends the question and up to six recent messages. The reports and on-screen summaries work without an API key.

Owners, managers and waiters can book a table for a time range and mark guests as present. Check-in creates a QR ordering session, and orders from that session are linked to the reservation. Releasing the table ends the session and moves the reservation into history. The booking form and dashboard use Tehran time.

### Counter orders and AI credits

Opening a menu without a table session supports counter pickup. The customer sees an order number after confirmation and uses it at pickup. QR orders with a valid table session continue to appear under their table. Both flows use the same tenant-scoped staff queue. A browser session token limits access to customer order tracking.

Use the platform administrator's `/super-admin` page to open **AI credits** for each restaurant, turn customer chat and analytics on or off independently, and add credits manually. New restaurants start with both features off and a zero balance. Provider keys stay on the server. A customer AI reply costs 1 credit, and a dashboard AI request costs 3 credits. Concurrent requests debit the shared restaurant balance atomically and an unsuccessful provider response returns the reserved credits. The ledger records top-ups, debits and refunds; credits are application usage units and are not a payment integration. Public customer AI has per-IP and per-restaurant rate limits and uses the local menu guide when it is unavailable.

Daily totals, closed-order amounts, item quantities, channel mix and the busiest order hours all come from stored orders. The comparison uses the matching elapsed time in the previous period. These reports do not imply payment collection, costs or profit.

### Private platform console

Platform administrators sign in at `/super-admin/login`. The tenant login at `/admin/login` is for owners, managers and waiters. Both consoles can be used in the same browser, with separate cookies and refresh sessions. The platform routes and API require the `super_admin` role. On an existing deployment, platform administrators should sign in again through the new route. Create the platform administrator with the existing backend seed command and `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_USERNAME` and `SUPER_ADMIN_PASSWORD`.

Open a restaurant in the central directory to inspect its menu, enable or suspend it, and manage its AI settings and credit history. Each restaurant can use the platform `OPENAI_API_KEY` or its own OpenAI key. To enable per-restaurant keys, set a stable `AI_KEY_ENCRYPTION_KEY` on the backend (32 random bytes encoded as 64 hex characters, for example `openssl rand -hex 32`). Keep this secret across deployments. The console supports setting, replacing and removing an individual key. Stored keys are encrypted, never returned by the API, and become effective on new requests. Removing a restaurant key returns it to the platform key when one is configured. Provider balances and platform credits are tracked separately.
