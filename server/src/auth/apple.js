import jwt from "jsonwebtoken";
import jwksClient from "jwks-rsa";

export const appleEnabled = Boolean(process.env.APPLE_CLIENT_ID);

const client = jwksClient({ jwksUri: "https://appleid.apple.com/auth/keys" });

function getSigningKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    callback(null, key.getPublicKey());
  });
}

/* Verifies a Sign in with Apple identity token against Apple's published
   JWKS and returns the identity it attests to. */
export function verifyAppleIdToken(idToken) {
  return new Promise((resolve, reject) => {
    jwt.verify(
      idToken,
      getSigningKey,
      { audience: process.env.APPLE_CLIENT_ID, issuer: "https://appleid.apple.com" },
      (err, payload) => {
        if (err) return reject(err);
        resolve({ providerAccountId: payload.sub, email: payload.email });
      },
    );
  });
}
