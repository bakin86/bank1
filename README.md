# Vault — Modern Banking App

A full-stack banking application built with React, Vite, TailwindCSS, Node.js, Express, Prisma, and MySQL.

## Tech Stack

| Layer      | Technology                                  |
|------------|---------------------------------------------|
| Frontend   | React 18, Vite, TailwindCSS, Axios          |
| Backend    | Node.js, Express 4, Nodemon                 |
| Auth       | JWT (jsonwebtoken), bcryptjs                |
| Database   | MySQL + Prisma ORM                          |

## Folder Structure

```
vault-banking/
├── backend/
│   ├── lib/
│   │   └── prisma.js          # Prisma client singleton
│   ├── middleware/
│   │   └── auth.js            # JWT authenticate + requireRole
│   ├── prisma/
│   │   └── schema.prisma      # MySQL schema
│   ├── routes/
│   │   ├── auth.js            # /api/auth (register, login, me)
│   │   ├── accounts.js        # /api/accounts
│   │   └── transactions.js    # /api/transactions (deposit, withdraw, transfer)
│   ├── .env
│   ├── nodemon.json
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout.jsx     # Sidebar + outlet
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Transactions.jsx
│   │   │   └── Transfer.jsx
│   │   ├── utils/
│   │   │   ├── api.js         # Axios instance with JWT interceptor
│   │   │   └── format.js      # Currency, date, mask helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
└── package.json               # Root: run both with concurrently
```

## Setup

### 1. MySQL database

Create a MySQL database:

```sql
CREATE DATABASE bankdb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Configure environment

Edit `backend/.env`:

```env
DATABASE_URL="mysql://YOUR_USER:YOUR_PASSWORD@localhost:3306/bankdb"
JWT_SECRET="change-this-to-a-long-random-secret"
JWT_EXPIRES_IN="7d"
PORT=3001
```

### 3. Install dependencies

```bash
# From root
npm run install:all
# Or manually:
cd backend && npm install
cd ../frontend && npm install
```

### 4. Push database schema

```bash
cd backend
npx prisma generate
npx prisma db push
```

### 5. Run development servers

```bash
# From root — runs both with concurrently
npm run dev

# Or separately:
cd backend  && npm run dev   # → http://localhost:3001
cd frontend && npm run dev   # → http://localhost:5173
```

## API Endpoints

### Auth
| Method | Path                | Auth | Description          |
|--------|---------------------|------|----------------------|
| POST   | /api/auth/register  | No   | Register + auto-login |
| POST   | /api/auth/login     | No   | Login, returns JWT   |
| GET    | /api/auth/me        | Yes  | Current user profile |

### Accounts
| Method | Path              | Auth | Description       |
|--------|-------------------|------|-------------------|
| GET    | /api/accounts     | Yes  | List user accounts|
| GET    | /api/accounts/:id | Yes  | Single account    |

### Transactions
| Method | Path                          | Auth | Description      |
|--------|-------------------------------|------|------------------|
| GET    | /api/transactions             | Yes  | Paginated history|
| POST   | /api/transactions/deposit     | Yes  | Deposit funds    |
| POST   | /api/transactions/withdraw    | Yes  | Withdraw funds   |
| POST   | /api/transactions/transfer    | Yes  | Transfer money   |

### JWT Usage

All protected routes require:
```
Authorization: Bearer <token>
```

The frontend Axios instance (`src/utils/api.js`) attaches this automatically from `localStorage`.
