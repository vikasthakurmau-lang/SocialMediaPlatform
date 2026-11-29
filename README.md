# Connectly – Social Media Platform

A full-stack mini social media application built for Task 2.

## Technology
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js and Express.js
- Database: MySQL
- Authentication: Express sessions and bcrypt password hashing

## Features
- User registration and login
- User profile information and bio update API
- Create and delete text posts
- Like and unlike posts
- Add and view comments
- Follow and unfollow users
- Responsive feed layout

## Requirements
Install:
1. Node.js (LTS)
2. MySQL Server
3. Visual Studio Code (recommended)

## Setup

### 1. Open the project
Open the `SocialMediaPlatform` folder in VS Code.

### 2. Create the database
Open MySQL Workbench or MySQL command line and run all commands from:
`database/schema.sql`

This creates the database and required tables.

### 3. Configure environment variables
Copy `.env.example` and rename the copy to `.env`.
Set your own MySQL password in `DB_PASSWORD`.
Set a long random value for `SESSION_SECRET`.

Example:
```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=social_media_platform
SESSION_SECRET=use_a_long_random_secret_here
```

### 4. Install dependencies
Open the VS Code terminal in the project folder and run:
```bash
npm install
```

### 5. Start the server
For normal start:
```bash
npm start
```

For development auto-restart:
```bash
npm run dev
```

### 6. Open the application
Visit:
`http://localhost:3000`

Register two test accounts to try following, liking and commenting.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current session |
| GET | `/api/posts` | List posts |
| POST | `/api/posts` | Create post |
| DELETE | `/api/posts/:id` | Delete own post |
| POST | `/api/posts/:id/like` | Like/unlike |
| GET | `/api/posts/:id/comments` | List comments |
| POST | `/api/posts/:id/comments` | Add comment |
| GET | `/api/users/suggestions` | People to follow |
| POST | `/api/users/:id/follow` | Follow/unfollow |
| GET | `/api/users/profile/:username` | View profile data |
| PUT | `/api/users/profile` | Update own bio |

## Notes
- This is a learning/development project. The default Express memory session store is not suitable for production.
- Before deploying publicly, use HTTPS, a persistent session store, CSRF protection, rate limiting, input validation, secure cookie settings, and production secrets.
- Profile and bio APIs are included; a full profile editor UI and image uploads can be added as the next development step.
