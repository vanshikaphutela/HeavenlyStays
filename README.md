# HeavenlyStays

## Backend

The backend requires MongoDB, a JWT secret, Gmail credentials for email, and
Cloudinary credentials for profile photo uploads. Copy `Backend/.env.example`
to `Backend/.env` and fill in those values. Use your personal Gmail address as
`GMAIL_USER` and a Google App Password as `GMAIL_APP_PASSWORD` (do not use your
regular Gmail password). Email is logged to the server console in development
when Gmail is not configured.

```sh
cd Backend
npm install
npm run dev
```

The server listens on port `5001` by default; set `PORT` in `Backend/.env` to
use a different port.

For local development, configure the frontend API origin with `Frontend/.env`:

```sh
VITE_API_URL=http://localhost:5001
```

In Vercel, use `Frontend` as the project root and leave `VITE_API_URL` unset.
The included `Frontend/vercel.json` forwards `/api/*` requests to the Render
backend on the same origin, avoiding browser cookie and cross-origin issues.

### API

All protected endpoints use `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/signup` | Create a guest/host account and email a 6-digit OTP |
| POST | `/api/auth/verify-otp` | Verify email and receive a session token |
| POST | `/api/auth/resend-otp` | Resend an email verification code |
| POST | `/api/auth/signin` | Sign in with email/password; sends a sign-in notice |
| GET | `/api/auth/me` | Get the current account |
| GET/PATCH | `/api/profile` | Read or edit name, phone, address, and guest/host role |
| POST | `/api/profile/photo` | Upload a `photo` multipart image to Cloudinary (5 MB max) |
| GET | `/api/properties` | Browse active listings; optional `?search=` |
| GET/POST | `/api/properties/mine` and `/api/properties` | List or create listings owned by the signed-in host |
| PATCH/DELETE | `/api/properties/:id` | Edit or unpublish an owned listing |
| POST/DELETE | `/api/properties/:id/images` | Upload up to 10 listing photos to Cloudinary or remove one by `publicId` |
| POST | `/api/properties/:id/bookings` | Book date range, guest count validated and overlap checked |
| GET | `/api/properties/:id/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD` | Check date availability and get a server-calculated quote |
| GET | `/api/properties/:id` | Property detail, host, and review summary |
| GET | `/api/properties/:id/reviews` | Read verified stay reviews |
| GET | `/api/bookings/mine` | View customer bookings |
| GET | `/api/bookings/host` | View bookings for host listings |
| PATCH | `/api/bookings/:id/respond` | Host accepts or declines a booking request |
| PATCH | `/api/bookings/:id/cancel` | Guest or host cancels an active booking |
| PATCH | `/api/bookings/:id/confirm-payment` | Host confirms offline payment and awards points |
| POST | `/api/bookings/:id/review` | Paid guest reviews a stay after checkout |
| GET | `/api/coupons/mine` | View guest coupon wallet and reward balance |

Passwords are hashed, OTPs are stored as hashes and expire after 10 minutes.
Bookings are confirmed immediately after the backend validates availability
and atomically reserves the selected dates. Overlapping date requests are
prevented and totals are calculated from the nightly rate, optional cleaning
fee, selected add-ons, and coupons. Payment processing is not included; guests
and hosts arrange payment outside the site. Hosts confirm offline payment in
their dashboard. Confirmed
payments award points equal to 10% of the booking total (1 point = ₹1). The
coupon wallet grants a 10% welcome coupon, 10% coupons at every 10 paid
bookings, and a ₹2,500 coupon every 25 paid bookings.

### Demo listings

From `Backend`, run `npm run seed:listings` to create or refresh 50 sample
properties in MongoDB. The command is repeat-safe and assigns them to a demo
host; each property includes three Unsplash image URLs and sample amenities,
add-ons, pricing, and ratings.
