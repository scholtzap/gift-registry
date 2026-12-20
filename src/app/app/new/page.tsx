import { cookies } from "next/headers";
import { HubScreen } from "@/components/screens/hub";
import { readSession, SESSION_COOKIE } from "@/server/auth/session";
import { getAppDb } from "@/server/db/client";

/** Create form, even when a session would otherwise show the circle list. A signed-in person
 *  gets their own name and email filled in and no "open my circles" door: they are already in. */
export const dynamic = "force-dynamic";

export default async function NewCirclePage() {
  const basePath = process.env.PINATA_BASE_PATH ?? "";
  const jar = await cookies();
  const session = readSession(jar.get(SESSION_COOKIE)?.value);
  const user = session
    ? await getAppDb().prisma.user.findUnique({ where: { id: session.userId }, select: { displayName: true, email: true } })
    : null;
  if (!user) return <HubScreen basePath={basePath} />;
  return (
    <HubScreen
      basePath={basePath}
      signedIn
      initial={{ name: user.displayName ?? undefined, email: user.email ?? undefined }}
    />
  );
}
