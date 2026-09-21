import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { SAMPLE_DATA_SOURCE, USER_ESTIMATE_DATA_SOURCE } from "./constants";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  company: varchar("company", { length: 180 }),
  role: varchar("role", { length: 80 }).default("Logistics Manager"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const cities = pgTable("cities", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  state: varchar("state", { length: 120 }).notNull(),
  latitude: numeric("latitude", { precision: 10, scale: 6 }).notNull(),
  longitude: numeric("longitude", { precision: 10, scale: 6 }).notNull(),
  isMajorPort: boolean("is_major_port").default(false).notNull(),
  firstMileKm: numeric("first_mile_km", { precision: 8, scale: 2 }).default("0").notNull(),
  lastMileKm: numeric("last_mile_km", { precision: 8, scale: 2 }).default("0").notNull(),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const terminals = pgTable("concor_terminals", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  stationCode: varchar("station_code", { length: 20 }).notNull().unique(),
  cityId: integer("city_id").references(() => cities.id),
  state: varchar("state", { length: 120 }).notNull(),
  latitude: numeric("latitude", { precision: 10, scale: 6 }).notNull(),
  longitude: numeric("longitude", { precision: 10, scale: 6 }).notNull(),
  services: text("services").array().notNull(),
  connectivity: text("connectivity").array().notNull(),
  active: boolean("active").default(true).notNull(),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const ports = pgTable("ports", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  cityId: integer("city_id").references(() => cities.id),
  latitude: numeric("latitude", { precision: 10, scale: 6 }).notNull(),
  longitude: numeric("longitude", { precision: 10, scale: 6 }).notNull(),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const railRoutes = pgTable("rail_routes", {
  id: serial("id").primaryKey(),
  routeName: varchar("route_name", { length: 180 }).notNull(),
  originTerminalId: integer("origin_terminal_id").references(() => terminals.id).notNull(),
  destinationTerminalId: integer("destination_terminal_id").references(() => terminals.id).notNull(),
  railDistanceKm: integer("rail_distance_km").notNull(),
  roadDistanceKm: integer("road_distance_km").default(0).notNull(),
  transitHours: integer("transit_hours").notNull(),
  roadTransitHours: integer("road_transit_hours").default(0).notNull(),
  transfers: integer("transfers").default(0).notNull(),
  routeStrategy: varchar("route_strategy", { length: 40 }).default("AI Recommended").notNull(),
  corridor: varchar("corridor", { length: 120 }),
  active: boolean("active").default(true).notNull(),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const containerTypes = pgTable("container_types", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 30 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  maxWeightMt: numeric("max_weight_mt", { precision: 8, scale: 2 }).notNull(),
  maxVolumeCbm: numeric("max_volume_cbm", { precision: 8, scale: 2 }).notNull(),
  equipmentChargePerContainer: numeric("equipment_charge_per_container", { precision: 10, scale: 2 }).default("0").notNull(),
  description: text("description"),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const commodityClassifications = pgTable("commodity_classifications", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull().unique(),
  railMultiplier: numeric("rail_multiplier", { precision: 6, scale: 3 }).notNull(),
  handlingMultiplier: numeric("handling_multiplier", { precision: 6, scale: 3 }).notNull(),
  hazardous: boolean("hazardous").default(false).notNull(),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const tariffSources = pgTable("tariff_sources", {
  id: serial("id").primaryKey(),
  publisher: varchar("publisher", { length: 160 }).notNull(),
  title: varchar("title", { length: 220 }).notNull(),
  sourceUrl: text("source_url").notNull(),
  sourceType: varchar("source_type", { length: 60 }).notNull(),
  scope: varchar("scope", { length: 240 }).notNull(),
  publishedOn: date("published_on"),
  effectiveFrom: date("effective_from"),
  retrievedOn: date("retrieved_on").notNull(),
  verificationStatus: varchar("verification_status", { length: 60 }).default("Reference only").notNull(),
  notes: text("notes"),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const tariffs = pgTable("tariffs", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  routeId: integer("route_id").references(() => railRoutes.id),
  commodityId: integer("commodity_id").references(() => commodityClassifications.id),
  baseRatePerWagonKm: numeric("base_rate_per_wagon_km", { precision: 10, scale: 2 }).notNull(),
  minimumCharge: numeric("minimum_charge", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 8 }).default("INR").notNull(),
  effectiveFrom: date("effective_from").notNull(),
  updatedOn: date("updated_on").notNull(),
  isIllustrative: boolean("is_illustrative").default(true).notNull(),
  sourceId: integer("source_id").references(() => tariffSources.id),
  verificationStatus: varchar("verification_status", { length: 60 }).default("Illustrative sample").notNull(),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const terminalCharges = pgTable("terminal_charges", {
  id: serial("id").primaryKey(),
  terminalId: integer("terminal_id").references(() => terminals.id).notNull(),
  chargeName: varchar("charge_name", { length: 140 }).notNull(),
  amountPerContainer: numeric("amount_per_container", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 8 }).default("INR").notNull(),
  updatedOn: date("updated_on").notNull(),
  isIllustrative: boolean("is_illustrative").default(true).notNull(),
  sourceId: integer("source_id").references(() => tariffSources.id),
  verificationStatus: varchar("verification_status", { length: 60 }).default("Illustrative sample").notNull(),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const surcharges = pgTable("surcharges", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 140 }).notNull(),
  ratePercent: numeric("rate_percent", { precision: 6, scale: 3 }).notNull(),
  appliesTo: varchar("applies_to", { length: 80 }).notNull(),
  updatedOn: date("updated_on").notNull(),
  isIllustrative: boolean("is_illustrative").default(true).notNull(),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const taxes = pgTable("taxes", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  ratePercent: numeric("rate_percent", { precision: 6, scale: 3 }).notNull(),
  updatedOn: date("updated_on").notNull(),
  isIllustrative: boolean("is_illustrative").default(true).notNull(),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const transportRates = pgTable("transport_rates", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 80 }).notNull().unique(),
  mode: varchar("mode", { length: 30 }).notNull(),
  component: varchar("component", { length: 80 }).notNull(),
  value: numeric("value", { precision: 12, scale: 4 }).notNull(),
  unit: varchar("unit", { length: 50 }).notNull(),
  currency: varchar("currency", { length: 8 }).default("INR").notNull(),
  updatedOn: date("updated_on").notNull(),
  isIllustrative: boolean("is_illustrative").default(true).notNull(),
  sourceId: integer("source_id").references(() => tariffSources.id),
  verificationStatus: varchar("verification_status", { length: 60 }).default("Illustrative sample").notNull(),
  dataSource: varchar("data_source", { length: 180 }).default(SAMPLE_DATA_SOURCE).notNull(),
});

export const shipments = pgTable("shipments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  origin: varchar("origin", { length: 120 }).notNull(),
  destination: varchar("destination", { length: 120 }).notNull(),
  cargoType: varchar("cargo_type", { length: 120 }).notNull(),
  weightMt: numeric("weight_mt", { precision: 10, scale: 2 }).notNull(),
  volumeCbm: numeric("volume_cbm", { precision: 10, scale: 2 }).notNull(),
  containerType: varchar("container_type", { length: 40 }).notNull(),
  containerCount: integer("container_count").notNull(),
  cargoClassification: varchar("cargo_classification", { length: 30 }).notNull(),
  deliveryDate: date("delivery_date"),
  priority: varchar("priority", { length: 30 }).notNull(),
  routeOption: varchar("route_option", { length: 60 }),
  estimatedTotal: numeric("estimated_total", { precision: 14, scale: 2 }),
  costPerTonne: numeric("cost_per_tonne", { precision: 12, scale: 2 }),
  costPerContainer: numeric("cost_per_container", { precision: 12, scale: 2 }),
  calculationSnapshot: jsonb("calculation_snapshot"),
  dataSource: varchar("data_source", { length: 180 }).default(USER_ESTIMATE_DATA_SOURCE).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Shipment = typeof shipments.$inferSelect;
export type NewShipment = typeof shipments.$inferInsert;
