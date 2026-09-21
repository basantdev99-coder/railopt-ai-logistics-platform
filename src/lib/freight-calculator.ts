import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import {
  cities,
  commodityClassifications,
  containerTypes,
  railRoutes,
  surcharges,
  tariffs,
  taxes,
  terminalCharges,
  terminals,
  transportRates,
} from "@/db/schema";

export type FreightInput = {
  origin: string;
  destination: string;
  cargo: string;
  weight: number;
  volume: number;
  container: string;
  containers: number;
  classification: "Non-hazardous" | "Hazardous";
  deliveryDate?: string;
  priority: "Economy" | "Standard" | "Expedited";
};

export type RouteCalculation = {
  name: "Cheapest" | "Fastest" | "AI Recommended";
  description: string;
  railDistance: number;
  roadDistance: number;
  cost: number;
  transitHours: number;
  roadTransitHours: number;
  transfers: number;
  emissions: number;
  roadEmissions: number;
  costPerTonne: number;
  roadTotal: number;
  roadCostPerTonne: number;
  co2Savings: number;
  co2SavingsPercent: number;
  terminal: string;
  corridor: string;
  aiScore: number;
  costScore: number;
  transitScore: number;
  utilizationScore: number;
  priorityScore: number;
};

type CalculatedRoute = RouteCalculation & {
  railFreight: number;
  roadFreight: number;
  railSurcharge: number;
  railTax: number;
  roadTotal: number;
};

export type FreightCalculation = {
  origin: string;
  destination: string;
  priority: FreightInput["priority"];
  originTerminalName: string;
  destinationTerminalName: string;
  originTerminalCode: string;
  destinationTerminalCode: string;
  railFreight: number;
  roadFreight: number;
  originTerminal: number;
  destinationTerminal: number;
  firstMile: number;
  lastMile: number;
  containerCharges: number;
  handling: number;
  surcharges: number;
  taxes: number;
  total: number;
  roadTotal: number;
  costPerTonne: number;
  roadCostPerTonne: number;
  costPerContainer: number;
  costPerKm: number;
  transitHours: number;
  roadTransitHours: number;
  railDistance: number;
  roadDistance: number;
  railEmissions: number;
  roadEmissions: number;
  co2Savings: number;
  co2SavingsPercent: number;
  weightUtilization: number;
  volumeUtilization: number;
  containerMaxWeight: number;
  containerMaxVolume: number;
  utilizationLabel: string;
  utilizationRecommendation: string;
  routes: RouteCalculation[];
  recommendedRouteName: RouteCalculation["name"];
  aiReason: string;
  corridor: string;
  dataSource: string;
  tariffDataUpdatedOn: string;
};

type TerminalWithCity = typeof terminals.$inferSelect & { city: typeof cities.$inferSelect | null };

type RouteRow = typeof railRoutes.$inferSelect;

function numberValue(value: string | number | null | undefined, field: string) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`Database value missing or invalid: ${field}`);
  return parsed;
}

function requiredRate(rateMap: Map<string, number>, code: string) {
  const value = rateMap.get(code);
  if (value === undefined) throw new Error(`Database transport rate missing: ${code}`);
  return value;
}

function percent(value: string | number | null | undefined, field: string) {
  return numberValue(value, field) / 100;
}

function money(value: number) {
  return Math.round(value * 100) / 100;
}

function formatMoney(value: number) {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function routeDescription(strategy: RouteCalculation["name"]) {
  if (strategy === "Cheapest") return "Lowest database-modeled landed cost";
  if (strategy === "Fastest") return "Database-modeled priority path with fewer handoffs";
  return "Balanced database-modeled cost, time and utilization";
}

export async function calculateFreight(input: FreightInput): Promise<FreightCalculation> {
  if (!input.origin || !input.destination || input.origin === input.destination) throw new Error("Origin and destination terminals must be different");
  if (!input.cargo || !input.container) throw new Error("Cargo and container type are required");
  if (!Number.isFinite(input.weight) || input.weight <= 0) throw new Error("Weight must be a positive number");
  if (!Number.isFinite(input.volume) || input.volume <= 0) throw new Error("Volume must be a positive number");
  if (!Number.isInteger(input.containers) || input.containers < 1) throw new Error("Container count must be a positive whole number");

  const [cityRows, terminalRows, routeRows, tariffRows, chargeRows, commodityRows, containerRows, rateRows, surchargeRows, taxRows] = await Promise.all([
    db.select().from(cities),
    db.select().from(terminals),
    db.select().from(railRoutes).where(eq(railRoutes.active, true)),
    db.select().from(tariffs),
    db.select().from(terminalCharges),
    db.select().from(commodityClassifications),
    db.select().from(containerTypes),
    db.select().from(transportRates),
    db.select().from(surcharges),
    db.select().from(taxes),
  ]);

  const citiesById = new Map(cityRows.map((city) => [city.id, city]));
  const terminalList = terminalRows.map((terminal) => ({ ...terminal, city: terminal.cityId ? citiesById.get(terminal.cityId) ?? null : null }));
  const originTerminal = terminalList.find((terminal) => terminal.city?.name === input.origin);
  const destinationTerminal = terminalList.find((terminal) => terminal.city?.name === input.destination);
  if (!originTerminal || !destinationTerminal) throw new Error("Selected terminal is not available in the database");

  const routeCandidates = routeRows.filter((route) =>
    (route.originTerminalId === originTerminal.id && route.destinationTerminalId === destinationTerminal.id) ||
    (route.originTerminalId === destinationTerminal.id && route.destinationTerminalId === originTerminal.id),
  );
  const routeByStrategy = new Map(routeCandidates.map((route) => [route.routeStrategy, route]));
  const strategies: RouteCalculation["name"][] = ["Cheapest", "Fastest", "AI Recommended"];
  if (strategies.some((strategy) => !routeByStrategy.has(strategy))) throw new Error("Database route strategies are incomplete for this terminal pair");

  const commodity = commodityRows.find((row) => row.name === input.cargo);
  if (!commodity) throw new Error("Selected commodity is not available in the database");
  const container = containerRows.find((row) => row.name === input.container);
  if (!container) throw new Error("Selected container type is not available in the database");

  const rateMap = new Map(rateRows.map((rate) => [rate.code, numberValue(rate.value, `transport_rates.${rate.code}`)]));
  const priorityMultiplier = requiredRate(rateMap, `priority_${input.priority.toLowerCase()}_multiplier`);
  const hazardousMultiplier = input.classification === "Hazardous" ? requiredRate(rateMap, "hazardous_multiplier") : 1;
  const railEmissionFactor = requiredRate(rateMap, "rail_emission_factor");
  const roadEmissionFactor = requiredRate(rateMap, "road_emission_factor");
  const roadFreightRate = requiredRate(rateMap, "road_freight_per_tonne_km");
  const firstMileFixed = requiredRate(rateMap, "first_mile_fixed_per_container");
  const firstMileDistanceRate = requiredRate(rateMap, "first_mile_distance_per_km_container");
  const lastMileFixed = requiredRate(rateMap, "last_mile_fixed_per_container");
  const lastMileDistanceRate = requiredRate(rateMap, "last_mile_distance_per_km_container");
  const handlingRate = requiredRate(rateMap, "handling_per_container");

  const originCity = originTerminal.city;
  const destinationCity = destinationTerminal.city;
  if (!originCity || !destinationCity) throw new Error("Origin or destination city data is missing");
  const firstMileDistance = numberValue(originCity.firstMileKm, `cities.${originCity.name}.first_mile_km`);
  const lastMileDistance = numberValue(destinationCity.lastMileKm, `cities.${destinationCity.name}.last_mile_km`);
  const maxWeight = numberValue(container.maxWeightMt, `container_types.${container.name}.max_weight_mt`);
  const maxVolume = numberValue(container.maxVolumeCbm, `container_types.${container.name}.max_volume_cbm`);
  const equipmentCharge = numberValue(container.equipmentChargePerContainer, `container_types.${container.name}.equipment_charge_per_container`);
  const commodityRailMultiplier = numberValue(commodity.railMultiplier, `commodities.${commodity.name}.rail_multiplier`);
  const commodityHandlingMultiplier = numberValue(commodity.handlingMultiplier, `commodities.${commodity.name}.handling_multiplier`);
  const terminalChargeFor = (terminalId: number) => chargeRows.filter((charge) => charge.terminalId === terminalId).reduce((sum, charge) => sum + numberValue(charge.amountPerContainer, `terminal_charges.${charge.id}`), 0);
  const originTerminalCharge = terminalChargeFor(originTerminal.id);
  const destinationTerminalCharge = terminalChargeFor(destinationTerminal.id);
  const originTerminalCost = originTerminalCharge * input.containers;
  const destinationTerminalCost = destinationTerminalCharge * input.containers;
  const firstMileCost = input.containers * (firstMileFixed + firstMileDistance * firstMileDistanceRate);
  const lastMileCost = input.containers * (lastMileFixed + lastMileDistance * lastMileDistanceRate);
  const equipmentCost = input.containers * equipmentCharge;
  const handlingCost = input.containers * handlingRate * commodityHandlingMultiplier * hazardousMultiplier;
  const surchargeRate = surchargeRows.reduce((sum, surcharge) => sum + percent(surcharge.ratePercent, `surcharges.${surcharge.id}`), 0);
  const taxRate = taxRows.reduce((sum, tax) => sum + percent(tax.ratePercent, `taxes.${tax.id}`), 0);
  const updatedDates = [...tariffRows.map((tariff) => tariff.updatedOn), ...chargeRows.map((charge) => charge.updatedOn), ...rateRows.map((rate) => rate.updatedOn), ...surchargeRows.map((surcharge) => surcharge.updatedOn), ...taxRows.map((tax) => tax.updatedOn)].sort();

  const calculateRoute = (strategy: RouteCalculation["name"]): CalculatedRoute => {
    const route = routeByStrategy.get(strategy) as RouteRow;
    const tariff = tariffRows.find((row) => row.routeId === route.id && (row.commodityId === null || row.commodityId === commodity.id));
    if (!tariff) throw new Error(`Database tariff missing for route ${route.routeName}`);
    const tariffRate = numberValue(tariff.baseRatePerWagonKm, `tariffs.${tariff.id}.base_rate_per_wagon_km`);
    const minimumCharge = numberValue(tariff.minimumCharge, `tariffs.${tariff.id}.minimum_charge`);
    const railDistance = numberValue(route.railDistanceKm, `rail_routes.${route.id}.rail_distance_km`);
    const roadDistance = numberValue(route.roadDistanceKm, `rail_routes.${route.id}.road_distance_km`);
    const railFreight = Math.max(minimumCharge, railDistance * input.weight * tariffRate * commodityRailMultiplier * hazardousMultiplier * priorityMultiplier);
    const roadFreight = roadDistance * input.weight * roadFreightRate * commodityRailMultiplier * hazardousMultiplier * priorityMultiplier;
    const preSurchargeRail = railFreight + originTerminalCost + destinationTerminalCost + firstMileCost + lastMileCost + equipmentCost + handlingCost;
    const preSurchargeRoad = roadFreight + originTerminalCost + destinationTerminalCost + firstMileCost + lastMileCost + equipmentCost + handlingCost;
    const railSurcharge = preSurchargeRail * surchargeRate;
    const roadSurcharge = preSurchargeRoad * surchargeRate;
    const railTax = (preSurchargeRail + railSurcharge) * taxRate;
    const roadTax = (preSurchargeRoad + roadSurcharge) * taxRate;
    const railTotal = money(preSurchargeRail + railSurcharge + railTax);
    const roadTotal = money(preSurchargeRoad + roadSurcharge + roadTax);
    const railEmissions = money(railDistance * input.weight * railEmissionFactor);
    const roadEmissions = money(roadDistance * input.weight * roadEmissionFactor);
    const co2Savings = money(Math.max(0, roadEmissions - railEmissions));
    return {
      name: strategy,
      description: routeDescription(strategy),
      railDistance,
      roadDistance,
      cost: railTotal,
      railFreight: money(railFreight),
      roadFreight: money(roadFreight),
      railSurcharge: money(railSurcharge),
      railTax: money(railTax),
      roadTotal,
      roadCostPerTonne: money(roadTotal / input.weight),
      co2Savings,
      co2SavingsPercent: roadEmissions > 0 ? money((co2Savings / roadEmissions) * 100) : 0,
      transitHours: route.transitHours,
      roadTransitHours: route.roadTransitHours,
      transfers: route.transfers,
      emissions: railEmissions,
      roadEmissions,
      costPerTonne: money(railTotal / input.weight),
      terminal: `${originTerminal.name} → ${destinationTerminal.name}`,
      corridor: route.corridor ?? "Database network corridor",
      aiScore: 0,
      costScore: 0,
      transitScore: 0,
      utilizationScore: 0,
      priorityScore: 0,
    };
  };

  const rawRoutes = strategies.map(calculateRoute);
  const weightUtilization = Math.min(100, (input.weight / (maxWeight * input.containers)) * 100);
  const volumeUtilization = Math.min(100, (input.volume / (maxVolume * input.containers)) * 100);
  const utilizationLabel = weightUtilization > volumeUtilization + 12 ? "Weight constrained" : volumeUtilization > weightUtilization + 12 ? "Volume constrained" : "Well utilized";
  const utilizationRecommendation = utilizationLabel === "Weight constrained"
    ? "Weight is the limiting factor. Add a container or select a lower-capacity dense-cargo container."
    : utilizationLabel === "Volume constrained"
      ? "Cube is the limiting factor. Select a higher-volume container from the database catalog."
      : "The selected equipment balances weight and cube well for this movement.";
  const lowestCost = Math.min(...rawRoutes.map((route) => route.cost));
  const lowestTransit = Math.min(...rawRoutes.map((route) => route.transitHours));
  const utilizationScore = Math.max(0, 100 - Math.abs(weightUtilization - volumeUtilization));
  const priorityWeights = input.priority === "Economy"
    ? { cost: 0.55, transit: 0.15, utilization: 0.15, priority: 0.15 }
    : input.priority === "Expedited"
      ? { cost: 0.15, transit: 0.55, utilization: 0.15, priority: 0.15 }
      : { cost: 0.35, transit: 0.35, utilization: 0.15, priority: 0.15 };
  const routes = rawRoutes.map((route) => {
    const costScore = (lowestCost / route.cost) * 100;
    const transitScore = (lowestTransit / route.transitHours) * 100;
    const priorityScore = input.priority === "Economy" ? costScore : input.priority === "Expedited" ? transitScore : (costScore + transitScore) / 2;
    const aiScore = costScore * priorityWeights.cost + transitScore * priorityWeights.transit + utilizationScore * priorityWeights.utilization + priorityScore * priorityWeights.priority;
    return { ...route, aiScore: money(aiScore), costScore: money(costScore), transitScore: money(transitScore), utilizationScore: money(utilizationScore), priorityScore: money(priorityScore) };
  });
  const recommended = routes.reduce((best, route) => route.aiScore > best.aiScore ? route : best, routes[0]);
  const recommendedRoadTotal = recommended.roadTotal;
  const savings = Math.max(0, recommendedRoadTotal - recommended.cost);
  const aiReason = `The ${recommended.name} route scores ${recommended.aiScore}/100 using ${Math.round(priorityWeights.cost * 100)}% cost, ${Math.round(priorityWeights.transit * 100)}% transit time, ${Math.round(priorityWeights.utilization * 100)}% utilization fit and ${Math.round(priorityWeights.priority * 100)}% delivery-priority fit. It is ${formatMoney(recommended.cost)} by rail at ${recommended.transitHours} hours, with ${Math.round(recommended.costScore)} cost score, ${Math.round(recommended.transitScore)} transit score and ${Math.round(recommended.utilizationScore)} utilization score. Compared with the database road model, the estimated saving is ${formatMoney(savings)}.`;

  return {
    origin: input.origin,
    destination: input.destination,
    priority: input.priority,
    originTerminalName: originTerminal.name,
    destinationTerminalName: destinationTerminal.name,
    originTerminalCode: originTerminal.stationCode,
    destinationTerminalCode: destinationTerminal.stationCode,
    railFreight: recommended.railFreight,
    roadFreight: recommended.roadFreight,
    originTerminal: originTerminalCost,
    destinationTerminal: destinationTerminalCost,
    firstMile: firstMileCost,
    lastMile: lastMileCost,
    containerCharges: equipmentCost,
    handling: handlingCost,
    surcharges: recommended.railSurcharge,
    taxes: recommended.railTax,
    total: recommended.cost,
    roadTotal: recommendedRoadTotal,
    costPerTonne: recommended.costPerTonne,
    roadCostPerTonne: money(recommendedRoadTotal / input.weight),
    costPerContainer: money(recommended.cost / input.containers),
    costPerKm: money(recommended.cost / (recommended.railDistance + firstMileDistance + lastMileDistance)),
    transitHours: recommended.transitHours,
    roadTransitHours: recommended.roadTransitHours,
    railDistance: recommended.railDistance,
    roadDistance: recommended.roadDistance,
    railEmissions: recommended.emissions,
    roadEmissions: recommended.roadEmissions,
    co2Savings: recommended.co2Savings,
    co2SavingsPercent: recommended.co2SavingsPercent,
    weightUtilization,
    volumeUtilization,
    containerMaxWeight: maxWeight,
    containerMaxVolume: maxVolume,
    utilizationLabel,
    utilizationRecommendation,
    routes,
    recommendedRouteName: recommended.name,
    aiReason,
    corridor: recommended.corridor,
    dataSource: "Database tariff, route, terminal-charge, transport-rate, commodity, container, surcharge and tax rows",
    tariffDataUpdatedOn: updatedDates.at(-1) ?? "Not available",
  };
}
