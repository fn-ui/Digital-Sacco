# SaccoFlow

Production SACCO operations system for members, savings, loan applications, approvals and repayments. Data is stored in MongoDB Atlas and write operations require an authenticated staff session.

## Setup

1. Create a MongoDB Atlas cluster and database user.
2. Copy `.env.example` to `.env.local` and set every value.
3. Allow network access from your hosting provider in Atlas.
4. Run `npm install`, then `npm run dev`.
5. Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`; the first administrator is created automatically.

## Production

Deploy to a Node.js-compatible host such as Vercel, Render, Railway or a container platform. Configure the same environment variables in the host. Use a strong unique `AUTH_SECRET`, enable Atlas backups, and restrict Atlas network access whenever the host provides stable outbound addresses.

Health checks are available at `/api/health`.
