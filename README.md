# Student Task Tracker

## Requirements

- Node.js 18 or newer
- Firebase project with Firestore enabled
- Firebase service account JSON encoded as base64

## Run the backend

1. Open a terminal in `backend/` and install dependencies:

   ```bash
   npm install
   ```

2. Create `backend/.env` using `backend/.env.example`. Set `FIREBASE_SERVICE_ACCOUNT_BASE64` to the base64 encoding of your Firebase service account JSON, and configure the port and frontend origin:

   ```env
   FIREBASE_SERVICE_ACCOUNT_BASE64=base64_encoded_service_account_json
   PORT=5000
   CLIENT_URL=http://localhost:5173
   ```

   Create a service account key in your Firebase project settings and encode its JSON as base64. Keep the decoded JSON out of source control.

3. Start the API:

   ```bash
   npm run dev
   ```

   The API runs at `http://localhost:5000`.

## Run the frontend

1. In another terminal, open `frontend/` and install dependencies:

   ```bash
   npm install
   ```

2. Optionally copy `.env.example` to `.env` and set the API URL. The default is `http://localhost:5000`:

   ```env
   VITE_API_URL=http://localhost:5000
   ```

3. Start Vite:

   ```bash
   npm run dev
   ```

   Open the URL printed by Vite (usually `http://localhost:5173`).
