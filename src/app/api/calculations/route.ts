import { NextResponse } from "next/server";
import { calculateFreight, type FreightInput } from "@/lib/freight-calculator";

export const dynamic = "force-dynamic";

function numberValue(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const weight = numberValue(body.weight);
    const volume = numberValue(body.volume);
    const containers = numberValue(body.containers);
    const input: FreightInput = {
      origin: String(body.origin ?? ""),
      destination: String(body.destination ?? ""),
      cargo: String(body.cargo ?? ""),
      weight: weight ?? Number.NaN,
      volume: volume ?? Number.NaN,
      container: String(body.container ?? ""),
      containers: containers === null ? Number.NaN : Math.round(containers),
      classification: body.classification === "Hazardous" ? "Hazardous" : "Non-hazardous",
      deliveryDate: body.deliveryDate ? String(body.deliveryDate) : undefined,
      priority: body.priority === "Economy" || body.priority === "Expedited" ? body.priority : "Standard",
    };
    const calculation = await calculateFreight(input);
    return NextResponse.json({ calculation });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to calculate freight";
    console.error("Freight calculation failed", error);
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
