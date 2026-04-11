# TalentProctor - Complete Folder Structure

## ROOT DIRECTORY STRUCTURE

```
talentproctor/
├── frontend/                 # React Application (Vite)
├── backend/                  # Node.js + Express API
├── database/                 # Database scripts and migrations
├── docs/                     # Documentation
├── .gitignore
└── README.md
```

---

## FRONTEND STRUCTURE (React + Vite + Tailwind)

```
frontend/
├── public/
│   ├── favicon.ico
│   └── logo.png
│
├── src/
│   ├── api/                          # API Communication Layer
│   │   ├── axiosConfig.js           # Axios instance with interceptors
│   │   ├── authApi.js               # Authentication endpoints
│   │   ├── testApi.js               # Test management endpoints
│   │   ├── questionApi.js           # Question endpoints
│   │   ├── candidateApi.js          # Candidate endpoints
│   │   ├── monitoringApi.js         # Monitoring endpoints
│   │   └── reportApi.js             # Report endpoints
│   │
│   ├── assets/                       # Static Assets
│   │   ├── images/
│   │   ├── icons/
│   │   └── fonts/
│   │
│   ├── components/                   # Reusable Components
│   │   ├── common/                   # Shared Components
│   │   │   ├── Button.jsx
│   │   │   ├── Input.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── Loader.jsx
│   │   │   ├── Alert.jsx
│   │   │   ├── Card.jsx
│   │   │   ├── Table.jsx
│   │   │   └── Navbar.jsx
│   │   │
│   │   ├── auth/                     # Authentication Components
│   │   │   ├── LoginForm.jsx
│   │   │   ├── RegisterForm.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   │
│   │   ├── recruiter/                # Recruiter Components
│   │   │   ├── TestCard.jsx
│   │   │   ├── QuestionForm.jsx
│   │   │   ├── MCQForm.jsx
│   │   │   ├── CodingForm.jsx
│   │   │   ├── CandidateList.jsx
│   │   │   └── TestScheduler.jsx
│   │   │
│   │   ├── candidate/                # Candidate Components
│   │   │   ├── TestCard.jsx
│   │   │   ├── PermissionCheck.jsx
│   │   │   ├── WebcamSetup.jsx
│   │   │   ├── LocationCheck.jsx
│   │   │   └── SecondCameraQR.jsx
│   │   │
│   │   ├── exam/                     # Exam Interface Components
│   │   │   ├── Timer.jsx
│   │   │   ├── MCQQuestion.jsx
│   │   │   ├── CodingEditor.jsx
│   │   │   ├── QuestionNavigator.jsx
│   │   │   └── SubmitModal.jsx
│   │   │
│   │   ├── monitoring/               # Monitoring Components
│   │   │   ├── WebcamMonitor.jsx
│   │   │   ├── SecondCamera.jsx
│   │   │   ├── ActivityLogger.jsx
│   │   │   └── SuspiciousAlert.jsx
│   │   │
│   │   └── reports/                  # Report Components
│   │       ├── ResultCard.jsx
│   │       ├── AnswerSheet.jsx
│   │       ├── MonitoringTimeline.jsx
│   │       └── StatisticsCard.jsx
│   │
│   ├── pages/                        # Page Components
│   │   ├── auth/
│   │   │   ├── Login.jsx
│   │   │   └── Register.jsx
│   │   │
│   │   ├── admin/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── ManageUsers.jsx
│   │   │   └── SystemSettings.jsx
│   │   │
│   │   ├── recruiter/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── CreateTest.jsx
│   │   │   ├── AddQuestions.jsx
│   │   │   ├── ViewTests.jsx
│   │   │   ├── TestDetails.jsx
│   │   │   ├── CandidateManagement.jsx
│   │   │   └── Reports.jsx
│   │   │
│   │   ├── candidate/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── AvailableTests.jsx
│   │   │   ├── PreExamChecks.jsx
│   │   │   ├── ExamInterface.jsx
│   │   │   └── MyResults.jsx
│   │   │
│   │   └── common/
│   │       ├── Home.jsx
│   │       ├── NotFound.jsx
│   │       └── Unauthorized.jsx
│   │
│   ├── hooks/                        # Custom React Hooks
│   │   ├── useAuth.js
│   │   ├── useWebcam.js
│   │   ├── useLocation.js
│   │   ├── useTabMonitoring.js
│   │   ├── useTimer.js
│   │   └── useSocket.js
│   │
│   ├── context/                      # React Context
│   │   ├── AuthContext.jsx
│   │   ├── ExamContext.jsx
│   │   └── MonitoringContext.jsx
│   │
│   ├── utils/                        # Utility Functions
│   │   ├── validation.js            # Form validation
│   │   ├── formatters.js            # Date, time, number formatters
│   │   ├── constants.js             # App constants
│   │   ├── storage.js               # LocalStorage helpers
│   │   └── helpers.js               # General helpers
│   │
│   ├── styles/                       # Global Styles
│   │   ├── index.css                # Tailwind imports
│   │   └── custom.css               # Custom styles
│   │
│   ├── App.jsx                       # Main App Component
│   ├── main.jsx                      # Entry Point
│   └── router.jsx                    # Route Configuration
│
├── .env.example                      # Environment variables template
├── .env                              # Environment variables (gitignored)
├── .gitignore
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
├── postcss.config.js
└── README.md
```

---

## BACKEND STRUCTURE (Node.js + Express)

```
backend/
├── src/
│   ├── config/                       # Configuration Files
│   │   ├── database.js              # MySQL connection config
│   │   ├── cloudStorage.js          # Cloud storage config
│   │   ├── socket.js                # Socket.IO config
│   │   └── config.js                # General config
│   │
│   ├── controllers/                  # Request Handlers
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── testController.js
│   │   ├── questionController.js
│   │   ├── candidateController.js
│   │   ├── answerController.js
│   │   ├── monitoringController.js
│   │   └── reportController.js
│   │
│   ├── middleware/                   # Express Middleware
│   │   ├── authMiddleware.js        # JWT verification
│   │   ├── roleMiddleware.js        # Role-based access
│   │   ├── validationMiddleware.js  # Request validation
│   │   ├── errorMiddleware.js       # Error handling
│   │   ├── uploadMiddleware.js      # File upload handling
│   │   └── rateLimitMiddleware.js   # Rate limiting
│   │
│   ├── models/                       # Database Models (Query Builders)
│   │   ├── User.js
│   │   ├── Test.js
│   │   ├── Question.js
│   │   ├── TestCandidate.js
│   │   ├── Answer.js
│   │   └── MonitoringLog.js
│   │
│   ├── routes/                       # API Routes
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── testRoutes.js
│   │   ├── questionRoutes.js
│   │   ├── candidateRoutes.js
│   │   ├── answerRoutes.js
│   │   ├── monitoringRoutes.js
│   │   └── reportRoutes.js
│   │
│   ├── services/                     # Business Logic
│   │   ├── authService.js           # Authentication logic
│   │   ├── testService.js           # Test management logic
│   │   ├── questionService.js       # Question handling
│   │   ├── monitoringService.js     # Monitoring logic
│   │   ├── reportService.js         # Report generation
│   │   ├── emailService.js          # Email notifications
│   │   └── storageService.js        # Cloud storage operations
│   │
│   ├── validators/                   # Request Validators (Joi)
│   │   ├── authValidator.js
│   │   ├── testValidator.js
│   │   ├── questionValidator.js
│   │   └── answerValidator.js
│   │
│   ├── utils/                        # Utility Functions
│   │   ├── jwtHelper.js
│   │   ├── passwordHelper.js
│   │   ├── responseHelper.js
│   │   ├── dateHelper.js
│   │   └── logger.js
│   │
│   ├── socket/                       # Socket.IO Handlers
│   │   ├── monitoringSocket.js
│   │   └── examSocket.js
│   │
│   └── app.js                        # Express App Setup
│
├── uploads/                          # Temporary upload directory
│   ├── snapshots/
│   └── temp/
│
├── logs/                             # Application Logs
│   ├── error.log
│   ├── combined.log
│   └── access.log
│
├── tests/                            # API Tests
│   ├── auth.test.js
│   ├── test.test.js
│   └── monitoring.test.js
│
├── .env.example
├── .env                              # Environment variables (gitignored)
├── .gitignore
├── package.json
├── server.js                         # Server Entry Point
└── README.md
```

---

## DATABASE STRUCTURE

```
database/
├── schema/
│   └── talentproctor_schema.sql     # Complete database schema
│
├── migrations/                       # Database migrations
│   ├── 001_create_users.sql
│   ├── 002_create_tests.sql
│   ├── 003_create_questions.sql
│   └── ...
│
├── seeds/                            # Sample data
│   ├── admin_user.sql
│   ├── sample_tests.sql
│   └── sample_questions.sql
│
└── README.md
```

---

## DOCUMENTATION STRUCTURE

```
docs/
├── architecture/
│   ├── system_design.md
│   ├── database_design.md
│   └── api_design.md
│
├── deployment/
│   ├── deployment_guide.md
│   ├── server_setup.md
│   └── environment_setup.md
│
├── user_guides/
│   ├── recruiter_guide.md
│   ├── candidate_guide.md
│   └── admin_guide.md
│
└── api_documentation.md
```

---

## KEY PRINCIPLES

### Frontend Structure Principles:
1. **Component-Based**: Small, reusable components
2. **Feature-First**: Organized by feature/domain
3. **Separation of Concerns**: API, Logic, UI separated
4. **Scalability**: Easy to add new features

### Backend Structure Principles:
1. **MVC Pattern**: Models, Controllers, Services
2. **Layered Architecture**: Clear separation of layers
3. **DRY Principle**: Reusable services and utilities
4. **Security-First**: Middleware for auth, validation
5. **Maintainability**: Clear folder organization

---

## NAMING CONVENTIONS

### Files:
- Components: `PascalCase.jsx` (e.g., `LoginForm.jsx`)
- Utilities: `camelCase.js` (e.g., `authHelper.js`)
- Constants: `UPPER_SNAKE_CASE.js`

### Code:
- Variables: `camelCase`
- Constants: `UPPER_SNAKE_CASE`
- Components: `PascalCase`
- Functions: `camelCase`
- Classes: `PascalCase`

---

END OF FOLDER STRUCTURE DOCUMENTATION
