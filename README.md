
# Eventora

Eventora is an event management web application for browsing events and managing bookings. It includes a React frontend and an Express backend connected to a MySQL database.

## Features

- User registration and login
- Event browsing and event details
- Event booking
- User and admin dashboards
- Email/OTP support
- Payment status pages

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** MySQL with Sequelize
- **Authentication:** JSON Web Tokens (JWT) and bcrypt
- **Email:** Nodemailer

## Requirements

- Node.js and npm
- MySQL

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/kartikfyn123-code/kartik-demo.git
cd kartik-demo
```

### 2. Install dependencies

```bash
npm install
npm run install:all
```

### 3. Create the database

Create a MySQL database named `eventora`:

```sql
CREATE DATABASE eventora;
```

### 4. Configure environment variables

Copy the example file to create your local configuration:

```powershell
Copy-Item server\.env.example server\.env
```

Edit `server/.env` and set your MySQL credentials, JWT secret, and email credentials:

```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=eventora
DB_USER=root
DB_PASSWORD=your_mysql_password
JWT_SECRET=your_long_random_secret
EMAIL_USER=your_email
EMAIL_PASS=your_email_app_password
PORT=5000
```

Keep `server/.env` private. Do not commit credentials or secrets to GitHub.

### 5. Start the application

From the project root, run:

```bash
npm run dev
```

This starts the frontend and backend development servers. The frontend’s address will be shown in the terminal; the backend runs on port `5000` by default.

## Available Scripts

Run these from the project root:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the frontend and backend in development mode |
| `npm run dev:client` | Start the frontend only |
| `npm run dev:server` | Start the backend only |
| `npm run build` | Build the frontend |
| `npm run lint` | Run the frontend linter |

## API Routes

The backend provides these route groups:

- `/api/auth` — authentication
- `/api/events` — events
- `/api/bookings` — bookings

## Environment File

`server/.env.example` lists the environment variables needed by the backend. Create your own `server/.env` for local development; it is ignored by Git.