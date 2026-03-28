# Todo+ (React + Node.js + GraphQL + Prisma)

Fullstack app with authentication (JWT) and personal task lists.

## Features
- Register / Login (JWT)
- Top bar: logged-in user email + logout
- Tasks per user (add / toggle / delete)
- Tags + filtering
- GraphQL API
- SQLite + Prisma

## Tech stack
- Frontend: React + TypeScript + Vite + Apollo Client
- Backend: Node.js + TypeScript + Apollo Server (GraphQL)
- DB: SQLite + Prisma
- Auth: JWT + bcrypt

## Run locally

### Backend
```bash
cd server
npm install
# create .env:
# DATABASE_URL="file:./dev.db"
# JWT_SECRET="your_secret"
npx prisma migrate dev
npm run dev

```

### Fronted 
``````
cd web
npm install
npm run dev

Frontend: http://localhost:5173

Backend: http://localhost:4000
``````


### Notes
````
- `.env` and `dev.db` are intentionally not committed to the repository.
- GraphQL endpoints that manage tasks require authentication (`Authorization: Bearer <token>`).
- For demo: create a new account and your tasks will be stored per user.
``````