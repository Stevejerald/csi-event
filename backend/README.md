# CSI TechFest Registration Portal - Backend

Backend API for CSI TechFest coding competition registration system.

## Tech Stack
- **Node.js** - Runtime environment
- **Express** - Web framework
- **MySQL** - Database (via phpMyAdmin)
- **CORS** - Cross-origin resource sharing

## Setup Instructions

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Database Setup
1. Open **phpMyAdmin** in your browser (usually `http://localhost/phpmyadmin`)
2. Create a new database named `csi_event`
3. Import the schema:
   - Click on the `csi_event` database
   - Go to the **SQL** tab
   - Copy and paste the contents of `schema.sql`
   - Click **Go** to execute

### 3. Environment Configuration
The `.env` file is already configured with default settings:
```
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=csi_event
```

**Note:** If your MySQL has a password, update `DB_PASSWORD` in the `.env` file.

### 4. Start the Server
```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000`

## API Endpoints

### POST /api/register
Create a new registration.

**Request Body:**
```json
{
  "fullName": "John Doe",
  "rollNumber": "CS2021001",
  "collegeName": "ABC Institute of Technology",
  "department": "Computer Science & Engineering",
  "collegeAddress": "123 Main Street, City, State - 123456",
  "whatsappNumber": "9876543210",
  "email": "john.doe@example.com",
  "csiMember": "yes"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "id": 1,
    "fullName": "John Doe",
    "email": "john.doe@example.com"
  }
}
```

**Error Responses:**
- `400` - Validation error (missing fields, invalid format)
- `409` - Duplicate email, roll number, or WhatsApp number
- `500` - Server error

### GET /api/registrations
Get all registrations (admin endpoint).

**Success Response (200):**
```json
{
  "success": true,
  "count": 10,
  "data": [...]
}
```

### GET /api/registrations/:id
Get a single registration by ID.

**Success Response (200):**
```json
{
  "success": true,
  "data": {...}
}
```

### GET /health
Health check endpoint.

**Success Response (200):**
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2026-01-21T10:30:00.000Z"
}
```

## Validation Rules

- **Full Name**: Required, minimum 3 characters
- **Roll Number**: Required, must be unique
- **College Name**: Required
- **Department**: Required, must be from predefined list
- **College Address**: Required
- **WhatsApp Number**: Required, must be valid 10-digit Indian mobile number (starts with 6-9), must be unique
- **Email**: Required, must be valid email format, must be unique
- **CSI Member**: Required, must be 'yes' or 'no'

## Database Schema

Table: `registrations`

| Column | Type | Constraints |
|--------|------|-------------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT |
| full_name | VARCHAR(255) | NOT NULL |
| roll_number | VARCHAR(100) | NOT NULL |
| college_name | VARCHAR(255) | NOT NULL |
| department | VARCHAR(255) | NOT NULL |
| college_address | TEXT | NOT NULL |
| whatsapp_number | VARCHAR(15) | NOT NULL |
| email | VARCHAR(255) | NOT NULL, UNIQUE |
| csi_member | ENUM('yes', 'no') | NOT NULL |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP |

## Project Structure
```
backend/
├── config/
│   └── database.js       # MySQL connection configuration
├── routes/
│   └── registration.js   # Registration API routes
├── .env                  # Environment variables
├── server.js            # Express server setup
├── schema.sql           # Database schema
└── package.json         # Dependencies and scripts
```

## Troubleshooting

### Database Connection Error
- Ensure MySQL is running
- Verify database credentials in `.env`
- Check if `csi_event` database exists

### CORS Error
- Ensure frontend is running on `http://localhost:5173`
- If using a different port, update CORS origin in `server.js`

### Port Already in Use
- Change `PORT` in `.env` file
- Update frontend API URL accordingly
