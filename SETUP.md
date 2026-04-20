# VeriStream — Setup Guide

## Quick Start (Local)

```bash
npm install
node server.js
# Open http://localhost:3000        ← Student/client page
# Open http://localhost:3000/admin  ← Proctor/admin page
```

## Using with Ngrok

1. **Install ngrok**: https://ngrok.com/download

2. **Copy the env file:**
   ```bash
   cp .env.example .env
   ```

3. **Start ngrok:**
   ```bash
   ngrok http 3000
   ```
   Copy the URL it gives you, e.g. `https://abc123.ngrok-free.app`

4. **Paste it into your `.env`:**
   ```
   NEXT_PUBLIC_NGROK_URL=https://abc123.ngrok-free.app
   ```

5. **Start the server:**
   ```bash
   node server.js
   ```

6. **Share the ngrok URL** with students. They open:
   - **Student page**: `https://abc123.ngrok-free.app/room/session1`
   - **Proctor page**: `https://abc123.ngrok-free.app/admin/session1`
   - Or use the root pages: `/` and `/admin`

## Room-based sessions

You can run multiple exam sessions by using different room IDs:
- `/room/math101` + `/admin/math101`
- `/room/cs201` + `/admin/cs201`

Each room is completely isolated.

## ngrok Free Tier Note

Free ngrok URLs change every time you restart ngrok. Update `.env` with the new URL and restart the server.

For a permanent URL, use a paid ngrok plan or a VPS.

## Troubleshooting

**"Invalid host header" or 403 from ngrok** → Make sure NEXT_PUBLIC_NGROK_URL is set correctly in `.env`

**Video not connecting** → The app uses STUN/TURN servers automatically. On strict corporate firewalls you may need a dedicated TURN server.

**Students can't reach the server** → Confirm ngrok is running and the URL in `.env` matches the ngrok URL exactly (including `https://`).
