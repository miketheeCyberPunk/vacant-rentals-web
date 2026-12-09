
# VACANT RENTALS

VACANT RENTALS is a Kenyan rental marketplace designed to connect house hunters with landlords and property managers.

## Features

- Browse available rental properties across Kenya.
- Search for vacant rental units.
- View property details, photos and rental prices.
- Contact landlords and property managers.
- Register and log in securely.
- Landlords can add properties and manage rental units.
- Registered users can submit property reviews.
- Users can submit website feedback.
- Property reviews are subject to approval.

## Technology

- Next.js
- TypeScript
- Tailwind CSS
- Supabase

## Running Locally

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Environment Variables

Create a `.env.local` file in the project root and configure:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Never commit your private environment variables or Supabase secret keys.

## Production Build

Run:

```bash
npm run build
```

## Project

VACANT RENTALS — Making house hunting easier across Kenya.
