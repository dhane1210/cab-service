# Cab Service frontend

Start the Cab Service backend with its Docker Compose setup, then start this frontend with Node 22.

```sh
npm ci
npm run dev
```

Open http://localhost:5176. Vite forwards API requests to port 8080. If the backend uses a different port, copy `.env.example` to `.env.local` and set `BACKEND_URL`. The backend branch must include `GET /customer/available-drivers`.

Add a browser-restricted Google Maps key to `VITE_GOOGLE_MAPS_API_KEY` in `.env.local` for directions and map markers. Rotate the former bundled key if it is active. Manual trip entry and text tracking work without a key.

Sign up as a customer and request a ride. Sign in as the backend demo admin to accept it, then as the demo driver to verify and share location. Use separate browser profiles to keep the three sessions active. Return to My Bookings as the customer to follow the trip, finalize it, and download the invoice.
