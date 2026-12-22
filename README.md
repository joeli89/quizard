# Quizard

A live quiz for a shared host screen and teams answering on their phones.

## Run locally

Install dependencies with `npm install`, set `QUIZ_EDITOR_PASSWORD` in `.env.local`, and run `netlify dev` after linking a Netlify site. The game and images use Netlify Blobs.

## Deploy

Connect this repository to Netlify. The build command is `npm run build`. Set the `QUIZ_EDITOR_PASSWORD` environment variable in Netlify before launching a quiz.

Quizzes created in the previous site's browser storage do not automatically move to a different domain. Export them from the original site and import them into this one after deployment. Old uploaded images are copied into this site's Blob store when first viewed.
