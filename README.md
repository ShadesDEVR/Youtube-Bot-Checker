# ReplyPilot — YouTube Comment Manager

A dark creator dashboard for reviewing YouTube comments, configuring moderation preferences, drafting replies, and keeping an audit trail.

## Included
- Dashboard with channel connection status and comment overview
- Google OAuth connection flow using the official YouTube Data API
- Fetch recent channel comments and post replies
- Moderation actions (publish / hold / reject)
- Moderation preferences for profanity, hate, arguments, spam, and suspicious links
- Auto-reply settings UI and custom phrase/reply rules
- Saved important-comments list
- Deleted/moderated-comments audit view
- Responsive UI with persistent dark, white, green, blue, and red appearance presets

## Run locally
1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `server/.env.example` to `server/.env` and fill in Google OAuth credentials.
4. In Google Cloud Console, enable **YouTube Data API v3**, configure the OAuth consent screen, and create an OAuth 2.0 Web application client.
5. Add `http://localhost:3001/api/auth/google/callback` as an authorized redirect URI.
6. Run `npm run dev` and open `http://localhost:5173`.

The app requests YouTube read-only and comment-management scopes. A user authorizes access on Google's own consent screen; the website never asks for a Google password.

## Important implementation notes
- There are no seeded/sample comments. The dashboard starts empty and displays channel data only after a real Google OAuth connection.
- The server currently supports channel lookup, fetching recent channel comment threads, posting replies, and setting comment moderation status.
- Moderation preferences and reply rules are currently frontend settings only. They do not yet trigger automatic moderation or replies. An AI classifier, background polling/worker, durable settings database, and production audit database are required before unattended automation.
- YouTube's public Data API does not provide an endpoint to pin/unpin a comment. The app's Important comments area is an internal saved list, not a live YouTube pin.
- The Deleted comments area is currently an in-session audit view; durable moderation history still needs a database. It cannot retrieve comments deleted outside this app or restore removed comments.
- For production, replace the default in-memory Express session store with a persistent secure session store, encrypt OAuth tokens at rest, add CSRF/rate-limit protections, and persist user settings and moderation audit events in a database. Never commit real credentials or `.env` files.

## Scripts
- `npm run dev` — Vite frontend + Express API
- `npm run build` — production frontend build
- `npm start` — Express API server
