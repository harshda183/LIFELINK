# Start LifeLink (3 steps)

Needs Node 18+ and MongoDB running (local, or put an Atlas URL in backend/.env).

1. Backend (terminal 1)
   cd backend && npm install && npm run seed && npm run dev
   Check http://localhost:5000/api/health shows "LifeLink API is running".

2. Frontend (terminal 2)
   cd frontend && npm install && npm run dev
   Open the address Vite prints (http://localhost:5173).

3. Log in (password for all: Password123)
   donor@lifelink.test, hospital@lifelink.test, admin@lifelink.test

If a page is empty it now shows the exact reason in red (server off, database off, etc.).
