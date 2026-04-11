# TalentProctor - System Architecture Documentation

## 1. HIGH-LEVEL ARCHITECTURE

```
┌────────────────────────────────────────────────────────────────────┐
│                         PRESENTATION LAYER                          │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  React SPA (Vite + Tailwind CSS)                             │  │
│  │                                                              │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │  │
│  │  │  Admin   │  │Recruiter │  │Candidate │  │  Exam    │    │  │
│  │  │Dashboard │  │Dashboard │  │Dashboard │  │Interface │    │  │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │  │
│  └──────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘
                                  ▼
                          HTTP/HTTPS + WebSocket
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│                       APPLICATION LAYER                             │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Node.js + Express.js                                        │  │
│  │                                                              │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │  │
│  │  │Auth         │  │Test         │  │Monitoring   │         │  │
│  │  │Controller   │  │Controller   │  │Controller   │         │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘         │  │
│  │                                                              │  │
│  │  ┌─────────────────────────────────────────────────────┐    │  │
│  │  │         Middleware Layer                            │    │  │
│  │  │  • JWT Authentication                               │    │  │
│  │  │  • Role-Based Authorization                         │    │  │
│  │  │  • Request Validation                               │    │  │
│  │  │  • Error Handling                                   │    │  │
│  │  │  • Rate Limiting                                    │    │  │
│  │  └─────────────────────────────────────────────────────┘    │  │
│  └──────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│                         SERVICE LAYER                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌──────────┐ │
│  │Auth         │  │Test         │  │Question     │  │Monitoring│ │
│  │Service      │  │Service      │  │Service      │  │Service   │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └──────────┘ │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐               │
│  │Report       │  │Email        │  │Storage      │               │
│  │Service      │  │Service      │  │Service      │               │
│  └─────────────┘  └─────────────┘  └─────────────┘               │
└────────────────────────────────────────────────────────────────────┘
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│                         DATA ACCESS LAYER                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌──────────┐ │
│  │User         │  │Test         │  │Question     │  │Answer    │ │
│  │Model        │  │Model        │  │Model        │  │Model     │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └──────────┘ │
│  ┌─────────────┐  ┌─────────────┐                                 │
│  │TestCandidate│  │Monitoring   │                                 │
│  │Model        │  │Log Model    │                                 │
│  └─────────────┘  └─────────────┘                                 │
└────────────────────────────────────────────────────────────────────┘
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│                         PERSISTENCE LAYER                           │
│  ┌──────────────────────┐         ┌──────────────────────┐        │
│  │   MySQL Database     │         │   Cloud Storage      │        │
│  │                      │         │   (AWS S3 /          │        │
│  │  • users             │         │    Cloudinary)       │        │
│  │  • tests             │         │                      │        │
│  │  • questions         │         │  • Webcam snapshots  │        │
│  │  • test_candidates   │         │  • Profile images    │        │
│  │  • answers           │         │  • Video recordings  │        │
│  │  • monitoring_logs   │         │                      │        │
│  └──────────────────────┘         └──────────────────────┘        │
└────────────────────────────────────────────────────────────────────┘
```

---

## 2. COMPONENT ARCHITECTURE

### Frontend Component Hierarchy

```
App
│
├── Router
│   │
│   ├── Public Routes
│   │   ├── Home
│   │   ├── Login
│   │   └── Register
│   │
│   ├── Admin Routes (Protected)
│   │   ├── AdminDashboard
│   │   │   ├── UserManagement
│   │   │   ├── SystemSettings
│   │   │   └── Statistics
│   │   └── ...
│   │
│   ├── Recruiter Routes (Protected)
│   │   ├── RecruiterDashboard
│   │   │   ├── TestList
│   │   │   ├── CreateTest
│   │   │   │   ├── BasicInfo
│   │   │   │   ├── ProctoringSettings
│   │   │   │   └── Scheduling
│   │   │   ├── AddQuestions
│   │   │   │   ├── MCQForm
│   │   │   │   └── CodingForm
│   │   │   ├── ManageCandidates
│   │   │   └── Reports
│   │   │       ├── TestResults
│   │   │       ├── CandidateReport
│   │   │       └── Analytics
│   │   └── ...
│   │
│   └── Candidate Routes (Protected)
│       ├── CandidateDashboard
│       │   └── AvailableTests
│       ├── PreExamChecks
│       │   ├── WebcamSetup
│       │   ├── LocationCheck
│       │   └── SecondCameraQR
│       ├── ExamInterface
│       │   ├── Timer
│       │   ├── QuestionArea
│       │   │   ├── MCQQuestion
│       │   │   └── CodingEditor
│       │   ├── QuestionNavigator
│       │   └── WebcamMonitor
│       └── MyResults
│
├── Context Providers
│   ├── AuthContext
│   ├── ExamContext
│   └── MonitoringContext
│
└── Global Components
    ├── Navbar
    ├── Sidebar
    ├── Modal
    ├── Alert
    └── Loader
```

---

## 3. API ARCHITECTURE

### RESTful API Endpoints

```
BASE_URL: http://localhost:5000/api

┌─────────────────────────────────────────────────────────────┐
│ AUTHENTICATION                                              │
├─────────────────────────────────────────────────────────────┤
│ POST   /auth/register          Register new user           │
│ POST   /auth/login             Login user                  │
│ POST   /auth/refresh           Refresh JWT token           │
│ POST   /auth/logout            Logout user                 │
│ GET    /auth/me                Get current user info       │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ USERS (Admin only)                                          │
├─────────────────────────────────────────────────────────────┤
│ GET    /users                  Get all users               │
│ GET    /users/:id              Get user by ID              │
│ PUT    /users/:id              Update user                 │
│ DELETE /users/:id              Delete user                 │
│ PATCH  /users/:id/status       Toggle user status          │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ TESTS (Recruiter)                                           │
├─────────────────────────────────────────────────────────────┤
│ POST   /tests                  Create new test             │
│ GET    /tests                  Get all tests (recruiter)   │
│ GET    /tests/:id              Get test details            │
│ PUT    /tests/:id              Update test                 │
│ DELETE /tests/:id              Delete test                 │
│ PATCH  /tests/:id/status       Update test status          │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ QUESTIONS (Recruiter)                                       │
├─────────────────────────────────────────────────────────────┤
│ POST   /tests/:testId/questions        Add question        │
│ GET    /tests/:testId/questions        Get all questions   │
│ PUT    /questions/:id                  Update question     │
│ DELETE /questions/:id                  Delete question     │
│ POST   /tests/:testId/questions/bulk   Bulk add questions  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ CANDIDATES (Recruiter)                                      │
├─────────────────────────────────────────────────────────────┤
│ POST   /tests/:testId/candidates       Assign candidates   │
│ GET    /tests/:testId/candidates       Get test candidates │
│ DELETE /tests/:testId/candidates/:id   Remove candidate    │
│ GET    /candidates                     Search candidates   │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ EXAM (Candidate)                                            │
├─────────────────────────────────────────────────────────────┤
│ GET    /candidate/tests                Get assigned tests  │
│ GET    /candidate/tests/:id            Get test details    │
│ POST   /candidate/tests/:id/start      Start test session  │
│ GET    /exam/:assignmentId/questions   Get exam questions  │
│ POST   /exam/:assignmentId/answers     Save answer         │
│ PUT    /exam/:assignmentId/answers/:qId Update answer      │
│ POST   /exam/:assignmentId/submit      Submit exam         │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ MONITORING (Candidate)                                      │
├─────────────────────────────────────────────────────────────┤
│ POST   /monitoring/:assignmentId/log       Log event       │
│ POST   /monitoring/:assignmentId/snapshot  Upload snapshot │
│ GET    /monitoring/:assignmentId/logs      Get all logs    │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ REPORTS (Recruiter)                                         │
├─────────────────────────────────────────────────────────────┤
│ GET    /reports/test/:testId              Test summary     │
│ GET    /reports/candidate/:assignmentId   Detailed report  │
│ GET    /reports/candidate/:id/answers     Answer sheet     │
│ GET    /reports/candidate/:id/monitoring  Monitoring logs  │
│ GET    /reports/test/:testId/export       Export to PDF    │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. DATABASE SCHEMA OVERVIEW

```
┌─────────────┐
│   users     │
├─────────────┤
│ user_id (PK)│
│ email       │
│ password    │
│ role        │
│ full_name   │
└─────────────┘
      │
      ├────────────────┐
      │                │
      ▼                ▼
┌─────────────┐  ┌──────────────────┐
│   tests     │  │ test_candidates  │
├─────────────┤  ├──────────────────┤
│ test_id (PK)│  │ assignment_id(PK)│
│ recruiter_id│  │ test_id (FK)     │
│ title       │  │ candidate_id(FK) │
│ duration    │  │ score            │
│ settings    │  │ submitted_at     │
└─────────────┘  └──────────────────┘
      │                │
      │                │
      ▼                ▼
┌─────────────┐  ┌──────────────────┐
│  questions  │  │    answers       │
├─────────────┤  ├──────────────────┤
│question_id  │  │ answer_id (PK)   │
│ test_id(FK) │  │ assignment_id(FK)│
│ type        │  │ question_id (FK) │
│ text        │  │ selected_option  │
│ options     │  │ code_answer      │
│ correct_ans │  │ is_correct       │
└─────────────┘  └──────────────────┘
                        │
                        │
                        ▼
                 ┌──────────────────┐
                 │ monitoring_logs  │
                 ├──────────────────┤
                 │ log_id (PK)      │
                 │ assignment_id(FK)│
                 │ event_type       │
                 │ timestamp        │
                 │ snapshot_url     │
                 │ location         │
                 └──────────────────┘
```

---

## 5. SECURITY ARCHITECTURE

### Authentication Flow

```
1. User Login
   ↓
2. Backend validates credentials
   ↓
3. Generate JWT token (expires in 24h)
   ↓
4. Send token to frontend
   ↓
5. Frontend stores token in localStorage
   ↓
6. Frontend adds token to all API requests (Authorization header)
   ↓
7. Backend middleware verifies token
   ↓
8. Grant/Deny access based on role
```

### Security Measures

```
┌────────────────────────────────────────────────┐
│ FRONTEND SECURITY                              │
├────────────────────────────────────────────────┤
│ • JWT stored in localStorage                   │
│ • Token sent in Authorization header           │
│ • Auto-logout on token expiry                  │
│ • Protected routes (role-based)                │
│ • Input sanitization                           │
│ • XSS protection (React default)               │
└────────────────────────────────────────────────┘

┌────────────────────────────────────────────────┐
│ BACKEND SECURITY                               │
├────────────────────────────────────────────────┤
│ • Password hashing (bcryptjs, 10 rounds)       │
│ • JWT authentication                           │
│ • Role-based authorization middleware          │
│ • SQL injection prevention (parameterized)     │
│ • CORS configuration                           │
│ • Helmet.js (security headers)                 │
│ • Rate limiting (express-rate-limit)           │
│ • Request validation (express-validator)       │
│ • Environment variables (.env)                 │
└────────────────────────────────────────────────┘

┌────────────────────────────────────────────────┐
│ DATABASE SECURITY                              │
├────────────────────────────────────────────────┤
│ • Passwords never stored in plain text         │
│ • Foreign key constraints                      │
│ • Indexes for performance                      │
│ • Regular backups                              │
└────────────────────────────────────────────────┘
```

---

## 6. REAL-TIME MONITORING ARCHITECTURE

### Socket.IO Flow

```
CANDIDATE EXAM INTERFACE
        │
        ├─── Event: tab_switch
        ├─── Event: window_blur
        ├─── Event: webcam_snapshot
        ├─── Event: location_update
        │
        ▼
   Socket.IO Client
        │
        │ (WebSocket Connection)
        │
        ▼
   Socket.IO Server
        │
        ├─── Store to Database
        ├─── Update Redis Cache (optional)
        │
        └─── Broadcast to Recruiter (optional)
                │
                ▼
         RECRUITER LIVE VIEW
         (Real-time monitoring)
```

---

## 7. DEPLOYMENT ARCHITECTURE

### Production Deployment

```
┌──────────────────────────────────────────────────┐
│            FRONTEND (Static Hosting)             │
│                                                  │
│  Vercel / Netlify / GitHub Pages                │
│  • React build (npm run build)                  │
│  • CDN distribution                             │
│  • HTTPS enabled                                │
│  • Custom domain                                │
└──────────────────────────────────────────────────┘
                    ▼ (API Calls)
┌──────────────────────────────────────────────────┐
│         BACKEND (Node.js Hosting)                │
│                                                  │
│  Railway / Render / Heroku / AWS EC2            │
│  • Node.js + Express                            │
│  • Environment variables                        │
│  • HTTPS/SSL                                    │
│  • Auto-scaling (optional)                      │
└──────────────────────────────────────────────────┘
                    ▼
┌──────────────────────────────────────────────────┐
│           DATABASE (MySQL Hosting)               │
│                                                  │
│  PlanetScale / AWS RDS / Railway MySQL          │
│  • Automated backups                            │
│  • Connection pooling                           │
│  • Read replicas (optional)                     │
└──────────────────────────────────────────────────┘
                    ▼
┌──────────────────────────────────────────────────┐
│        CLOUD STORAGE (Object Storage)            │
│                                                  │
│  AWS S3 / Cloudinary / Google Cloud Storage     │
│  • Webcam snapshots                             │
│  • Profile images                               │
│  • Video recordings                             │
└──────────────────────────────────────────────────┘
```

---

## 8. DATA FLOW DIAGRAMS

### Test Creation Flow

```
RECRUITER
    │
    ├─→ Login (JWT Token)
    │
    ├─→ Create Test (Basic Info)
    │       │
    │       ├─ POST /api/tests
    │       │
    │       └─ Test saved to DB
    │
    ├─→ Add Questions (MCQ/Coding)
    │       │
    │       ├─ POST /api/tests/:id/questions
    │       │
    │       └─ Questions saved to DB
    │
    ├─→ Assign Candidates
    │       │
    │       ├─ POST /api/tests/:id/candidates
    │       │
    │       └─ Assignments saved to DB
    │
    └─→ Publish Test
            │
            ├─ PATCH /api/tests/:id/status
            │
            └─ Status = 'scheduled'
```

### Exam Taking Flow

```
CANDIDATE
    │
    ├─→ Login (JWT Token)
    │
    ├─→ View Available Tests
    │       │
    │       └─ GET /api/candidate/tests
    │
    ├─→ Pre-Exam Checks
    │       │
    │       ├─ Webcam Permission ✓
    │       ├─ Location Verification ✓
    │       └─ Second Camera Setup ✓
    │
    ├─→ Start Test
    │       │
    │       ├─ POST /api/candidate/tests/:id/start
    │       │
    │       └─ Assignment created (started_at timestamp)
    │
    ├─→ Answer Questions
    │       │
    │       ├─ POST /api/exam/:assignmentId/answers (auto-save)
    │       │
    │       └─ Answers saved to DB
    │
    ├─→ Monitoring Events
    │       │
    │       ├─ Tab switches → logged
    │       ├─ Webcam snapshots → uploaded
    │       └─ Location updates → logged
    │
    └─→ Submit Test
            │
            ├─ POST /api/exam/:assignmentId/submit
            │
            ├─ Auto-evaluate MCQs
            │
            └─ Status = 'completed'
```

---

## 9. TECHNOLOGY STACK DETAILS

```
┌─────────────────────────────────────────────┐
│ FRONTEND                                    │
├─────────────────────────────────────────────┤
│ React 18                 UI Library         │
│ Vite                     Build Tool         │
│ React Router DOM         Routing            │
│ Axios                    HTTP Client        │
│ TailwindCSS              Styling            │
│ Socket.IO Client         Real-time          │
│ Monaco Editor            Code Editor        │
│ Chart.js / Recharts      Data Visualization │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│ BACKEND                                     │
├─────────────────────────────────────────────┤
│ Node.js 18+              Runtime            │
│ Express.js               Web Framework      │
│ MySQL2                   Database Driver    │
│ bcryptjs                 Password Hashing   │
│ jsonwebtoken             JWT Auth           │
│ express-validator        Validation         │
│ multer                   File Upload        │
│ Socket.IO                WebSocket          │
│ helmet                   Security Headers   │
│ cors                     CORS Handling      │
│ dotenv                   Environment Vars   │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│ DATABASE & STORAGE                          │
├─────────────────────────────────────────────┤
│ MySQL 8.0+               Database           │
│ AWS S3 / Cloudinary      Object Storage     │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│ DEVELOPMENT TOOLS                           │
├─────────────────────────────────────────────┤
│ VS Code                  Code Editor        │
│ Postman                  API Testing        │
│ Git                      Version Control    │
│ MySQL Workbench          Database GUI       │
└─────────────────────────────────────────────┘
```

---

## 10. SCALABILITY CONSIDERATIONS

### Current Architecture Supports:
- **100+ concurrent exams**
- **1000+ users**
- **10,000+ questions**

### Future Scalability Options:
1. **Load Balancing**: Multiple backend instances behind nginx
2. **Database Sharding**: Separate databases for different organizations
3. **Caching Layer**: Redis for session management and frequent queries
4. **CDN**: CloudFront/Cloudflare for static assets
5. **Microservices**: Split monitoring, evaluation, and test management
6. **Message Queues**: RabbitMQ for async tasks (email, evaluation)

---

END OF ARCHITECTURE DOCUMENTATION
