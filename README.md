# Sifter 7

A retro System 7-style task tracker built with Next.js, TypeScript, Turso, and Clerk.

## Prerequisites

*   **Node.js**: v23.10.0 (as specified in `.nvmrc`)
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
    
    Open `.env.local` and populate the following variables:
    *   **Clerk Keys**: Found in your Clerk Dashboard > API Keys.
    *   **Turso Credentials**:
        *   Create a database: `turso db create sifter-db`
        *   Get URL: `turso db show sifter-db --url`
        *   Get Token: `turso db tokens create sifter-db`

3.  **Initialize the Database**
    Run the migration script to create the necessary tables (`tasks`, `projects`, `people`, `_migrations`) in your Turso database.
    
    ```bash
    yarn db:migrate
    ```

## Running the Application

### Development Mode
```bash
yarn dev
```
Open [http://localhost:3000](http://localhost:3000) to view the app.

### Authentication Bypass (Local Dev Only)
To work offline or skip the Clerk login flow during development:

1.  Open `.env.local`.
2.  Set `SKIP_AUTH=true`.
3.  Set `DEV_USER_ID=your_custom_id`.
4.  Restart the dev server.

The app will now load using the specified `DEV_USER_ID` without contacting Clerk.

## Deployment

This project is optimized for Vercel.

1.  Push code to GitHub.
2.  Import project into Vercel.
3.  Add the environment variables (`TURSO_*` and `CLERK_*`) in the Vercel Project Settings.
4.  Deploy.
