# CraftCV

**CraftCV** is a resume and cover-letter builder designed to help job seekers prepare application documents and keep track of their job search.

The application includes:

- Resume creation with a live preview
- Customizable resume templates
- Matching cover-letter creation
- PDF export for A4 and US Letter page sizes
- A visual job application tracker

## Tech stack

- React 19 and TypeScript
- Vite
- Tailwind CSS
- Express server
- PDF generation with jsPDF
- PDF and image processing libraries

## Run locally

Requirements: Bun or Node.js.

Using Bun:

```bash
git clone https://github.com/miki8013/CraftCV.git
cd CraftCV
bun install
bun run dev
```

Or using npm:

```bash
npm install
npm run dev
```

The development server starts on port 3000 by default. Set `PORT` to use a different port.

## Build and checks

```bash
npm run build
npm run lint
```

To preview a production build:

```bash
npm run preview
```

## Health endpoint

The Express server exposes:

```text
GET /api/health
```

It returns a JSON status and timestamp.

## Configuration

The server loads environment variables from a local `.env` file. Do not commit API keys, access tokens, or other secrets.

## Project

- Repository: https://github.com/miki8013/CraftCV
- Developer: [Michael Wassie](https://github.com/miki8013)
