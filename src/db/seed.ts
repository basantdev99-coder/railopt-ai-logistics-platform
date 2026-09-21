import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { SAMPLE_DATA_SOURCE } from "./constants";
import {
  cities,
  commodityClassifications,
  terminals,
  containerTypes,
  ports,
  railRoutes,
  shipments,
  surcharges,
  tariffs,
  tariffSources,
  taxes,
  terminalCharges,
  transportRates,
} from "./schema";

const sampleDate = "2026-04-01";

const citySeed = [
  { name: "Mumbai", state: "Maharashtra", latitude: "19.076000", longitude: "72.877700", isMajorPort: true, firstMileKm: "42.00", lastMileKm: "48.00" },
  { name: "Delhi", state: "Delhi NCR", latitude: "28.613900", longitude: "77.209000", isMajorPort: false, firstMileKm: "34.00", lastMileKm: "38.00" },
  { name: "Ahmedabad", state: "Gujarat", latitude: "23.022500", longitude: "72.571400", isMajorPort: false, firstMileKm: "39.00", lastMileKm: "44.00" },
  { name: "Bengaluru", state: "Karnataka", latitude: "12.971600", longitude: "77.594600", isMajorPort: false, firstMileKm: "38.00", lastMileKm: "42.00" },
  { name: "Chennai", state: "Tamil Nadu", latitude: "13.082700", longitude: "80.270700", isMajorPort: true, firstMileKm: "32.00", lastMileKm: "36.00" },
  { name: "Kolkata", state: "West Bengal", latitude: "22.572600", longitude: "88.363900", isMajorPort: true, firstMileKm: "46.00", lastMileKm: "52.00" },
  { name: "Pune", state: "Maharashtra", latitude: "18.520400", longitude: "73.856700", isMajorPort: false, firstMileKm: "36.00", lastMileKm: "40.00" },
  { name: "Hyderabad", state: "Telangana", latitude: "17.385000", longitude: "78.486700", isMajorPort: false, firstMileKm: "41.00", lastMileKm: "45.00" },
];

const terminalSeed = [
  { name: "Dronagiri Node", stationCode: "DRNR", city: "Mumbai", state: "Maharashtra", latitude: "18.940000", longitude: "72.950000", services: ["Rail dispatch", "Stuffing & de-stuffing", "Bonded storage"], connectivity: ["Western DFC", "JNPT road link"] },
  { name: "Tughlakabad ICD", stationCode: "TKD", city: "Delhi", state: "Delhi NCR", latitude: "28.500000", longitude: "77.280000", services: ["Rail dispatch", "Customs clearance", "Empty repositioning"], connectivity: ["Western DFC", "Northern rail grid"] },
  { name: "Khodiyar ICD", stationCode: "KHDB", city: "Ahmedabad", state: "Gujarat", latitude: "23.100000", longitude: "72.610000", services: ["Rail dispatch", "Container repair", "Storage"], connectivity: ["Western DFC", "Mundra road link"] },
  { name: "Whitefield ICD", stationCode: "WFD", city: "Bengaluru", state: "Karnataka", latitude: "13.050000", longitude: "77.750000", services: ["Rail dispatch", "Domestic cargo", "Storage"], connectivity: ["South West mainline"] },
  { name: "Tondiarpet ICD", stationCode: "TPTY", city: "Chennai", state: "Tamil Nadu", latitude: "13.130000", longitude: "80.290000", services: ["Rail dispatch", "Port gateway", "Customs clearance"], connectivity: ["East Coast corridor", "Chennai Port"] },
  { name: "Majerhat ICD", stationCode: "MJH", city: "Kolkata", state: "West Bengal", latitude: "22.510000", longitude: "88.310000", services: ["Rail dispatch", "Port gateway", "Storage"], connectivity: ["East-West trunk", "Kolkata Port"] },
  { name: "Talegaon ICD", stationCode: "TGN", city: "Pune", state: "Maharashtra", latitude: "18.680000", longitude: "73.680000", services: ["Rail dispatch", "Domestic cargo", "Storage"], connectivity: ["Western DFC", "South West mainline"] },
  { name: "Sanathnagar ICD", stationCode: "SNF", city: "Hyderabad", state: "Telangana", latitude: "17.450000", longitude: "78.430000", services: ["Rail dispatch", "Container repair", "Storage"], connectivity: ["North-South trunk", "South West mainline"] },
];

const portSeed = [
  { name: "Jawaharlal Nehru Port", code: "JNPT", city: "Mumbai", latitude: "18.950000", longitude: "72.950000" },
  { name: "Mundra Port", code: "MUNDRA", city: "Ahmedabad", latitude: "22.740000", longitude: "69.710000" },
  { name: "Chennai Port", code: "CHPT", city: "Chennai", latitude: "13.100000", longitude: "80.300000" },
  { name: "Kolkata Port", code: "KOPT", city: "Kolkata", latitude: "22.550000", longitude: "88.320000" },
];

const explicitRouteSeed = [
  { origin: "DRNR", destination: "TKD", railDistanceKm: 1384, roadDistanceKm: 1450, transitHours: 42, roadTransitHours: 34, transfers: 1, corridor: "Western DFC · NCR link" },
  { origin: "DRNR", destination: "KHDB", railDistanceKm: 520, roadDistanceKm: 548, transitHours: 18, roadTransitHours: 14, transfers: 0, corridor: "Western DFC" },
  { origin: "TKD", destination: "KHDB", railDistanceKm: 934, roadDistanceKm: 980, transitHours: 30, roadTransitHours: 24, transfers: 1, corridor: "Western DFC" },
  { origin: "WFD", destination: "TPTY", railDistanceKm: 360, roadDistanceKm: 345, transitHours: 14, roadTransitHours: 10, transfers: 0, corridor: "South corridor" },
  { origin: "TPTY", destination: "MJH", railDistanceKm: 1660, roadDistanceKm: 1670, transitHours: 49, roadTransitHours: 39, transfers: 1, corridor: "East Coast corridor" },
  { origin: "TGN", destination: "TKD", railDistanceKm: 1450, roadDistanceKm: 1420, transitHours: 44, roadTransitHours: 35, transfers: 1, corridor: "Western DFC · NCR link" },
  { origin: "SNF", destination: "WFD", railDistanceKm: 570, roadDistanceKm: 570, transitHours: 18, roadTransitHours: 14, transfers: 0, corridor: "South West mainline" },
];

const containerSeed = [
  { code: "20STD", name: "20' Standard", maxWeightMt: "28.00", maxVolumeCbm: "33.00", equipmentChargePerContainer: "2500.00", description: "Best for dense cargo" },
  { code: "40STD", name: "40' Standard", maxWeightMt: "28.00", maxVolumeCbm: "58.00", equipmentChargePerContainer: "2800.00", description: "Balanced general purpose" },
  { code: "40HC", name: "40' High Cube", maxWeightMt: "28.00", maxVolumeCbm: "67.00", equipmentChargePerContainer: "2900.00", description: "Best for high-volume cargo" },
  { code: "40RF", name: "40' Reefer", maxWeightMt: "26.00", maxVolumeCbm: "67.00", equipmentChargePerContainer: "6200.00", description: "Temperature controlled" },
  { code: "OT40", name: "Open Top", maxWeightMt: "28.00", maxVolumeCbm: "65.00", equipmentChargePerContainer: "3600.00", description: "Oversized loading" },
];

const commoditySeed = [
  { name: "Steel coils", railMultiplier: "1.080", handlingMultiplier: "1.080", hazardous: false },
  { name: "Automotive parts", railMultiplier: "1.020", handlingMultiplier: "1.020", hazardous: false },
  { name: "Consumer goods", railMultiplier: "0.980", handlingMultiplier: "0.980", hazardous: false },
  { name: "Chemicals", railMultiplier: "1.140", handlingMultiplier: "1.140", hazardous: true },
  { name: "Agricultural products", railMultiplier: "0.980", handlingMultiplier: "0.980", hazardous: false },
];

const transportRateSeed = [
  { code: "first_mile_fixed_per_container", mode: "ROAD", component: "first-mile fixed charge", value: "4200.0000", unit: "INR/container" },
  { code: "first_mile_distance_per_km_container", mode: "ROAD", component: "first-mile distance charge", value: "38.0000", unit: "INR/km/container" },
  { code: "last_mile_fixed_per_container", mode: "ROAD", component: "last-mile fixed charge", value: "4200.0000", unit: "INR/container" },
  { code: "last_mile_distance_per_km_container", mode: "ROAD", component: "last-mile distance charge", value: "38.0000", unit: "INR/km/container" },
  { code: "handling_per_container", mode: "RAIL", component: "cargo handling", value: "2100.0000", unit: "INR/container" },
  { code: "road_freight_per_tonne_km", mode: "ROAD", component: "line-haul freight", value: "3.0500", unit: "INR/tonne-km" },
  { code: "rail_emission_factor", mode: "RAIL", component: "emissions", value: "0.0240", unit: "kg CO2e/tonne-km" },
  { code: "road_emission_factor", mode: "ROAD", component: "emissions", value: "0.1050", unit: "kg CO2e/tonne-km" },
  { code: "hazardous_multiplier", mode: "ALL", component: "hazardous cargo multiplier", value: "1.2400", unit: "multiplier" },
  { code: "priority_economy_multiplier", mode: "ALL", component: "priority multiplier", value: "0.9600", unit: "multiplier" },
  { code: "priority_standard_multiplier", mode: "ALL", component: "priority multiplier", value: "1.0000", unit: "multiplier" },
  { code: "priority_expedited_multiplier", mode: "ALL", component: "priority multiplier", value: "1.0500", unit: "multiplier" },
];

const strategySeed = [
  { name: "Cheapest", railOffsetKm: 35, roadOffsetKm: 22, railHourOffset: 6, roadHourOffset: 4, transferOffset: 1, tariffRate: "2.2700" },
  { name: "Fastest", railOffsetKm: -48, roadOffsetKm: -38, railHourOffset: -8, roadHourOffset: -6, transferOffset: -1, tariffRate: "2.7800" },
  { name: "AI Recommended", railOffsetKm: 0, roadOffsetKm: 0, railHourOffset: 0, roadHourOffset: 0, transferOffset: 0, tariffRate: "2.4200" },
] as const;

function createRouteSeed() {
  const explicitByPair = new Map(explicitRouteSeed.flatMap((route) => [
    [`${route.origin}-${route.destination}`, route],
    [`${route.destination}-${route.origin}`, route],
  ]));

  return terminalSeed.flatMap((originTerminal, originIndex) => terminalSeed.slice(originIndex + 1).flatMap((destinationTerminal) => {
    const explicit = explicitByPair.get(`${originTerminal.stationCode}-${destinationTerminal.stationCode}`);
    const fallbackRailDistance = Math.max(320, Math.round(Math.hypot(Number(originTerminal.latitude) - Number(destinationTerminal.latitude), Number(originTerminal.longitude) - Number(destinationTerminal.longitude)) * 132));
    const base = explicit ?? {
      origin: originTerminal.stationCode,
      destination: destinationTerminal.stationCode,
      railDistanceKm: fallbackRailDistance,
      roadDistanceKm: Math.round(fallbackRailDistance * 1.04),
      transitHours: Math.max(12, Math.round(fallbackRailDistance / 34)),
      roadTransitHours: Math.max(10, Math.round(fallbackRailDistance / 44)),
      transfers: fallbackRailDistance > 1200 ? 2 : fallbackRailDistance > 600 ? 1 : 0,
      corridor: "National rail network",
    };

    return strategySeed.map((strategy) => ({
      routeName: `${originTerminal.name}–${destinationTerminal.name} · ${strategy.name}`,
      origin: originTerminal.stationCode,
      destination: destinationTerminal.stationCode,
      railDistanceKm: Math.max(240, base.railDistanceKm + strategy.railOffsetKm),
      roadDistanceKm: Math.max(260, base.roadDistanceKm + strategy.roadOffsetKm),
      transitHours: Math.max(10, base.transitHours + strategy.railHourOffset),
      roadTransitHours: Math.max(8, base.roadTransitHours + strategy.roadHourOffset),
      transfers: Math.max(0, base.transfers + strategy.transferOffset),
      corridor: base.corridor,
      routeStrategy: strategy.name,
      tariffRate: strategy.tariffRate,
    }));
  }));
}

async function seed() {
  await db.transaction(async (tx) => {
    // Delete only labeled sample rows. User-created estimates remain intact.
    await tx.delete(shipments).where(eq(shipments.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(tariffs).where(eq(tariffs.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(terminalCharges).where(eq(terminalCharges.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(surcharges).where(eq(surcharges.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(taxes).where(eq(taxes.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(transportRates).where(eq(transportRates.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(railRoutes).where(eq(railRoutes.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(ports).where(eq(ports.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(terminals).where(eq(terminals.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(containerTypes).where(eq(containerTypes.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(commodityClassifications).where(eq(commodityClassifications.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(tariffSources).where(eq(tariffSources.dataSource, SAMPLE_DATA_SOURCE));
    await tx.delete(cities).where(eq(cities.dataSource, SAMPLE_DATA_SOURCE));

    await tx.insert(tariffSources).values([
      {
        publisher: "Container Corporation of India Ltd. (CONCOR)",
        title: "Official CONCOR tariff matrix publication",
        sourceUrl: "https://www.concorindia.co.in/assets/pdf/tariff.pdf",
        sourceType: "Official CONCOR PDF",
        scope: "Terminal pair and network tariff references; not a universal live price API",
        retrievedOn: new Date().toISOString().slice(0, 10),
        verificationStatus: "Reference only",
        notes: "Official publication is registered for auditability. A route, terminal, container, cargo and effective-date match must be verified before importing values into the calculator.",
        dataSource: SAMPLE_DATA_SOURCE,
      },
      {
        publisher: "Container Corporation of India Ltd. (CONCOR)",
        title: "First-mile / last-mile transporter empanelment model",
        sourceUrl: "https://www.concorindia.co.in/assets/pdf/MRDocument_FMLM.pdf",
        sourceType: "Official CONCOR PDF",
        scope: "Procurement and bidding model for road connectivity; not a fixed customer rate card",
        retrievedOn: new Date().toISOString().slice(0, 10),
        verificationStatus: "Reference only",
        notes: "The document describes competitive bidding and terminal-specific SORs. It does not provide one universal first-mile or last-mile rate for all lanes.",
        dataSource: SAMPLE_DATA_SOURCE,
      },
      {
        publisher: "Container Corporation of India Ltd. (CONCOR)",
        title: "Empty container freight discount circular",
        sourceUrl: "https://concorindia.co.in/assets/pdf/MTFRT.pdf",
        sourceType: "Official CONCOR PDF",
        scope: "Empty-container rail freight discount scheme only",
        retrievedOn: new Date().toISOString().slice(0, 10),
        verificationStatus: "Reference only",
        notes: "Scope is limited to empty-container repositioning and cannot be used as the loaded-shipment rate basis.",
        dataSource: SAMPLE_DATA_SOURCE,
      },
    ]);

    const cityRows = await tx.insert(cities).values(citySeed.map((city) => ({ ...city, dataSource: SAMPLE_DATA_SOURCE }))).returning({ id: cities.id, name: cities.name });
    const cityIds = Object.fromEntries(cityRows.map((city) => [city.name, city.id]));

    const terminalRows = await tx.insert(terminals).values(terminalSeed.map((terminal) => ({
      name: terminal.name,
      stationCode: terminal.stationCode,
      cityId: cityIds[terminal.city],
      state: terminal.state,
      latitude: terminal.latitude,
      longitude: terminal.longitude,
      services: terminal.services,
      connectivity: terminal.connectivity,
      dataSource: SAMPLE_DATA_SOURCE,
    }))).returning({ id: terminals.id, stationCode: terminals.stationCode });
    const terminalIds = Object.fromEntries(terminalRows.map((terminal) => [terminal.stationCode, terminal.id]));

    await tx.insert(ports).values(portSeed.map((port) => ({
      name: port.name,
      code: port.code,
      cityId: cityIds[port.city],
      latitude: port.latitude,
      longitude: port.longitude,
      dataSource: SAMPLE_DATA_SOURCE,
    })));

    const routeSeed = createRouteSeed();
    const routeRows = await tx.insert(railRoutes).values(routeSeed.map((route) => ({
      routeName: route.routeName,
      originTerminalId: terminalIds[route.origin],
      destinationTerminalId: terminalIds[route.destination],
      railDistanceKm: route.railDistanceKm,
      roadDistanceKm: route.roadDistanceKm,
      transitHours: route.transitHours,
      roadTransitHours: route.roadTransitHours,
      transfers: route.transfers,
      routeStrategy: route.routeStrategy,
      corridor: route.corridor,
      dataSource: SAMPLE_DATA_SOURCE,
    }))).returning({ id: railRoutes.id, routeName: railRoutes.routeName });
    const routeIds = Object.fromEntries(routeRows.map((route) => [route.routeName, route.id]));

    await tx.insert(containerTypes).values(containerSeed.map((container) => ({ ...container, dataSource: SAMPLE_DATA_SOURCE })));

    const commodityRows = await tx.insert(commodityClassifications).values(commoditySeed.map((commodity) => ({ ...commodity, dataSource: SAMPLE_DATA_SOURCE }))).returning({ id: commodityClassifications.id, name: commodityClassifications.name });
    const commodityIds = Object.fromEntries(commodityRows.map((commodity) => [commodity.name, commodity.id]));

    await tx.insert(tariffs).values(routeSeed.map((route) => ({
      name: `Illustrative ${route.routeStrategy.toLowerCase()} rail tariff · ${route.routeName}`,
      routeId: routeIds[route.routeName],
      commodityId: null,
      baseRatePerWagonKm: route.tariffRate,
      minimumCharge: route.routeStrategy === "Fastest" ? "18000.00" : route.routeStrategy === "Cheapest" ? "16000.00" : "17000.00",
      currency: "INR",
      effectiveFrom: sampleDate,
      updatedOn: sampleDate,
      isIllustrative: true,
      dataSource: SAMPLE_DATA_SOURCE,
    })));

    await tx.insert(terminalCharges).values(terminalRows.map((terminal) => ({
      terminalId: terminal.id,
      chargeName: "Illustrative terminal handling",
      amountPerContainer: "3400.00",
      currency: "INR",
      updatedOn: sampleDate,
      isIllustrative: true,
      dataSource: SAMPLE_DATA_SOURCE,
    })));

    await tx.insert(transportRates).values(transportRateSeed.map((rate) => ({ ...rate, currency: "INR", updatedOn: sampleDate, isIllustrative: true, dataSource: SAMPLE_DATA_SOURCE })));

    await tx.insert(surcharges).values({
      name: "Illustrative network surcharge",
      ratePercent: "4.500",
      appliesTo: "Pre-tax modeled subtotal",
      updatedOn: sampleDate,
      isIllustrative: true,
      dataSource: SAMPLE_DATA_SOURCE,
    });

    await tx.insert(taxes).values({
      name: "Illustrative GST assumption",
      ratePercent: "18.000",
      updatedOn: sampleDate,
      isIllustrative: true,
      dataSource: SAMPLE_DATA_SOURCE,
    });

    await tx.insert(shipments).values([
      {
        origin: "Mumbai",
        destination: "Delhi",
        cargoType: "Steel coils",
        weightMt: "28.00",
        volumeCbm: "44.00",
        containerType: "40' High Cube",
        containerCount: 2,
        cargoClassification: "Non-hazardous",
        deliveryDate: "2026-05-28",
        priority: "Standard",
        routeOption: "AI Recommended",
        estimatedTotal: "158420.00",
        costPerTonne: "5657.86",
        costPerContainer: "79210.00",
        dataSource: SAMPLE_DATA_SOURCE,
        calculationSnapshot: { seeded: true, note: SAMPLE_DATA_SOURCE },
      },
      {
        origin: "Bengaluru",
        destination: "Chennai",
        cargoType: "Automotive parts",
        weightMt: "18.00",
        volumeCbm: "38.00",
        containerType: "40' Standard",
        containerCount: 1,
        cargoClassification: "Non-hazardous",
        deliveryDate: "2026-05-25",
        priority: "Expedited",
        routeOption: "Fastest",
        estimatedTotal: "68400.00",
        costPerTonne: "3800.00",
        costPerContainer: "68400.00",
        dataSource: SAMPLE_DATA_SOURCE,
        calculationSnapshot: { seeded: true, note: SAMPLE_DATA_SOURCE },
      },
    ]);

    // Keep the variable lookup in this seed transaction explicit for future commodity-specific tariff rows.
    void commodityIds;
  });

  console.log(`Seeded CONCOR demo data: ${SAMPLE_DATA_SOURCE}`);
  console.log("Seeded 28 terminal pairs × 3 route strategies, tariffs, terminal charges, transport rates, and sample shipments.");
}

seed().catch((error) => {
  console.error("Database seed failed", error);
  process.exitCode = 1;
});
