import { hasAdminSession } from "@/lib/admin-session";
import { getSettingsCollection } from "@/lib/mongodb";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import type { WebsiteSettings } from "@/lib/types";

export const runtime = "nodejs";

const SETTINGS_ID = "store-settings";

export async function GET() {
  try {
    const col = await getSettingsCollection();
    const doc = await col.findOne({ _id: SETTINGS_ID });
    if (!doc) return Response.json({ settings: DEFAULT_SETTINGS });
    const { _id: _omit, ...settings } = doc;
    void _omit;
    return Response.json({ settings: { ...DEFAULT_SETTINGS, ...settings } });
  } catch (error) {
    console.error("GET /api/settings error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load store settings." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  let body: Partial<WebsiteSettings>;
  try {
    body = (await request.json()) as Partial<WebsiteSettings>;
  } catch {
    return Response.json({ error: "Invalid settings request." }, { status: 400 });
  }

  try {
    const col = await getSettingsCollection();
    const existing = await col.findOne({ _id: SETTINGS_ID });
    const base = existing
      ? (({ _id: _omit, ...rest }) => (void _omit, rest))(existing)
      : DEFAULT_SETTINGS;
    const next: WebsiteSettings = { ...DEFAULT_SETTINGS, ...base, ...body };
    await col.updateOne({ _id: SETTINGS_ID }, { $set: next }, { upsert: true });
    return Response.json({ settings: next });
  } catch (error) {
    console.error("PUT /api/settings error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not save store settings." }, { status: 503 });
  }
}
