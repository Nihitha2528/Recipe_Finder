# RecipeFinder — Smart Recipe Generator

RecipeFinder is a responsive full-stack recipe website. It recommends recipes from ingredients users already have using transparent JavaScript ingredient matching (not machine learning), and uses Supabase/PostgreSQL for recipe data, authentication, profiles, and per-user favorites.

## Project objectives

- Turn available ingredients into sorted recipe recommendations.
- Explain each recommendation with its exact matching and missing ingredients.
- Make browsing, filtering, and saving recipes work on mobile and desktop.
- Keep authentication and private favorites protected by Supabase Auth and row-level security.

## Features

- Add, remove, and quick-select multiple kitchen ingredients.
- Recommend recipes with a 40% or higher ingredient match; show match percentages and missing items.
- Search by recipe name or ingredient; filter by category, cooking time, difficulty, and vegetarian status.
- View recipe instructions, ingredient amounts, times, servings, and calories.
- Register, log in, log out, view a profile, and manage saved favorites.
- Browse recipes without an account; login is required for favorites.
- Seven standalone frontend pages and a modular Express REST API.

## Technologies

- Frontend: HTML5, CSS3, vanilla JavaScript, Font Awesome, Google Fonts.
- Backend: Node.js, Express, Supabase JavaScript client, REST.
- Database and auth: Supabase PostgreSQL, JSONB, Supabase Auth, RLS.
- Hosting: Render static site and web service.

## Project structure

```text
RecipeFinder/
├── frontend/
│   ├── index.html
│   ├── recipes.html
│   ├── recipe-details.html
│   ├── favorites.html
│   ├── login.html
│   ├── signup.html
│   ├── about.html
│   ├── css/
│   ├── js/
│   └── assets/
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   ├── config/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── middleware/
│   └── tests/
├── database/
│   ├── schema.sql
│   └── seed.sql
├── render.yaml
└── .gitignore
```

## Requirements

- Node.js 20 or newer and npm.
- A Supabase project for database and authentication.
- A Render account for deployment (optional for local development).

## Supabase setup

1. Create a Supabase project and open its SQL Editor.
2. Run `database/schema.sql` first, then run `database/seed.sql`. The seed script is repeatable and inserts 54 recipes.
3. In Supabase **Authentication → URL Configuration**, set the local site URL to `http://localhost:3000`. Add the local and deployed `login.html` URLs to the allowed redirect URLs.
4. In `backend`, copy `.env.example` to `.env`. Fill in `SUPABASE_URL` and the **server-only** `SUPABASE_SERVICE_ROLE_KEY` from Supabase project settings.
5. In `frontend/js/config.js`, set `supabaseUrl` and the **public anon/publishable key**. Never put the service-role key in frontend code.
6. `/api/health/supabase` checks that the backend can query the `recipes` table. It returns an unavailable status until the database is configured and the schema exists.

The schema creates public read access for recipes and categories, user-scoped RLS policies for profiles and favorites, and a profile-creation trigger for new auth users. The API independently validates each bearer token and scopes favorites to that authenticated user.

## Local development

From the project root in PowerShell:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
Set-Location .\backend
npm install
npm run dev
```

Configure both the backend `.env` and `frontend/js/config.js` before using Supabase-backed features. Open [http://localhost:3000](http://localhost:3000); the development Express server also serves the frontend. The frontend `apiBaseUrl` can remain empty for local same-origin use. Stop the server with Ctrl+C.

Run the local ingredient matching tests from `backend`:

```powershell
npm test
```

## Ingredient matching

The browser sends the selected ingredient names to `POST /api/recipes/recommend`. The API reads recipes from Supabase and compares normalized ingredient names in JavaScript:

```text
match percentage = matching required ingredients / total required ingredients × 100
```

Duplicate and blank ingredients are ignored. Results below 40% are excluded, then sorted by match percentage, popularity, and name. Each result includes `matchingIngredients`, `missingIngredients`, and `matchPercentage`. This is rule-based filtering, not AI or machine learning.

## REST API

All routes are served by the backend origin under `/api`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Backend status and Supabase configuration flag |
| GET | `/api/health/supabase` | Check Supabase connectivity and recipe table access |
| GET | `/api/recipes` | List/search/filter/sort recipes (`q`, `category`, `maxTime`, `difficulty`, `vegetarian`, `sort`) |
| GET | `/api/recipes/:id` | Get recipe details |
| GET | `/api/recipes/search?q=tomato` | Search recipe names, descriptions, and ingredients |
| POST | `/api/recipes/recommend` | Recommend from `{ "ingredients": ["tomato", "rice"] }` |
| GET | `/api/recipes/category/:category` | List recipes in one category |
| GET | `/api/categories` | List categories |
| GET | `/api/favorites` | List the signed-in user's favorites (Bearer token required) |
| POST | `/api/favorites` | Save `{ "recipeId": "..." }` (Bearer token required) |
| DELETE | `/api/favorites/:recipeId` | Remove a favorite (Bearer token required) |

## Render deployment

`render.yaml` defines an API web service and a static frontend. You can connect the repository as a Render Blueprint or create the services separately:

**Backend web service**

- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CLIENT_ORIGIN` (the deployed frontend origin), `NODE_ENV=production`. Render supplies `PORT`.

**Frontend static site**

- Root directory: `frontend`
- Build command: leave empty
- Publish directory: `.`
- In `frontend/js/config.js`, set `apiBaseUrl` to the backend service URL (no trailing slash), and set `supabaseUrl` and `supabaseAnonKey` to the public Supabase project settings. These are public client settings; keep the service role key exclusively in the backend environment.

Add the deployed frontend `login.html` URL to Supabase's allowed auth redirect URLs. Set the backend `CLIENT_ORIGIN` to the exact deployed frontend origin. The frontend must be configured with the deployed API URL before publishing.

## GitHub

The project includes a root `.gitignore` that excludes `.env` and `node_modules`. Create the GitHub repository under your account, then add its actual URL locally; no remote URL is assumed here:

```powershell
git init
git add .
git commit -m "Initial commit - RecipeFinder"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

Replace the placeholder with your repository's real URL. Do not commit `backend/.env` or any service-role key.
