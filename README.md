# RailOpt AI 🚆
### AI-Assisted Rail Freight Optimization & Decision Support Platform

RailOpt AI is a logistics decision-support application designed to help users evaluate rail freight options using database-backed transportation, tariff, terminal and route data.

The platform compares rail and road alternatives based on cost, transit time, distance, container utilization and estimated CO₂ emissions.

---

## 🎯 Problem Statement

Freight transportation decisions often involve multiple factors:

- Transportation cost
- Transit time
- Route distance
- Terminal charges
- Container capacity
- Surcharges and taxes
- Environmental impact

RailOpt AI brings these factors together into a single decision-support interface.

---

## 🚀 Key Features

### Freight Calculator
Users can enter:

- Origin terminal
- Destination terminal
- Cargo type
- Cargo weight
- Cargo volume
- Container type
- Number of containers
- Delivery date
- Cargo classification
- Delivery priority

### Route Recommendation

The system provides database-backed route options and compares:

- Estimated cost
- Transit time
- Rail distance
- Number of transfers
- CO₂ emissions
- Route score

### Rail vs Road Comparison

The application compares rail and road transportation using:

- Total transportation cost
- Cost per tonne
- Transit time
- Distance
- Estimated CO₂ emissions

### Cost Breakdown

The logistics cost is divided into components such as:

- Rail freight
- Terminal charges
- First/last-mile transportation
- Handling & container charges
- Surcharges & taxes

### Container Utilization

The system evaluates:

- Weight utilization
- Volume utilization
- Container capacity constraints

---

## 🗄️ Database

RailOpt AI uses a relational database to store logistics information including:

- Cities
- CONCOR terminals
- Ports
- Rail routes
- Shipments
- Container types
- Commodity classifications
- Surcharges
- Tariff sources

The database layer is designed to support deterministic and explainable logistics calculations.

---

## 🧮 Decision Model

The current version uses a deterministic, database-backed calculation engine.

The route evaluation considers multiple operational parameters rather than relying on a single variable.

This makes the current system:

**Explainable → Reproducible → Database-driven**

---

## 🛠️ Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- CSS

### Backend
- Next.js API routes
- TypeScript

### Database
- PostgreSQL
- Supabase

### ORM
- Drizzle ORM

### Development Tools
- Git
- GitHub
- VS Code

---

## 🏗️ Architecture

```text
User
  │
  ▼
RailOpt AI Interface
  │
  ▼
Freight Calculator
  │
  ▼
API / Calculation Engine
  │
  ▼
Drizzle ORM
  │
  ▼
PostgreSQL / Supabase
  │
  ├── Terminal Data
  ├── Route Data
  ├── Tariff Data
  ├── Container Data
  ├── Commodity Data
  └── Surcharge & Tax Data