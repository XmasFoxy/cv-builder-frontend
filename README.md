# CV Builder

CV Builder helps employees maintain a professional profile and build CVs.

- Sign up, sign in, verify your email, and reset or change your password.
- Search the employee directory by first name, last name, or email. Sort results and jump to a specific page.
- Edit your profile, upload an avatar, and manage your skills and languages.
- Create and edit CVs, manage their skills and projects, preview them, and export them as PDFs.
- Switch between light and dark themes and choose an interface language.

## Dependencies

- **Next.js, React, and TypeScript** for the application, routing, and server rendering.
- **GraphQL and Apollo Client** for API requests, and **Zustand** for shared interface state.
- **shadcn/ui, Base UI, Tailwind CSS, and Lucide** for components, styles, and icons.
- **React Hook Form and Zod** for forms and validation.
- **Vitest, React Testing Library, and jsdom** for unit tests, and **ESLint** for linting.

See [package.json](package.json) for the full list of packages and versions.

## Run locally

1. Install Node.js 24 with npm.
2. Follow the [CV Builder backend setup guide](https://github.com/innowise-frontend/cv-backend/blob/0317d13/README.md) to start the backend and PostgreSQL. For a new local database, run `pnpm run backup` from the backend repository to restore the bundled data.
3. Create `.env.local` in the frontend repository root and set the GraphQL endpoint. Update the port if your backend uses a different one.

   ```dotenv
   NEXT_PUBLIC_GRAPHQL_URL=http://localhost:3001/api/graphql
   ```

4. Install the dependencies and start the development server.

   ```sh
   npm ci
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) to create an account or sign in.

Set `SMTP_URL` and `MAIL_FROM` in the backend environment for verification and password reset emails. The backend uses `CLOUDINARY_URL` for avatar uploads and `CHROME_WS` for PDF exports.

For local development without Cloudinary, start the bundled avatar storage service from PowerShell.

```powershell
$env:LOCAL_AVATAR_SECRET = 'local-development-secret'
$env:LOCAL_AVATAR_DIRECTORY = Join-Path $env:LOCALAPPDATA 'CVBuilder/avatars'
node scripts/local-avatar-storage.mjs
```

Run the backend on the same machine and set `CLOUDINARY_URL=cloudinary://cv-local:local-development-secret@cv-local?upload_prefix=http%3A%2F%2F127.0.0.1%3A3023` in its environment. Use the same secret in both processes.

## Unit tests

After `npm ci`, run the test suite.

```sh
npm test
```

Unit tests run without a live API. Run `npm run lint` to check the code with ESLint.

## Production build

Set `NEXT_PUBLIC_GRAPHQL_URL` before building. The endpoint must be reachable from the Next.js server and the browser. Use an HTTPS API endpoint when serving the frontend over HTTPS.

```sh
npm ci
npm run build
npm start
```
