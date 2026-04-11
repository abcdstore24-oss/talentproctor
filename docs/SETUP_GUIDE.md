# 🚀 TalentProctor - Setup & Installation Guide

## ✅ Phase 1 Complete - Project Foundation Ready!

This guide will help you set up and run the TalentProctor application on your local machine.

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

### Required Software:
1. **Node.js** (v18 or higher)
   - Download: https://nodejs.org/
   - Verify: `node --version`

2. **MySQL** (v8.0 or higher)
   - Download: https://dev.mysql.com/downloads/
   - Verify: `mysql --version`

3. **Git** (for version control)
   - Download: https://git-scm.com/
   - Verify: `git --version`

4. **Code Editor** (VS Code recommended)
   - Download: https://code.visualstudio.com/

---

## 🗂️ Project Structure

```
talentproctor/
├── backend/               # Node.js + Express API
│   ├── src/
│   │   ├── app.js
│   │   └── config/
│   │       └── database.js
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/              # React + Vite + Tailwind
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
│
└── database/
    └── talentproctor_schema.sql
```

---

## 🛠️ Step-by-Step Setup

### Step 1: Create Database

1. **Open MySQL Command Line or MySQL Workbench**

2. **Create the database:**
```sql
CREATE DATABASE talentproctor;
```

3. **Select the database:**
```sql
USE talentproctor;
```

4. **Import the schema:**
```sql
SOURCE /path/to/database_schema.sql;
```
Or copy-paste the SQL from `database_schema.sql` file.

5. **Verify tables were created:**
```sql
SHOW TABLES;
```
You should see: users, tests, questions, test_candidates, answers, monitoring_logs

---

### Step 2: Backend Setup

1. **Navigate to backend folder:**
```bash
cd backend
```

2. **Install dependencies:**
```bash
npm install
```
This will install all required packages (Express, MySQL, JWT, etc.)

3. **Configure environment variables:**
Open `backend/.env` file and update:
```env
DB_PASSWORD=your_mysql_password    # Change this to your MySQL password
```

4. **Test the setup:**
```bash
npm run dev
```

5. **You should see:**
```
╔════════════════════════════════════════════════════════╗
║          🎓 TalentProctor Backend Server              ║
╠════════════════════════════════════════════════════════╣
║  Status:      ✅ Server Running                        ║
║  Port:        🚀 5000                                  ║
║  Environment: 🌍 development                           ║
║  Database:    ✅ MySQL Connected                       ║
╠════════════════════════════════════════════════════════╣
║  API URL:     http://localhost:5000/api               ║
║  Health:      http://localhost:5000/api/health        ║
╚════════════════════════════════════════════════════════╝
```

6. **Test the API:**
Open browser and visit: http://localhost:5000/api/health

You should see:
```json
{
  "success": true,
  "message": "TalentProctor API is running",
  "timestamp": "2024-...",
  "environment": "development",
  "version": "1.0.0"
}
```

**✅ Backend is ready!**

---

### Step 3: Frontend Setup

1. **Open a NEW terminal window** (keep backend running)

2. **Navigate to frontend folder:**
```bash
cd frontend
```

3. **Install dependencies:**
```bash
npm install
```
This will install React, Vite, Tailwind, Axios, etc.

4. **Start the development server:**
```bash
npm run dev
```

5. **You should see:**
```
  VITE v5.0.8  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

6. **Open browser:**
The app should automatically open at: http://localhost:5173/

**✅ Frontend is ready!**

---

## 🎉 Verify Everything Works

### You should now see:

1. **Beautiful Welcome Page** with:
   - TalentProctor header
   - Green "Connected" indicator
   - API status showing "Backend API Connected Successfully!"
   - API information (environment, version, timestamp)
   - Development progress cards

2. **Console Logs** (in browser DevTools):
   - No errors
   - Successful API connection

3. **Backend Terminal**:
   - Server running on port 5000
   - Database connected

4. **Frontend Terminal**:
   - Vite server running on port 5173

---

## 🔧 Troubleshooting

### Problem: Backend won't start

**Error: "Database Connection Failed"**

✅ **Solution:**
1. Make sure MySQL server is running
2. Check MySQL credentials in `backend/.env`
3. Verify database exists: `SHOW DATABASES;`
4. Check MySQL port (default: 3306)

**Error: "Port 5000 already in use"**

✅ **Solution:**
1. Change port in `backend/.env`: `PORT=5001`
2. Update `frontend/vite.config.js` proxy target
3. Restart both servers

---

### Problem: Frontend shows "Disconnected"

**Red indicator, connection failed**

✅ **Solution:**
1. Make sure backend is running (check terminal)
2. Visit http://localhost:5000/api/health in browser
3. Check browser console for errors
4. Clear browser cache and refresh

---

### Problem: Dependencies won't install

**npm install fails**

✅ **Solution:**
1. Delete `node_modules` folder
2. Delete `package-lock.json`
3. Run `npm cache clean --force`
4. Run `npm install` again

---

## 📝 Quick Commands Reference

### Backend Commands:
```bash
cd backend
npm install          # Install dependencies
npm run dev          # Start development server
npm start            # Start production server
```

### Frontend Commands:
```bash
cd frontend
npm install          # Install dependencies
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
```

### Database Commands:
```sql
CREATE DATABASE talentproctor;
USE talentproctor;
SHOW TABLES;
DESCRIBE users;
SELECT * FROM users;
```

---

## 🎯 What's Next?

✅ **Phase 1 Complete** - Project setup done!

**Phase 2 (Next)**: Authentication System
- User registration
- User login
- JWT authentication
- Protected routes

To continue, let me know and I'll provide complete code for Phase 2!

---

## 📚 Useful Resources

### Documentation:
- React: https://react.dev
- Vite: https://vitejs.dev
- Tailwind CSS: https://tailwindcss.com
- Express: https://expressjs.com
- MySQL: https://dev.mysql.com/doc/

### Tools:
- API Testing: Postman (https://www.postman.com/)
- Database GUI: MySQL Workbench
- VS Code Extensions:
  - ESLint
  - Prettier
  - Tailwind CSS IntelliSense
  - ES7+ React/Redux snippets

---

## ✅ Checklist

Before moving to Phase 2, ensure:

- [ ] MySQL database created and schema imported
- [ ] Backend server running without errors
- [ ] Frontend server running without errors
- [ ] API health endpoint accessible
- [ ] Frontend shows "Connected" status
- [ ] No console errors in browser
- [ ] All dependencies installed successfully

---

## 🆘 Need Help?

If you encounter any issues:

1. Check the troubleshooting section above
2. Review error messages carefully
3. Verify all prerequisites are installed
4. Make sure all steps were followed in order
5. Ask for specific help with error messages

---

## 🎓 Learning Tip

**Understanding the Stack:**

```
Browser (Frontend)
    ↓ HTTP Request
Express Server (Backend)
    ↓ SQL Query
MySQL Database
    ↓ Data
Express Server
    ↓ JSON Response
Browser (Frontend)
```

This is the complete data flow you've just set up!

---

**Congratulations! 🎉**

You've successfully completed Phase 1 - Project Foundation!

The application is now running and ready for development.

**Ready to build authentication? Let me know!** 🚀
