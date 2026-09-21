import { NextResponse } from "next/server";
import { db } from "@/db";
import { SAMPLE_DATA_SOURCE } from "@/db/constants";
import { commodityClassifications, railRoutes, tariffs, tariffSources, terminalCharges, terminals, transportRates } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [terminalRows, routeRows, tariffRows, chargeRows, commodityRows, rateRows, sourceRows] = await Promise.all([
      db.select().from(terminals),
      db.select().from(railRoutes),
      db.select().from(tariffs),
      db.select().from(terminalCharges),
      db.select().from(commodityClassifications),
      db.select().from(transportRates),
      db.select().from(tariffSources),
    ]);

    return NextResponse.json({
      dataSource: SAMPLE_DATA_SOURCE,
      terminals: terminalRows,
      routes: routeRows,
      tariffs: tariffRows,
      terminalCharges: chargeRows,
      commodities: commodityRows,
      transportRates: rateRows,
      tariffSources: sourceRows,
    });
  } catch (error) {
    console.error("Unable to load network data", error);
    return NextResponse.json({ error: "Unable to load network data" }, { status: 500 });
  }
}
