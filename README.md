# Sifter 7

A retro System 7-style task tracker built with Next.js, TypeScript, Turso, and Clerk.

![Screenshot](./screenshot.png)

## Prerequisites

*   **Node.js**: v23.10.0
*   **Yarn**: Package manager
*   **Turso Account**: For the SQLite database
*   **Clerk Account**: For authentication

## Setup & Installation

1.  **Install Dependencies**
    ```bash
    yarn install
    ```

2.  **Environment Configuration**
    Copy the example environment file:
    ```bash
    cp .env.example .env.local
    ```
    
    Open `.env.local` and populate:
    *   **Clerk**: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
    *   **Turso**: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`

3.  **Initialize Database**
    Run migrations to create tables:
    ```bash
    yarn db:migrate
    ```

## Running

*   **Dev**: `yarn dev`
*   **Offline Dev**: Set `SKIP_AUTH=true` in `.env.local`.

## Syncing Local Dev with Prod Data
**Why are my tasks different?**
Clerk assigns you a unique User ID (e.g. `user_2xM9...`) which is different from your email address. The database stores tasks under this User ID. When using `SKIP_AUTH=true` locally, the app uses whatever you type in `DEV_USER_ID`, which is often your email, creating a mismatch.

To see your production data locally:
1.  Go to your **Clerk Dashboard > Users**.
2.  Copy the **User ID** (begins with `user_`) for your account.
3.  Open `.env.local`.
4.  Set `SKIP_AUTH=true`.
5.  Set `DEV_USER_ID=user_2xM9...` (paste the ID).
6.  Restart your dev server.

## Troubleshooting Vercel Deployment

If you see an error screen or the app stays on the login page:

1.  **Environment Variables**: Ensure all 4 variables (Clerk keys + Turso keys) are added in Vercel Project Settings.
2.  **Database Connection**: If you see a "Bomb" error icon, it means the app cannot talk to Turso. Check the `TURSO_DATABASE_URL`.
3.  **Migrations**: The app expects tables (`tasks`, `projects`, etc.). You must run the migration script. Since you cannot run `yarn db:migrate` easily on Vercel's ephemeral instances without configuring build commands, **run it locally** pointing to your remote Turso DB:
    
    ```bash
    # Locally, with .env.local pointing to remote Turso
    yarn db:migrate
    ```
    
    This updates the remote database structure used by your Vercel deployment.
