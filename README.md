# Spendly Backend

Production-grade Node.js backend for Spendly expense tracker application.

## Tech Stack

- Node.js + Express.js
- MongoDB + Mongoose ODM
- JWT authentication
- Google OAuth 2.0
- Clean layered architecture

## Setup Instructions

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- Google Cloud Console project with OAuth credentials

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/spendly
JWT_SECRET=your_secure_random_string
JWT_EXPIRE=7d
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

### 3. Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials:
   - Application type: Web application
   - Authorized redirect URIs: Add your app's redirect URI
5. Copy Client ID and Client Secret to `.env`

### 4. Run the Server

Development mode with auto-reload:
```bash
npm run dev
```

Production mode:
```bash
npm start
```

Server will run on `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/v1/auth/google` - Google Sign-In
- `POST /api/v1/auth/complete-onboarding` - Complete user profile

### Users
- `GET /api/v1/users/profile` - Get user profile
- `PUT /api/v1/users/profile` - Update profile
- `DELETE /api/v1/users/account` - Delete account

### Groups
- `POST /api/v1/groups` - Create group
- `POST /api/v1/groups/join` - Join group
- `GET /api/v1/groups` - Get all groups
- `GET /api/v1/groups/:id` - Get group details
- `PUT /api/v1/groups/:id` - Update group
- `DELETE /api/v1/groups/:id` - Delete group

### Collections
- `POST /api/v1/collections` - Create collection
- `GET /api/v1/collections` - Get collections
- `PUT /api/v1/collections/:id` - Update collection
- `DELETE /api/v1/collections/:id` - Delete collection

### Expenses
- `POST /api/v1/expenses` - Create expense
- `GET /api/v1/expenses` - Get expenses (with filters)
- `GET /api/v1/expenses/analytics` - Get analytics
- `PUT /api/v1/expenses/:id` - Update expense
- `DELETE /api/v1/expenses/:id` - Delete expense

## Project Structure

```
src/
├── config/         # Database & auth configuration
├── models/         # Mongoose schemas
├── controllers/    # Route handlers
├── routes/         # API route definitions
├── middlewares/    # Auth, validation, error handling
├── services/       # Business logic
└── utils/          # Helper functions
```

## Security Features

- Helmet.js for HTTP headers
- CORS protection
- Rate limiting
- MongoDB injection prevention
- JWT token validation
- Input sanitization

## Testing

Health check:
```bash
curl http://localhost:5000/health
```
