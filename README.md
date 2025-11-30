# Sifter 7

A retro System 7-style task tracker built with Next.js, TypeScript, Turso, and Clerk.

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
If you want to access your real production data locally without logging in via Clerk (or to debug specifically as that user):

1.  Open the production app in your browser and log in.
2.  Click the Apple () menu in the top left.
3.  Click the item labeled **"ID: user_..."**. It will copy your User ID to the clipboard.
4.  Open `.env.local`.
5.  Set `SKIP_AUTH=true`.
6.  Paste the ID into `DEV_USER_ID`.
7.  Restart your dev server. You are now "impersonating" your production user locally.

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
