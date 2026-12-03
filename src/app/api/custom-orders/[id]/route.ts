import { hasAdminSession } from "@/lib/admin-session";
import { getCustomOrdersCollection } from "@/lib/mongodb";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id } = await context.params;
  let body: { status?: OrderStatus };
  try {
    body = (await request.json()) as { status?: OrderStatus };
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.status || !ORDER_STATUSES.includes(body.status)) {
    return Response.json({ error: "Invalid order status." }, { status: 400 });
  }

  const col = await getCustomOrdersCollection();
  const result = await col.updateOne({ id }, { $set: { status: body.status } });
  if (result.matchedCount === 0) {
    return Response.json({ error: "Custom order not found." }, { status: 404 });
  }
  return Response.json({ id, status: body.status });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id } = await context.params;
  const col = await getCustomOrdersCollection();
  await col.deleteOne({ id });
  return Response.json({ deleted: true });
}
