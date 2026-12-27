
# Krikbuzz Live — AI-Powered Cricket Match Centre

Krikbuzz Live is a full-stack, real-time cricket match centre that combines live simulated cricket scores, interactive predictions, community chat and AI-powered cricket insights.

Built for the India AI Open — Full Stack Developer Build Track.

## Live Demo

- Frontend: https://krikbuzz-live-eight-beta.vercel.app
- Backend: https://krikbuzz-live-backend-b2tt.onrender.com
- Health API: https://krikbuzz-live-backend-b2tt.onrender.com/api/health

## Features

### Authentication and Authorization

- User registration and login
- JWT-based authentication
- Password hashing using bcrypt
- Role-based access control for fans and administrators
- Authentication rate limiting

### Live Cricket Match Centre

- Continuously simulated T20 cricket matches
- Ball generation scheduled every 2.5 seconds
- Real-time score, wickets, overs and run rate
- Target and required run rate calculations
- Wide and no-ball handling
- Automatic innings transitions
- Automatic match restart after completion
- Persistent ball-by-ball history

### Real-Time WebSocket Communication

- Native WebSocket server using the ws library
- Real-time delivery broadcasting
- Monotonically increasing ball sequence numbers
- Automatic client reconnection
- Missed-ball replay using sequence numbers
- Duplicate ball prevention
- WebSocket heartbeat for connection monitoring

### Over Predictions

Fans can predict the total runs scored in an upcoming over.

Available prediction buckets:

- 0–5 runs
- 6–10 runs
- 11+ runs

Features:

- One prediction per user per over per match cycle
- Predictions locked when the over begins
- Automatic prediction settlement
- Leaderboard ranking
- Real-time leaderboard event broadcasting
- Cancellation of predictions for unplayed overs

### Prediction Scoring

| Prediction Result | Points |
|-------------------|--------|
| Correct bucket | 10 |
| Adjacent bucket | 3 |
| Non-adjacent bucket | 0 |
| Cancelled prediction | 0 |

### Community Chat

- Real-time match-specific chat
- Persistent chat history
- AI-powered content moderation
- Rejection of abusive and inappropriate messages
- Rate limiting of five messages per ten-second window
- Automatic scrolling when viewing recent messages

### AI Commentary

- AI-generated cricket commentary using Groq
- Commentary grounded in actual simulated delivery data
- Asynchronous commentary processing
- Batched AI requests
- Rate-limit cooldown mechanism
- Deterministic commentary fallback when AI is unavailable
- Live score broadcasting does not wait for AI responses

### Ask AI

Users can ask questions about the ongoing cricket match.

Example questions:

- What is the current run rate?
- How many runs are required to win?
- Which over had the highest number of runs?
- What is the current match situation?

The AI receives context from stored match and delivery data and is instructed not to invent unavailable information.

### Administrator Controls

- Role-protected manual delivery simulation
- Authorization checks on the backend
- Prevention of overlapping delivery processing within a server instance

### Responsive User Interface

- Mobile-friendly match centre
- Responsive desktop and mobile layouts
- Loading, empty and error states
- Connection status indicators
- Keyboard focus indicators
- Screen-reader accessibility considerations

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Vite |
| Routing | React Router |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Real-time Communication | Native WebSockets, ws |
| Authentication | JWT, bcryptjs |
| AI Integration | Groq SDK |
| Security | Helmet, CORS, express-rate-limit |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git, GitHub |


## System Architecture

Krikbuzz Live follows a modular monolithic architecture with a separately deployed frontend, backend and cloud database.

```mermaid
flowchart TD

    U["Users - Fans and Administrators"]

    subgraph FE["Frontend - Vercel"]
        R["React + Vite"]
        UI["Scoreboard, Predictions, Leaderboard, Chat, Commentary, Ask AI"]
        AC["Auth Context"]
        WH["WebSocket Hook"]

        R --> UI
        R --> AC
        R --> WH
    end

    U <--> R

    subgraph BE["Backend - Render"]

        API["Express REST API"]
        MW["Authentication, Authorization, Validation and Rate Limiting"]
        CT["Controllers"]

        WS["Native WebSocket Server"]

        SIM["Match Simulator - 2.5s Interval"]
        GEN["Ball Generator"]
        MS["Match Service"]
        PS["Prediction Service"]

        CS["Commentary Queue and Service"]
        AS["Ask AI Service"]
        MOD["Chat Moderation Service"]

        API --> MW --> CT

        CT --> MS
        CT --> PS
        CT --> AS
        CT --> MOD
        CT --> SIM
        CT -->|Chat Events| WS

        SIM --> MS
        MS --> GEN
        MS --> PS

        SIM -->|Ball Events| WS
        SIM -->|Leaderboard Events| WS
        SIM --> CS

        CS -->|Commentary Events| WS
    end

    R <-->|HTTPS REST API| API
    WH <-->|Secure WebSocket WSS| WS

    subgraph DB["Database - MongoDB Atlas"]
        USERS[("Users")]
        MATCHES[("Matches")]
        BALLS[("Balls")]
        PRED[("Predictions")]
        CHAT[("Chats")]
    end

    CT <--> USERS
    CT <--> CHAT

    MS <-->|Transactions| MATCHES
    MS <-->|Transactions| BALLS

    PS <--> PRED
    PS --> BALLS
    PS --> USERS

    WS -->|Missed Ball Replay| BALLS
    WS --> MATCHES

    CS --> BALLS
    AS --> MATCHES
    AS --> BALLS

    subgraph AI["Groq AI Platform"]
        CM["Commentary Model - GPT OSS 20B"]
        AM["Q&A Model - GPT OSS 120B"]
        MM["Moderation Model - GPT OSS Safeguard 20B"]
    end

    CS <-->|Asynchronous AI Requests| CM
    AS <-->|Grounded Match Context| AM
    MOD <-->|Content Classification| MM

    style FE fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
    style BE fill:#eef2ff,stroke:#6366f1,color:#312e81
    style DB fill:#dcfce7,stroke:#16a34a,color:#14532d
    style AI fill:#ffedd5,stroke:#ea580c,color:#7c2d12
```

### Architecture Overview

| Layer | Responsibility |
|-------|----------------|
| Frontend | User interface, authentication state and real-time updates |
| REST API | Authentication, predictions, chat and AI requests |
| WebSocket Server | Live broadcasting, reconnection and missed-ball replay |
| Match Simulator | Continuous simulated cricket deliveries |
| Service Layer | Business logic, scoring and prediction settlement |
| MongoDB Atlas | Persistent storage, indexes and transactions |
| Groq AI | Commentary, grounded Q&A and content moderation |

### Architectural Design Decisions

- **Hybrid communication:** REST APIs handle request-response operations, while WebSockets deliver real-time events.
- **Modular monolith:** Controllers, services, models and middleware are separated by responsibility within one backend application.
- **Transactional consistency:** MongoDB transactions maintain consistency between match state, ball history and prediction settlement.
- **Sequence-based recovery:** Increasing delivery sequence numbers allow clients to recover missed balls after reconnection.
- **Non-blocking AI:** Commentary generation runs asynchronously without delaying live score broadcasts.
- **Graceful degradation:** Deterministic commentary is available when AI requests are unavailable or rate-limited.
- **Independent deployment:** The frontend and backend are deployed separately on Vercel and Render.

### Current Architecture Limitations

The current implementation uses a single backend instance with an in-memory WebSocket connection registry. Redis Pub/Sub and distributed simulation coordination are future improvements for horizontal scaling.


## Match Simulation Workflow

1. The simulator schedules a delivery every 2.5 seconds.
2. The match service reads the current match state.
3. A simulated ball outcome is generated.
4. Runs, wickets and legal deliveries are calculated.
5. Match and ball records are saved using a MongoDB transaction.
6. Predictions are settled when an over or innings ends.
7. The delivery is broadcast to connected WebSocket clients.
8. Commentary is processed asynchronously.
9. Updated leaderboard data is broadcast when predictions are settled.
10. The match automatically progresses through innings and restarts.

## Project Structure

```text
krikbuzz-live/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── simulator/
│   ├── websocket/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- Git
- MongoDB Atlas account or a MongoDB replica set
- Groq API key

MongoDB must support transactions because match updates and prediction settlement use transactional operations.

### Clone the Repository

```bash
git clone <repository-url>
cd krikbuzz-live
```

### Backend Setup

```bash
cd backend
npm ci
```

Create a `.env` file using `.env.example` as a reference.

### Backend Environment Variables

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
GROQ_ASK_MODEL=openai/gpt-oss-120b
GROQ_MODERATION_MODEL=openai/gpt-oss-safeguard-20b

FRONTEND_URL=http://localhost:5173
```

Start the backend:

```bash
npm start
```

The backend runs at:

```text
http://localhost:5000
```

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm ci
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
VITE_WS_URL=ws://localhost:5000/ws
```

Start the frontend:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

## REST API Documentation

### Authentication

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/auth/signup | Public |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Authenticated |

### Match APIs

| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/health | Public |
| GET | /api/matches | Public |
| GET | /api/matches/:id/balls | Public |
| POST | /api/matches/:id/predictions | Fan |
| GET | /api/matches/:id/leaderboard | Public |
| GET | /api/matches/:id/chat | Public |
| POST | /api/matches/:id/chat | Authenticated |
| POST | /api/matches/:id/ask | Authenticated |
| POST | /api/matches/:id/simulate | Admin |

Protected endpoints require the following header:

```http
Authorization: Bearer <token>
```

### Signup Request

```json
{
    "name": "Demo User",
    "email": "demo@example.com",
    "password": "SecurePassword123"
}
```

### Login Request

```json
{
    "email": "demo@example.com",
    "password": "SecurePassword123"
}
```

### Fetch Missed Deliveries

```http
GET /api/matches/demo/balls?since=100
```

Optional cycle and until parameters allow bounded delivery-history retrieval.

### Submit Prediction

```http
POST /api/matches/demo/predictions
```

```json
{
    "innings": 1,
    "over": 5,
    "bucket": "6-10"
}
```

The API uses zero-based over indexing.

### Send Chat Message

```json
{
    "text": "Great batting performance!"
}
```

### Ask AI

```json
{
    "question": "What is the current run rate?"
}
```

## WebSocket API

### Local Connection

```text
ws://localhost:5000/ws?matchId=demo&since=0
```

### Production Connection

```text
wss://krikbuzz-live-backend-b2tt.onrender.com/ws?matchId=demo&since=0
```

### Supported Message Types

| Type | Description |
|------|-------------|
| connected | Connection acknowledgement |
| ball | New cricket delivery |
| commentary | Commentary update for a delivery |
| leaderboard | Updated prediction rankings |
| chat | New community chat message |

### Example Ball Event

```json
{
    "type": "ball",
    "matchId": "demo",
    "seq": 101,
    "cycle": 1,
    "innings": 1,
    "over": 4,
    "ball": 2,
    "runs": 4,
    "extraType": "none",
    "extraRuns": 0,
    "isWicket": false,
    "isLegal": true,
    "totalRuns": 42,
    "totalWickets": 1,
    "legalBalls": 26
}
```

### Reconnection and Replay

The frontend stores the sequence number of the latest received delivery.

When a connection is interrupted:

1. The frontend attempts to reconnect.
2. The last received sequence number is sent as the since parameter.
3. The server retrieves missed deliveries from MongoDB.
4. Missed deliveries are replayed in sequence order.
5. Live deliveries generated during replay are temporarily buffered.
6. Buffered deliveries are sent before normal live streaming resumes.

## Database Design

| Collection | Purpose |
|------------|---------|
| Users | Authentication and user roles |
| Matches | Current match state |
| Balls | Persistent delivery history |
| Predictions | User predictions and awarded points |
| Chats | Community chat messages |

### Database Indexes

- Unique user email
- Unique match identifier
- Unique combination of match identifier and ball sequence
- Match, cycle and sequence index for delivery history
- Unique user, match, cycle, innings and over prediction
- Match and creation-time index for chat history

## Data Consistency and Concurrency

MongoDB transactions are used to maintain consistency between match state, delivery history and prediction settlement.

Prediction submission and match simulation coordinate through updates to the match document. This helps prevent race conditions when a prediction is submitted while an over is starting.

Database-level unique indexes prevent duplicate predictions and duplicate delivery sequence numbers.

A process-level guard prevents overlapping simulation operations for the same match within a single backend instance.

## AI Integration

The application uses separate configurable Groq models for different AI responsibilities.

| Responsibility | Model |
|----------------|-------|
| Commentary | openai/gpt-oss-20b |
| Match Q&A | openai/gpt-oss-120b |
| Chat moderation | openai/gpt-oss-safeguard-20b |

### AI Reliability

- AI commentary is processed independently of live delivery broadcasting.
- Commentary requests are batched to reduce API usage.
- A cooldown mechanism handles rate-limit errors.
- Deterministic commentary is used when AI generation is unavailable.
- Match Q&A receives structured context from stored match data.
- Chat moderation fails closed when the moderation service is unavailable.

## Security

- Password hashing with bcrypt
- JWT authentication
- Backend role-based authorization
- Input validation
- Helmet security middleware
- Environment-based CORS configuration
- Authentication rate limiting
- Chat rate limiting
- Ask AI rate limiting
- AI-based chat moderation
- Database uniqueness constraints
- Environment variables for credentials
- Sensitive environment files excluded from Git

## Testing and Verification

The project has undergone manual functional testing during development and deployment.

| Feature | Verification |
|---------|--------------|
| Health API | Passed |
| User registration and login | Passed during development |
| Live scoreboard | Passed |
| WebSocket reconnection and replay | Passed |
| Prediction submission | Passed |
| Duplicate prediction prevention | Passed at UI level |
| Prediction settlement | Verified through leaderboard retrieval |
| Leaderboard WebSocket events | Received by browser |
| Safe chat messages | Passed |
| Abusive message rejection | Passed |
| Ask AI | Response generation verified |
| Admin authorization | Tested during development |
| Mobile responsiveness | Tested on a physical mobile device |

A development WebSocket test script was also used to exercise connections with 50 clients.

Further testing is required to establish strict end-to-end latency guarantees, automatic leaderboard rendering under all conditions and complete production scoring coverage.

## Deployment

### Backend

The Express backend is deployed on Render.

- Root directory: backend
- Build command: npm ci
- Start command: npm start

### Frontend

The React frontend is deployed on Vercel.

- Root directory: frontend
- Framework: Vite
- Build command: npm run build
- Output directory: dist

### Database

MongoDB Atlas provides persistent cloud database storage and transaction support.

## Known Limitations

- Cricket matches are simulated rather than sourced from a real-world cricket feed.
- AI commentary availability depends on external API quotas. Not every delivery receives LLM-generated commentary.
- The current implementation uses a single-instance WebSocket architecture without Redis-based cross-instance broadcasting.
- Rate-limit counters and commentary cooldown state are stored in process memory.
- Delivery timing depends on server availability and database response times.
- Hosting-plan limitations may affect continuous availability.
- Historical delivery storage is not automatically pruned.
- Historical data generated before scoring fixes may contain invalid scores.
- Production database network access and proxy trust configuration require further security hardening.
- Comprehensive automated testing and production load testing remain future work.

## Future Improvements

- Redis Pub/Sub for horizontal WebSocket scaling
- AI-generated innings summaries
- Persistent AI request budgeting
- Real-world cricket data integration
- Progressive Web App support
- Wicket push notifications
- Voice-based AI questions
- Comprehensive automated and load testing
- Database retention policies
- Improved production monitoring

## Author

Dumpati Venkat Teja

Developed for the India AI Open — Full Stack Developer Build Track.
