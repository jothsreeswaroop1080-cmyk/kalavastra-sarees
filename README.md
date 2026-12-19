# KalaVastra — Premium Saree E-Commerce Platform (MERN Stack)

A complete, client-ready MERN stack e-commerce platform built for a single-brand Indian heritage saree house, strictly adhering to the uploaded *Premium Saree E-commerce Website – Project Proposal & Functional Scope* and the Free-Tier / Cash on Delivery demonstration requirements.

---

## Tech Stack
- **Frontend**: React 18, Vite, JavaScript, React Router v6, Axios, Context API, Recharts, Lucide Icons, Modular Vanilla CSS Design System (`Cormorant Garamond` + `Plus Jakarta Sans`).
- **Backend**: Node.js, Express.js, REST API, JWT authentication, bcryptjs (12 rounds), Mongoose ODM, Helmet, express-rate-limit, express-validator, Multer.
- **Database**: MongoDB 7 Community Edition locally (drop-in compatible with MongoDB Atlas M0 Free Tier via `MONGO_URI`).

---

## Demo Credentials (Pre-Seeded in MongoDB)

| Role | Portal URL | Email | Password |
|---|---|---|---|
| **Customer** | `/login` | `ananya@example.com` | `Customer@123` |
| **Admin** | `/admin/login` | `admin@kalavastra.in` | `Admin@123` |
| **Product Uploader** | `/uploader/login` | `uploader@kalavastra.in` | `Uploader@123` |

### Sample Promo Codes
- `HERITAGE10` — 10% off (up to ₹2,500) on orders ₹3,500+
- `FESTIVE500` — Flat ₹500 off on orders ₹2,500+

### Sample Tracking Number
- Order Number: `KV-261214-E5F6` (Contact: `ananya@example.com` or `4556`)

---

## Local Development Setup (Zero Paid Services Required)

### 1. Start MongoDB
```bash
docker run -d --name kalavastra-mongo -p 27017:27017 -v kalavastra_mongo_data:/data/db mongo:7
```
*(Or point `backend/.env` `MONGO_URI` to a MongoDB Atlas M0 Free Tier cluster.)*

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed   # Populates categories, sarees, users, COD orders, coupons, reviews, and approval queue
npm start      # Runs API at http://localhost:5000
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev    # Runs Vite storefront at http://localhost:5173
```

---

## Free-Tier Deployment Guide & Documented Limitations

| Service | Free-Tier Usage | Known Limitations |
|---|---|---|
| **MongoDB Atlas M0** | Paste Atlas SRV URI into `MONGO_URI` | 512 MB storage, shared RAM, max 500 concurrent connections |
| **Render Web Service** | Root dir: `backend`, Build: `npm install`, Start: `npm start` | Free tier sleeps after 15 mins inactivity (~30–50s cold start); local disk `/uploads` is ephemeral on restart |
| **Vercel Hobby** | Root dir: `frontend`, Build: `npm run build`, Output: `dist`, Set `VITE_API_URL` to Render `/api` URL | Hobby plan non-commercial terms; bandwidth limits |
| **Cloudinary Free Tier** | Optional image persistence via env vars | Local `/uploads/products` works offline/locally with zero accounts; enable Cloudinary before deploying on ephemeral free hosts |
| **WhatsApp (`wa.me`)** | Click-to-chat floating button, product enquiry, order enquiry | Manual customer-initiated chat; paid WhatsApp Cloud API automated transactional push notifications are excluded in free-tier mode |
| **Online Payments** | **Excluded by requirement** | Strictly Cash on Delivery (COD) only; Admin verifies & marks COD payment as `Collected` |
| **Courier Tracking** | Manual courier name, tracking number & milestone updates by Admin | Live third-party courier API telemetry is excluded unless separately integrated |
| **Password Reset** | Local/demo token generator in dev mode | No paid email API required; connect free SMTP if deploying publicly |
