import { auth as clerkAuth } from "@clerk/nextjs/server";

export async function auth() {
  // Check if we are in Development mode AND specifically configured to skip auth
  if (process.env.NODE_ENV === 'development' && process.env.SKIP_AUTH === 'true') {
    const devUserId = process.env.DEV_USER_ID;
    if (!devUserId) {
      throw new Error("SKIP_AUTH is true, but DEV_USER_ID is not set in environment variables.");
    }
    
    // Return a mocked auth object compatible with what we use
    return {
      userId: devUserId,
      sessionId: 'dev_session',
      getToken: async () => 'dev_token',
    };
  }

  // Otherwise, use real Clerk auth
  return clerkAuth();
}
