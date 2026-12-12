# Animax Architecture Documentation

## Overview

Animax is a premium anime streaming platform with a modular, maintainable architecture designed for scalability.

## Technology Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL (via Prisma ORM)
- **Authentication**: JWT + bcrypt

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Routing**: React Router v6

### Infrastructure
- **Hosting**: Vercel (frontend + serverless)
- **Database**: Supabase (PostgreSQL)
- **CDN**: Cloudflare (optional)

## Project Structure

```
Animax/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment & constants
│   │   ├── middleware/      # Auth, validation
│   │   ├── routes/          # API endpoints
│   │   ├── controllers/     # Request handlers
│   │   ├── services/        # Business logic
│   │   ├── providers/       # External API adapters
│   │   │   ├── AnikotoProvider.ts
│   │   │   ├── MegaPlayProvider.ts
│   │   │   ├── AniListProvider.ts
│   │   │   └── types.ts
│   │   ├── models/          # Prisma schema
│   │   └── utils/           # Helpers
│   ├── prisma/
│   │   └── schema.prisma
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/          # Reusable UI components
│   │   │   ├── anime/       # Anime-specific components
│   │   │   ├── player/      # Video player components
│   │   │   └── layout/      # Header, Footer, etc.
│   │   ├── pages/           # Route components
│   │   ├── context/         # React contexts
│   │   ├── services/        # API client
│   │   ├── hooks/           # Custom React hooks
│   │   ├── types/           # TypeScript types
│   │   └── styles/          # Global styles
│   └── public/
│
└── docs/
    ├── ARCHITECTURE.md
    ├── API_INTEGRATIONS.md
    └── ROADMAP.md
```

## Data Flow

### Anime Catalog Flow
1. Frontend requests anime data from backend API
2. Backend checks internal cache/database
3. If not cached, fetches from Anikoto API
4. Normalizes data to internal model
5. Stores in PostgreSQL
6. Returns to frontend

### Playback Flow
1. User selects episode
2. Frontend requests playback URL from backend
3. Backend generates MegaPlay embed URL
4. Frontend renders iframe with embed URL
5. Player events sent via postMessage
6. Frontend captures events and sends progress to backend
7. Backend stores progress in database

## Provider Modules

Provider modules are isolated adapters for external services:

| Provider | Purpose | Replacement Complexity |
|----------|---------|----------------------|
| AnikotoProvider | Catalog + episode data | Medium |
| MegaPlayProvider | Video embed URLs | Low |
| AniListProvider | Metadata enrichment | Low |
| MyAnimeListProvider | Optional cross-reference | Low |

Each provider implements a consistent interface, making it possible to swap providers without rewriting the entire application.

## Database Schema

Key entities:
- **User**: Authentication & profile
- **Anime**: Normalized catalog entries
- **Episode**: Episode details with embed URLs
- **WatchlistEntry**: User's saved anime
- **UserProgress**: Viewing progress per episode
- **WatchHistory**: User's watch history

## API Design

All API endpoints follow REST conventions:

```
GET    /api/anime/recent       # Paginated anime list
GET    /api/anime/:id          # Anime details
GET    /api/anime/slug/:slug   # Anime by slug
POST   /api/anime/sync/:id     # Sync from Anikoto
GET    /api/anime/search       # Search anime

POST   /api/auth/register      # User registration
POST   /api/auth/login         # User login
GET    /api/auth/me            # Current user

GET    /api/watchlist          # User's watchlist
POST   /api/watchlist/add/:id  # Add to watchlist
DELETE /api/watchlist/remove/:id # Remove from watchlist

PATCH  /api/progress/update    # Update viewing progress
POST   /api/progress/complete  # Mark episode complete
GET    /api/progress/continue-watching # Continue watching
```

## Security Considerations

1. **JWT Authentication**: Stateless auth with secure token handling
2. **Password Hashing**: bcrypt with salt rounds
3. **Environment Secrets**: All sensitive config in environment variables
4. **CORS Configuration**: Restrict allowed origins in production
5. **Input Validation**: Server-side validation on all inputs
6. **Rate Limiting**: Prevent API abuse
7. **Iframe Sandbox**: Restrict embedded content permissions
8. **Origin Validation**: Verify postMessage origins

## Design System

### Color Palette
- **Primary**: Midnight Navy (#0a0e27), Deep Ocean (#1e3556), Navy (#152240)
- **Secondary**: Silver (#c4c9d4), Light Grey (#f0f2f5)
- **Accent**: Blue (#60a5fa)

### Glassmorphism
- Frosted glass panels with backdrop blur
- Subtle borders and shadows
- Hover state transitions

### Typography
- Inter font family
- Careful hierarchy with display and body fonts

## Future Considerations

- Native Android app (React Native or Kotlin)
- Android TV app
- Personalization engine
- Additional content providers
- Advanced caching strategies
- CDN for video delivery
