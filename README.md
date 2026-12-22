# Quizard

A live quiz for a shared host screen and teams answering on their phones.

## Run locally

Install dependencies with `npm install`, set `QUIZ_EDITOR_PASSWORD` in `.env.local`, and run `netlify dev` after linking a Netlify site with Netlify Database enabled. The game API requires a database connection and images use Netlify Blobs.

## Deploy

Connect this repository to Netlify. The build command is `npm run build`, and Netlify Database applies the migration in `netlify/database/migrations/`. Set the `QUIZ_EDITOR_PASSWORD` environment variable in Netlify before launching a quiz.

Quizzes created in the previous site's browser storage do not automatically move to a different domain. Export them from the original site and import them into this one after deployment.
