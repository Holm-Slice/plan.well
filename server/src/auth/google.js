import { OAuth2Client } from "google-auth-library";

export const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID);

const client = googleEnabled
  ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
  : null;

/* Verifies a Google ID token (obtained client-side via Google Identity
   Services) and returns the identity it attests to. Throws on any
   verification failure — expired, wrong audience, bad signature, etc. */
export async function verifyGoogleIdToken(idToken) {
  const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  return {
    providerAccountId: payload.sub,
    email: payload.email,
    name: payload.name,
  };
}
