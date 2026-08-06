# SaccoFlow

Production SACCO operations system with separate staff and customer portals. Data is stored in MongoDB Atlas and all access is authenticated, role-restricted and audit logged.

## Included

- Staff dashboard, member register, loan decisions, savings and repayment ledgers
- Management indicators and CSV reporting
- Staff roles for administrators, managers, tellers and auditors
- Linked customer accounts with private savings, loans, repayments and statements
- Customer loan applications routed to the bank-side approval queue
- Secure password hashing, signed HTTP-only sessions and sign-in rate limiting
- Server validation, unique member identifiers, database indexes and audit logs

## Setup

1. Create a MongoDB Atlas cluster and database user.
2. Copy `.env.example` to `.env.local` and set every value.
3. Allow network access from your hosting provider in Atlas.
4. Run `npm install`, then `npm run dev`.
5. Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`; the first administrator is created automatically.
6. Add members, then create customer portal access from **Staff > New staff user**, select **Customer / Member**, and link the correct member record.

## Production

Deploy to a Node.js-compatible host such as Vercel, Render, Railway or a container platform. Configure the same environment variables in the host. Use a strong unique `AUTH_SECRET`, enable Atlas backups, and restrict Atlas network access whenever the host provides stable outbound addresses.

Health checks are available at `/api/health`.
