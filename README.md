# Edutrack - Attendance Management System

This is a simple, modern, vanilla web application designed for Attendance Management.

## Technology Stack
- **Backend:** Node.js, Express.js, SQLite (Single SQLite File DB), bcryptjs, jsonwebtoken
- **Frontend:** Vanilla HTML, CSS (clean & modern with UI best practices), Vanilla Javascript (using `fetch`)

## File Structure
```
attendance-system/
├── backend/
│   ├── database.js     (SQLite configuration and tables)
│   ├── server.js       (Express APIs)
│   ├── package.json
│   └── attendance.db   (Auto-created SQLite database)
├── frontend/
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── api.js      (Fetch API wrapper & UI Toast)
│   │   ├── auth.js
│   │   ├── admin.js
│   │   ├── teacher.js
│   │   └── student.js
│   ├── pages/
│   │   ├── admin.html
│   │   ├── teacher.html
│   │   └── student.html
│   └── index.html      (Login Page)
└── README.md
```

## How to Install and Run

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed on your machine.

### 2. Install Backend Dependencies
Open your terminal and navigate to the `backend` folder inside this project, then run `npm install`:
```bash
cd backend
npm install
```

### 3. Start the Backend Server
Run the local server using node:
```bash
node server.js
```
You should see:
> `Connected to the SQLite database.`
> `Server is running on http://localhost:3000`

### 4. Open the Frontend
Since the frontend uses basic Vanilla JS and `fetch`, you don't need a dev server for the frontend. Simply open the `frontend/index.html` file in your browser using "Live Server" (VS Code extension) or directly double click the HTML file. Let's say you serve it over a local static server or direct file path.

**Default Login:**
The database creates an Admin account automatically for you.
- **Email:** `admin@admin.com`
- **Password:** `admin123`

### Next Steps:
1. Log in as **Admin**.
2. Go to **Manage Users**, create Teacher and Student accounts.
3. Go to **Manage Classes**, create a class and assign a Teacher.
4. Log out and log in as the newly created **Teacher**. Marking attendance is now available.
5. Log out and log in as the newly created **Student** to view the attendance percentage securely.
