import {
  clearAdminSession,
  hasAdminSession,
  isAdminAuthConfigured,
  setAdminSession,
  verifyAdminCredentials,
} from "@/lib/admin-session";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ authenticated: await hasAdminSession() });
}

export async function POST(request: Request) {
  if (!isAdminAuthConfigured()) {
    return Response.json(
      {
        error: "Configure ADMIN_USERNAME, ADMIN_PASSWORD, and ADMIN_SESSION_SECRET on the server.",
      },
      { status: 503 },
    );
  }

  let credentials: unknown;
  try {
    credentials = await request.json();
  } catch {
    return Response.json({ error: "Invalid sign-in request." }, { status: 400 });
  }

  if (
    typeof credentials !== "object" ||
    credentials === null ||
    !("username" in credentials) ||
    !("password" in credentials) ||
    typeof credentials.username !== "string" ||
    typeof credentials.password !== "string"
  ) {
    return Response.json({ error: "Enter a username and password." }, { status: 400 });
  }

  const valid = verifyAdminCredentials(credentials.username, credentials.password);
  if (valid === null) {
    return Response.json({ error: "Admin authentication is not configured." }, { status: 503 });
  }
  if (!valid) {
    return Response.json({ error: "The username or password is incorrect." }, { status: 401 });
  }

  await setAdminSession();
  return Response.json({ authenticated: true });
}

export async function DELETE() {
  await clearAdminSession();
  return Response.json({ authenticated: false });
}
