import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";

/** Returns a 401 response when the caller isn't a signed-in admin. */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await getAdminSession();
  return session ? null : NextResponse.json({ error: "Unauthorised" }, { status: 401 });
}
