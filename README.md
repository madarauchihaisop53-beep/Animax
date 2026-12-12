# Animax

> A premium anime streaming platform with Midnight Blue + Silver + Glassmorphism design.

![Animax](https://img.shields.io/badge/Animax-Premium-anigma?style=for-the-badge&logo=react&logoColor=white)
![Status](https://img.shields.io/badge/status-in%20development-505050?style=for-the-badge)

## Overview

Animax is a premium anime streaming super platform combining the best aspects of modern streaming with powerful anime discovery, personalization, and an exceptional viewing experience.

### Key Features
- 🎬 Discover and explore anime catalog
- 🔍 Search with alternative title support
- 🎭 Browse by genre and season
- 📺 Watch anime with SUB/DUB options
- 👁️‍🗨️ Track viewing progress
- 📋 Personal watchlists
- 🔄 Continue watching from where you left off
- 🚀 Responsive design for desktop, mobile, and tablet

## Design Direction

- **Theme**: Midnight Blue + Silver + Minimal Premium + Glassmorphism
- **Colors**: Midnight Navy, Deep Ocean Blue, Silver, Soft White
- **Style**: Frosted glass panels, translucent layers, cinematic feel

## Technology Stack

### Backend
- Node.js + Express.js
- TypeScript
- PostgreSQL (via Prisma)
- JWT authentication + bcrypt

### Frontend
- React 18
- Vite
- TypeScript
- Tailwind CSS
- React Router

### Infrastructure
- Vercel (hosting)
- Supabase (PostgreSQL database)
- External APIs: Anikoto, MegaPlay, AniList

## Project Structure

```
Animax/
├── backend/           # Express API server
│   ├── src/
│   │   ├── config/   # Environment config
│   │   ├── middleware/ # Auth middleware
│   │   ├── routes/   # API endpoints
│   │   ├── providers/ # External API adapters
│   │   └── ...
│   └── prisma/       # Database schema
│
├── frontend/          # React web application
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   └── ...
│   └── ...
│
└── docs/              # Documentation
```

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Supabase project (for database)

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your Supabase connection string
# Set DATABASE_URL, JWT_SECRET, etc.

# Generate Prisma client
npx prisma generate

# Apply database migrations
npx prisma migrate dev

# Start development server
npm run dev
```

The backend runs on `http://localhost:3001` by default.

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend runs on `http://localhost:3000` by default.

## API Providers

### Anikoto API
- **Base URL**: https://anikotoapi.site
- **Purpose**: Anime catalog + episode data
- **Rate Limit**: 60 requests / 120 seconds

### MegaPlay API
- **Base URL**: https://megaplay.buzz
- **Purpose**: Video playback embeds
- **Note**: Embed-only, uses iframe

### AniList API
- **Endpoint**: https://graphql.anilist.co
- **Purpose**: Metadata enrichment
- **Rate Limit**: 30 requests/minute (degraded)

## Development Roadmap

1. **Phase 0**: Research & Architecture ✅ Complete
2. **Phase 1**: Project Foundation ✅ Complete
3. **Phase 2**: Visual Experience (in progress)
4. **Phase 3**: Catalogue Integration
5. **Phase 4**: Playback Implementation
6. **Phase 5**: Accounts & Personalization
7. **Phase 6**: Optimization & Testing
8. **Phase 7**: Deployment

See `docs/ROADMAP.md` for detailed roadmap.

## Environment Variables

### Backend (.env)

```env
# Server
PORT=3001
NODE_ENV=development

# Database
DATABASE_URL=postgresql://...

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d

# External APIs
ANIKOTO_BASE_URL=https://anikotoapi.site
MEGAPLAY_BASE_URL=https://megaplay.buzz
ANILIST_ENDPOINT=https://graphql.anilist.co

# CORS
CORS_ORIGIN=*
```

## License

ISC

## Authors

Animax Team
