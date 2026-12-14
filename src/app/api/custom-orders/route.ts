import { getCustomOrdersCollection } from "@/lib/mongodb";
import { MAX_TEAM_PLAYERS, MIN_TEAM_PLAYERS } from "@/lib/team-roster";
import type { CustomOrder } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  try {
    const col = await getCustomOrdersCollection();
    const customOrders = await col.find().sort({ createdAt: -1 }).limit(100).toArray();
    return Response.json({ customOrders });
  } catch (error) {
    console.error("GET /api/custom-orders error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load custom orders." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: { customOrder?: CustomOrder };
  try {
    body = (await request.json()) as { customOrder?: CustomOrder };
  } catch {
    return Response.json({ error: "Invalid custom order request." }, { status: 400 });
  }
  const order = body.customOrder;
  if (!order || !order.id || !order.teamName) {
    return Response.json({ error: "Custom order details are required." }, { status: 400 });
  }
  if (
    order.customizationType === "team" &&
    (!Array.isArray(order.members) ||
      order.members.length < MIN_TEAM_PLAYERS ||
      order.members.length > MAX_TEAM_PLAYERS ||
      order.members.some(
        (member) => !member || typeof member.name !== "string" || !member.name.trim(),
      ))
  ) {
    return Response.json(
      { error: `Team orders require ${MIN_TEAM_PLAYERS}-${MAX_TEAM_PLAYERS} named players.` },
      { status: 400 },
    );
  }

  try {
    const col = await getCustomOrdersCollection();
    await col.updateOne({ id: order.id }, { $setOnInsert: order }, { upsert: true });
    return Response.json({ customOrder: order }, { status: 201 });
  } catch (error) {
    console.error("POST /api/custom-orders error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not save custom order." }, { status: 503 });
  }
}
