# TalentProctor - Development Roadmap
## Complete Step-by-Step Implementation Guide

---

## 📋 OVERVIEW

This roadmap breaks down the TalentProctor project into **10 major phases** with clear deliverables, timelines, and success criteria for each phase.

**Estimated Total Timeline**: 6-8 weeks (working 4-6 hours/day)

---

## 🎯 PHASE 1: PROJECT SETUP & FOUNDATION
**Duration**: 2-3 days  
**Goal**: Set up development environment and basic project structure

### Tasks:

#### 1.1 Environment Setup
- [ ] Install Node.js (v18+), MySQL (8.0+), VS Code
- [ ] Install Git and configure version control
- [ ] Create project root directory structure
- [ ] Initialize Git repository

#### 1.2 Backend Setup
- [ ] Initialize Node.js project: `npm init`
- [ ] Install core dependencies:
  ```bash
  npm install express mysql2 bcryptjs jsonwebtoken
  npm install dotenv cors helmet express-validator
  npm install multer socket.io
  npm install --save-dev nodemon
  ```
- [ ] Create folder structure (as per documentation)
- [ ] Configure `package.json` scripts
- [ ] Create `.env.example` and `.env` files
- [ ] Set up basic Express server (`server.js`)
- [ ] Test server: `npm run dev` → Server should run on port 5000

#### 1.3 Database Setup
- [ ] Install MySQL Server
- [ ] Create database: `talentproctor`
- [ ] Run schema SQL file to create all tables
- [ ] Test database connection from Node.js
- [ ] Insert sample admin user

#### 1.4 Frontend Setup
- [ ] Create Vite + React project:
  ```bash
  npm create vite@latest frontend -- --template react
  ```
- [ ] Install dependencies:
  ```bash
  npm install react-router-dom axios
  npm install -D tailwindcss postcss autoprefixer
  npx tailwindcss init -p
  ```
- [ ] Configure Tailwind CSS
- [ ] Create folder structure (as per documentation)
- [ ] Set up basic routing
- [ ] Test frontend: `npm run dev` → Should open on port 5173

#### 1.5 Integration Test
- [ ] Configure CORS in backend for frontend URL
- [ ] Create test API endpoint: `GET /api/health`
- [ ] Call from frontend and display response
- [ ] Verify frontend ↔ backend communication

### Deliverables:
✅ Working development environment  
✅ Backend server running on port 5000  
✅ Frontend app running on port 5173  
✅ Database connected and tables created  
✅ Basic API communication working  

---

## 🔐 PHASE 2: AUTHENTICATION SYSTEM
**Duration**: 3-4 days  
**Goal**: Complete user authentication with JWT

### Tasks:

#### 2.1 Backend Authentication
- [ ] Create User model (`models/User.js`)
- [ ] Create Auth service (`services/authService.js`)
  - Password hashing (bcryptjs)
  - JWT token generation
  - Token verification
- [ ] Create Auth controller (`controllers/authController.js`)
  - Register endpoint
  - Login endpoint
  - Token refresh endpoint
- [ ] Create Auth routes (`routes/authRoutes.js`)
- [ ] Create Auth middleware (`middleware/authMiddleware.js`)
  - Verify JWT token
  - Attach user to request
- [ ] Create Role middleware (`middleware/roleMiddleware.js`)
  - Check user roles (admin/recruiter/candidate)
- [ ] Create validation schemas (`validators/authValidator.js`)

#### 2.2 Frontend Authentication
- [ ] Create Auth context (`context/AuthContext.jsx`)
- [ ] Create Auth API service (`api/authApi.js`)
- [ ] Create Login page (`pages/auth/Login.jsx`)
- [ ] Create Register page (`pages/auth/Register.jsx`)
- [ ] Create ProtectedRoute component
- [ ] Implement token storage (localStorage)
- [ ] Add axios interceptors for auth headers
- [ ] Add auto-logout on token expiry

#### 2.3 UI Components
- [ ] Create reusable Input component
- [ ] Create reusable Button component
- [ ] Create Alert/Toast component
- [ ] Style login/register forms professionally

#### 2.4 Testing
- [ ] Test user registration
- [ ] Test user login
- [ ] Test JWT token generation
- [ ] Test protected routes
- [ ] Test role-based access

### Deliverables:
✅ Complete registration flow  
✅ Complete login flow  
✅ JWT authentication working  
✅ Protected routes implemented  
✅ Role-based access control  

---

## 👨‍💼 PHASE 3: ADMIN DASHBOARD
**Duration**: 2-3 days  
**Goal**: Basic admin functionality to manage users

### Tasks:

#### 3.1 Backend
- [ ] Create User controller endpoints:
  - GET `/api/users` - List all users
  - GET `/api/users/:id` - Get user details
  - PUT `/api/users/:id` - Update user
  - DELETE `/api/users/:id` - Delete user
  - PATCH `/api/users/:id/status` - Activate/deactivate
- [ ] Add authorization checks (admin only)
- [ ] Create User model methods

#### 3.2 Frontend
- [ ] Create Admin Dashboard page
- [ ] Create Users table component
- [ ] Add search and filter functionality
- [ ] Add user status toggle
- [ ] Create user details modal
- [ ] Add pagination

#### 3.3 UI/UX
- [ ] Design clean admin sidebar
- [ ] Create statistics cards (total users, active tests, etc.)
- [ ] Make responsive for mobile

### Deliverables:
✅ Admin can view all users  
✅ Admin can activate/deactivate users  
✅ Clean, professional admin UI  

---

## 🎓 PHASE 4: RECRUITER DASHBOARD - TEST CREATION
**Duration**: 4-5 days  
**Goal**: Recruiters can create and manage tests

### Tasks:

#### 4.1 Backend - Test Management
- [ ] Create Test model (`models/Test.js`)
- [ ] Create Test service (`services/testService.js`)
- [ ] Create Test controller:
  - POST `/api/tests` - Create test
  - GET `/api/tests` - List recruiter's tests
  - GET `/api/tests/:id` - Get test details
  - PUT `/api/tests/:id` - Update test
  - DELETE `/api/tests/:id` - Delete test
  - PATCH `/api/tests/:id/status` - Change status
- [ ] Add test validation schemas
- [ ] Add authorization (recruiter only)

#### 4.2 Backend - Question Management
- [ ] Create Question model (`models/Question.js`)
- [ ] Create Question controller:
  - POST `/api/tests/:testId/questions` - Add question
  - GET `/api/tests/:testId/questions` - List questions
  - PUT `/api/questions/:id` - Update question
  - DELETE `/api/questions/:id` - Delete question
- [ ] Support MCQ and coding question types
- [ ] Add bulk question upload endpoint

#### 4.3 Frontend - Recruiter Dashboard
- [ ] Create Recruiter Dashboard page
- [ ] Display test cards (grid layout)
- [ ] Add "Create New Test" button
- [ ] Show test statistics

#### 4.4 Frontend - Create Test Flow
- [ ] Create multi-step form:
  - Step 1: Basic Info (title, description, duration)
  - Step 2: Proctoring Settings (webcam, location, etc.)
  - Step 3: Scheduling (start/end time)
- [ ] Create Test Scheduler component
- [ ] Add form validation
- [ ] Save as draft functionality

#### 4.5 Frontend - Add Questions
- [ ] Create "Add Questions" page
- [ ] Create MCQ form component
- [ ] Create Coding question form component
- [ ] Add question type switcher
- [ ] Show question preview
- [ ] Implement drag-and-drop reordering
- [ ] Add bulk CSV import option

#### 4.6 UI/UX
- [ ] Professional form designs
- [ ] Step indicators for multi-step forms
- [ ] Smooth transitions
- [ ] Responsive design

### Deliverables:
✅ Recruiter can create tests  
✅ Recruiter can add MCQ questions  
✅ Recruiter can add coding questions  
✅ Recruiter can schedule tests  
✅ Recruiter can configure proctoring settings  
✅ Professional, intuitive UI  

---

## 📊 PHASE 5: RECRUITER DASHBOARD - CANDIDATE MANAGEMENT
**Duration**: 2-3 days  
**Goal**: Manage candidates and test assignments

### Tasks:

#### 5.1 Backend
- [ ] Create TestCandidate model (`models/TestCandidate.js`)
- [ ] Create endpoints:
  - POST `/api/tests/:testId/candidates` - Assign candidates
  - GET `/api/tests/:testId/candidates` - List assigned candidates
  - DELETE `/api/tests/:testId/candidates/:candidateId` - Remove candidate
  - GET `/api/candidates` - Search candidates
- [ ] Add email invitation service (optional)

#### 5.2 Frontend
- [ ] Create "Manage Candidates" page
- [ ] Create candidate search/filter component
- [ ] Create "Assign Candidates" modal
- [ ] Show assigned candidates table
- [ ] Display invitation status
- [ ] Add email invitation trigger button

### Deliverables:
✅ Recruiter can assign candidates to tests  
✅ Recruiter can view assigned candidates  
✅ Recruiter can remove candidates  

---

## 🎯 PHASE 6: CANDIDATE DASHBOARD & PRE-EXAM CHECKS
**Duration**: 3-4 days  
**Goal**: Candidate can view tests and prepare for exam

### Tasks:

#### 6.1 Backend
- [ ] Create endpoints:
  - GET `/api/candidate/tests` - Get assigned tests
  - GET `/api/candidate/tests/:testId` - Get test details
  - POST `/api/candidate/tests/:testId/start` - Start test session

#### 6.2 Frontend - Candidate Dashboard
- [ ] Create Candidate Dashboard page
- [ ] Display available tests (cards)
- [ ] Show test status (upcoming, active, completed)
- [ ] Show countdown timer for upcoming tests
- [ ] Add "Join Test" button (only during test time)

#### 6.3 Frontend - Pre-Exam Checks Page
- [ ] Create permission check component:
  - Check webcam permission
  - Check microphone permission (optional)
  - Check location permission
  - Check browser compatibility
- [ ] Create webcam setup component:
  - Show live webcam feed
  - Let user test webcam
- [ ] Create location verification component:
  - Get GPS coordinates
  - Verify against test location settings
  - Show map (optional)
- [ ] Create second camera QR code component:
  - Generate unique QR code/link
  - Show instructions for mobile setup
- [ ] Create checklist UI with green checkmarks

#### 6.4 Second Camera Mobile Page
- [ ] Create separate mobile-friendly page
- [ ] Accept session token from QR/link
- [ ] Show webcam feed from mobile
- [ ] Stream video via Socket.IO or store snapshots

### Deliverables:
✅ Candidate dashboard showing tests  
✅ Permission checks working  
✅ Webcam setup functional  
✅ Location verification working  
✅ Second camera QR/link generation  
✅ Professional, user-friendly UI  

---

## 📝 PHASE 7: EXAM INTERFACE
**Duration**: 4-5 days  
**Goal**: Complete exam-taking experience

### Tasks:

#### 7.1 Backend
- [ ] Create Answer model (`models/Answer.js`)
- [ ] Create endpoints:
  - GET `/api/exam/:assignmentId/questions` - Get exam questions
  - POST `/api/exam/:assignmentId/answers` - Save answer (auto-save)
  - PUT `/api/exam/:assignmentId/answers/:questionId` - Update answer
  - POST `/api/exam/:assignmentId/submit` - Submit exam
  - GET `/api/exam/:assignmentId/status` - Get exam status

#### 7.2 Frontend - Exam Interface Layout
- [ ] Create full-screen exam layout
- [ ] Add header with:
  - Timer (countdown)
  - Test title
  - Submit button
  - Webcam indicator
- [ ] Add question navigator sidebar
- [ ] Add main question area
- [ ] Prevent accidental tab close

#### 7.3 Frontend - MCQ Component
- [ ] Create MCQ question component
- [ ] Show question text
- [ ] Show 4 options (radio buttons)
- [ ] Highlight selected option
- [ ] Mark for review functionality
- [ ] Auto-save on selection

#### 7.4 Frontend - Coding Editor
- [ ] Integrate code editor (Monaco Editor or CodeMirror)
- [ ] Support multiple languages (JS, Python, Java, C++)
- [ ] Add syntax highlighting
- [ ] Add auto-save functionality
- [ ] Add test case runner (optional)

#### 7.5 Frontend - Navigation & Controls
- [ ] Create question navigator:
  - Show all question numbers
  - Color code: unanswered, answered, marked for review
  - Click to jump to question
- [ ] Add "Previous" and "Next" buttons
- [ ] Add "Mark for Review" checkbox
- [ ] Add "Submit Exam" modal with confirmation

#### 7.6 Frontend - Timer
- [ ] Create countdown timer component
- [ ] Show time in HH:MM:SS format
- [ ] Change color when < 5 minutes remaining
- [ ] Auto-submit when time expires
- [ ] Sync time with server periodically

### Deliverables:
✅ Complete exam interface  
✅ MCQ questions functional  
✅ Coding editor integrated  
✅ Question navigation working  
✅ Timer with auto-submit  
✅ Auto-save implemented  
✅ Professional, distraction-free UI  

---

## 🔍 PHASE 8: MONITORING & PROCTORING FEATURES
**Duration**: 4-5 days  
**Goal**: Implement all monitoring features

### Tasks:

#### 8.1 Backend
- [ ] Create MonitoringLog model (`models/MonitoringLog.js`)
- [ ] Create Monitoring service (`services/monitoringService.js`)
- [ ] Create endpoints:
  - POST `/api/monitoring/:assignmentId/log` - Log event
  - POST `/api/monitoring/:assignmentId/snapshot` - Upload snapshot
  - GET `/api/monitoring/:assignmentId/logs` - Get all logs
- [ ] Set up Socket.IO for real-time monitoring
- [ ] Configure cloud storage for snapshots (AWS S3 / Cloudinary)

#### 8.2 Frontend - Webcam Monitoring
- [ ] Create webcam monitor component
- [ ] Capture snapshots at intervals (every 30 seconds)
- [ ] Upload snapshots to cloud storage
- [ ] Log snapshot events to database
- [ ] Show webcam indicator in exam interface

#### 8.3 Frontend - Tab/Window Monitoring
- [ ] Add event listeners:
  - `visibilitychange` - Tab switching
  - `blur` - Window focus lost
  - `beforeunload` - Tab close attempt
  - `contextmenu` - Right-click
- [ ] Log events to backend
- [ ] Show warning to candidate
- [ ] Track violation count

#### 8.4 Frontend - Copy/Paste Prevention
- [ ] Disable copy (Ctrl+C)
- [ ] Disable paste (Ctrl+V)
- [ ] Disable print (Ctrl+P)
- [ ] Disable screenshots (Ctrl+Shift+S) - browser limitation
- [ ] Log copy/paste attempts

#### 8.5 Frontend - Location Tracking
- [ ] Get GPS coordinates periodically (every 2 minutes)
- [ ] Log location changes
- [ ] Alert if candidate moves outside allowed radius
- [ ] Show location status indicator

#### 8.6 Socket.IO Integration
- [ ] Set up Socket.IO on backend
- [ ] Create monitoring socket handlers
- [ ] Emit real-time events from frontend:
  - Tab switches
  - Snapshots
  - Location updates
- [ ] (Optional) Create recruiter live monitoring view

### Deliverables:
✅ Webcam snapshot capture working  
✅ Tab switching detected and logged  
✅ Window blur detected and logged  
✅ Copy/paste disabled  
✅ Location tracking functional  
✅ All events stored in database  
✅ Real-time monitoring via Socket.IO  

---

## 📈 PHASE 9: REPORTS & RESULTS
**Duration**: 3-4 days  
**Goal**: Comprehensive reporting for recruiters

### Tasks:

#### 9.1 Backend - Auto-Evaluation
- [ ] Create evaluation service
- [ ] Auto-evaluate MCQ answers:
  - Compare with correct answers
  - Calculate marks
- [ ] Store evaluation results
- [ ] Calculate total score and percentage
- [ ] Determine pass/fail status

#### 9.2 Backend - Report APIs
- [ ] Create Report service (`services/reportService.js`)
- [ ] Create endpoints:
  - GET `/api/reports/test/:testId` - Test summary
  - GET `/api/reports/candidate/:assignmentId` - Detailed report
  - GET `/api/reports/candidate/:assignmentId/answers` - Answer sheet
  - GET `/api/reports/candidate/:assignmentId/monitoring` - Monitoring logs
  - GET `/api/reports/test/:testId/export` - Export to PDF/CSV

#### 9.3 Frontend - Test Results Overview
- [ ] Create test results page
- [ ] Show all candidates in a table:
  - Name
  - Score
  - Percentage
  - Status (Pass/Fail)
  - Suspicious activity count
  - Action buttons (View Details)
- [ ] Add filters (Pass/Fail, Suspicious)
- [ ] Add sorting

#### 9.4 Frontend - Candidate Detailed Report
- [ ] Create detailed report page
- [ ] Show candidate info
- [ ] Show score summary
- [ ] Show answer sheet:
  - Question-by-question review
  - Correct/incorrect highlighting
  - Time spent per question
- [ ] Show monitoring timeline:
  - All logged events
  - Snapshot gallery
  - Location map
  - Tab switch count
  - Severity indicators

#### 9.5 Frontend - Analytics Dashboard
- [ ] Create analytics page with charts:
  - Score distribution (bar chart)
  - Pass/fail ratio (pie chart)
  - Average scores
  - Suspicious activity stats
- [ ] Use chart library (Chart.js or Recharts)

#### 9.6 Export Functionality
- [ ] Add "Export to PDF" button
- [ ] Add "Export to CSV" button
- [ ] Generate downloadable reports

### Deliverables:
✅ Auto-evaluation of MCQ working  
✅ Test results overview page  
✅ Detailed candidate report  
✅ Answer sheet view  
✅ Monitoring logs view  
✅ Analytics dashboard with charts  
✅ Export functionality  

---

## 🎨 PHASE 10: UI/UX POLISH & DEPLOYMENT PREP
**Duration**: 3-4 days  
**Goal**: Professional finish and deployment readiness

### Tasks:

#### 10.1 UI/UX Improvements
- [ ] Consistent color scheme across app
- [ ] Professional fonts (Google Fonts)
- [ ] Smooth transitions and animations
- [ ] Loading states for all actions
- [ ] Error handling with user-friendly messages
- [ ] Success notifications
- [ ] Empty states (no tests, no candidates, etc.)
- [ ] Skeleton loaders
- [ ] Mobile responsiveness for all pages

#### 10.2 Code Quality
- [ ] Code cleanup and refactoring
- [ ] Remove console.logs
- [ ] Add comments for complex logic
- [ ] Fix any bugs
- [ ] Optimize API calls
- [ ] Add loading indicators

#### 10.3 Security Enhancements
- [ ] SQL injection prevention (parameterized queries)
- [ ] XSS protection
- [ ] CSRF protection
- [ ] Rate limiting on auth endpoints
- [ ] Helmet.js security headers
- [ ] Input sanitization
- [ ] Secure password requirements

#### 10.4 Error Handling
- [ ] Centralized error handling in backend
- [ ] Proper HTTP status codes
- [ ] User-friendly error messages
- [ ] Error logging

#### 10.5 Testing
- [ ] Manual testing of all features
- [ ] Test different user roles
- [ ] Test edge cases
- [ ] Browser compatibility testing
- [ ] Mobile testing
- [ ] Performance testing

#### 10.6 Documentation
- [ ] Update README files
- [ ] API documentation
- [ ] Deployment guide
- [ ] User guides (Recruiter, Candidate)
- [ ] Screenshots for documentation

#### 10.7 Deployment Preparation
- [ ] Environment variables configuration
- [ ] Production build setup
- [ ] Database backup procedures
- [ ] Deployment scripts
- [ ] Choose hosting platform:
  - Frontend: Vercel / Netlify
  - Backend: Railway / Render / Heroku
  - Database: MySQL hosting / PlanetScale
  - Storage: AWS S3 / Cloudinary

### Deliverables:
✅ Polished, professional UI  
✅ All features tested and working  
✅ Security best practices implemented  
✅ Complete documentation  
✅ Deployment-ready application  

---

## 🚀 BONUS FEATURES (If Time Permits)

- [ ] Email notifications (test invitations, results)
- [ ] AI-based suspicious behavior detection
- [ ] Automated code evaluation for coding questions
- [ ] Multi-language support
- [ ] Dark mode
- [ ] Export detailed PDF reports
- [ ] Video recording of entire exam session
- [ ] Advanced analytics (time-series charts, heatmaps)
- [ ] Integration with calendar apps
- [ ] Two-factor authentication

---

## 📅 SUGGESTED WEEKLY BREAKDOWN

### Week 1-2: Foundation & Authentication
- Phase 1: Setup (Days 1-2)
- Phase 2: Authentication (Days 3-5)
- Phase 3: Admin Dashboard (Days 6-7)

### Week 3-4: Recruiter Functionality
- Phase 4: Test Creation (Days 8-12)
- Phase 5: Candidate Management (Days 13-14)

### Week 5-6: Exam Interface & Monitoring
- Phase 6: Candidate Dashboard & Pre-checks (Days 15-18)
- Phase 7: Exam Interface (Days 19-23)
- Phase 8: Monitoring Features (Days 24-28)

### Week 7-8: Reports & Polish
- Phase 9: Reports (Days 29-32)
- Phase 10: UI Polish & Deployment (Days 33-36)

---

## ✅ SUCCESS CRITERIA

The project is complete when:

1. ✅ All three user roles can log in and access their dashboards
2. ✅ Recruiter can create tests with MCQ and coding questions
3. ✅ Recruiter can schedule tests and assign candidates
4. ✅ Candidate can take exam with working timer and auto-save
5. ✅ All monitoring features are functional and logging data
6. ✅ Recruiter can view detailed reports with answers and logs
7. ✅ UI is professional, responsive, and demo-ready
8. ✅ Application is secure and follows best practices
9. ✅ Code is clean, documented, and well-structured
10. ✅ Application is deployed and accessible online

---

## 📝 DAILY DEVELOPMENT CHECKLIST

Use this daily:

### Start of Day:
- [ ] Review yesterday's progress
- [ ] Check today's tasks from roadmap
- [ ] Set 2-3 specific goals for today

### During Development:
- [ ] Follow the roadmap step-by-step
- [ ] Test each feature after implementation
- [ ] Commit code frequently with clear messages
- [ ] Document any issues or blockers

### End of Day:
- [ ] Test all implemented features
- [ ] Update roadmap with progress
- [ ] Push code to Git
- [ ] Plan next day's tasks

---

## 🎓 TIPS FOR SUCCESS

1. **Follow the Order**: Don't skip phases - each builds on the previous
2. **Test Frequently**: Test after every feature implementation
3. **Ask for Help**: When stuck, ask for guidance on specific issues
4. **Keep UI Simple First**: Get functionality working, then polish
5. **Use Git Properly**: Commit often, use branches for features
6. **Documentation**: Document as you build, not at the end
7. **User Perspective**: Think from recruiter and candidate viewpoint
8. **Demo Preparation**: Keep presentation in mind while building

---

END OF ROADMAP

**Next Step**: Begin Phase 1 - Project Setup & Foundation
