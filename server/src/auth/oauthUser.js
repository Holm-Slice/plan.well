import { prisma } from "../prisma.js";

/* Finds the user linked to a given provider identity, linking it to an
   existing email-matched account or creating a new user if neither exists. */
export async function findOrCreateOAuthUser({
  provider,
  providerAccountId,
  email,
  name,
}) {
  const existingLink = await prisma.oAuthAccount.findUnique({
    where: { provider_providerAccountId: { provider, providerAccountId } },
    include: { user: true },
  });
  if (existingLink) return existingLink.user;

  if (!email) {
    throw new Error(`${provider} did not provide an email for this account`);
  }

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name },
  });

  await prisma.oAuthAccount.create({
    data: { userId: user.id, provider, providerAccountId },
  });

  return user;
}
