import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { USER_ESTIMATE_DATA_SOURCE } from "@/db/constants";
import { calculateFreight, type FreightInput } from "@/lib/freight-calculator";
import { shipments } from "@/db/schema";

export const dynamic = "force-dynamic";

function numberOrNull(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function readInput(body: Record<string, unknown>): FreightInput {
  const weight = numberOrNull(body.weight ?? body.weightMt);
  const volume = numberOrNull(body.volume ?? body.volumeCbm);
  const containers = numberOrNull(body.containers ?? body.containerCount);
  return {
    origin: String(body.origin ?? ""),
    destination: String(body.destination ?? ""),
    cargo: String(body.cargo ?? body.cargoType ?? ""),
    weight: weight ?? Number.NaN,
    volume: volume ?? Number.NaN,
    container: String(body.container ?? body.containerType ?? ""),
    containers: containers === null ? Number.NaN : Math.round(containers),
    classification: body.classification === "Hazardous" || body.cargoClassification === "Hazardous" ? "Hazardous" : "Non-hazardous",
    deliveryDate: body.deliveryDate ? String(body.deliveryDate) : undefined,
    priority: body.priority === "Economy" || body.priority === "Expedited" ? body.priority : "Standard",
  };
}

export async function GET() {
  try {
    const rows = await db.select().from(shipments).orderBy(desc(shipments.createdAt)).limit(20);
    return NextResponse.json({ shipments: rows });
  } catch (error) {
    console.error("Unable to load shipments", error);
    return NextResponse.json({ error: "Unable to load shipment history" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const input = readInput(body);
    const calculation = await calculateFreight(input);
    const requestedRoute = typeof body.routeOption === "string" ? body.routeOption : "AI Recommended";
    const route = calculation.routes.find((candidate) => candidate.name === requestedRoute) ?? calculation.routes[2];

    const [saved] = await db.insert(shipments).values({
      origin: input.origin,
      destination: input.destination,
      cargoType: input.cargo,
      weightMt: input.weight.toFixed(2),
      volumeCbm: input.volume.toFixed(2),
      containerType: input.container,
      containerCount: input.containers,
      cargoClassification: input.classification,
      deliveryDate: input.deliveryDate ?? null,
      priority: input.priority,
      routeOption: route.name,
      estimatedTotal: route.cost.toFixed(2),
      costPerTonne: route.costPerTonne.toFixed(2),
      costPerContainer: (route.cost / input.containers).toFixed(2),
      calculationSnapshot: calculation,
      dataSource: USER_ESTIMATE_DATA_SOURCE,
    }).returning();

    return NextResponse.json({ shipment: saved }, { status: 201 });
  } catch (error) {
    console.error("Unable to save shipment", error);
    const message = error instanceof Error ? error.message : "Unable to save shipment";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
