# Cliploom Frontend (`clip-fe`)

Next.js creator workspace frontend for Cliploom. This repository owns the frontend UI and communicates with the FastAPI backend in the `clipp` repository.

## Repository Responsibilities

- **`clip-fe` (this repo):** Next.js App Router frontend, UI components, styling, and API client (`src/lib/api-client.ts`).
- **`clipp`:** FastAPI backend (`backend/`) providing project persistence, media storage, and ingestion APIs.

## Environment Variables

Copy `.env.example` to `.env.local` if you need to customize the backend URL:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

- `NEXT_PUBLIC_API_BASE_URL` defaults to `http://localhost:8000` when unset.

## Development

1. Install dependencies:
   ```bash
   npm ci
   ```
2. Start the FastAPI backend from the `clipp` repository on `http://localhost:8000`.
3. Start the frontend development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start the Next.js development server (`http://localhost:3000`)
- `npm run build` — Create a production build (`next build --webpack`)
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
- `npx tsc --noEmit` — Run TypeScript type checking
