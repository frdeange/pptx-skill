# Azure architecture diagrams

Use the `azure-architecture` layout to create clean Microsoft Learn-style Azure solution architecture slides with official service icons, dashed grouping boxes, thin gray arrows, step badges, and a small Azure footer.

## When to use this layout

- Technical decks that need a faithful Microsoft Learn architecture aesthetic.
- Solution proposals and customer briefings where the diagram is the hero slide.
- Design reviews that must show service boundaries, data flow, orchestration, and numbered implementation steps.
- Executive-ready overviews where official Azure iconography increases trust and clarity.

Avoid it for dense UML, sequence diagrams, or arbitrary whiteboard sketches. Keep the diagram to about 8-16 nodes per slide.

## Quick start

```powershell
node recipes/families/azure-solution/build.js --theme microsoft-architecture --out azure-solution.pptx
```

To use the layout directly from a family builder:

```js
const azureArchitecture = require("../../layouts/azure-architecture");
await azureArchitecture(pres, theme, {
  title: "Customer call insights architecture",
  nodes: [
    { id: "web", service: "browser", label: "Web front end", x: 2.0, y: 2.0, step: 1 },
    { id: "api", service: "app-service", label: "App Service", x: 4.0, y: 2.0, step: 2 },
    { id: "db", service: "cosmos-db", label: "Azure Cosmos DB", x: 6.0, y: 2.0 }
  ],
  edges: [{ from: "web", to: "api" }, { from: "api", to: "db", routing: "ortho" }],
  footer: { showAzureLogo: true }
});
```

## JSON spec reference

```js
{
  title?: string,
  subtitle?: string,
  groups?: [{
    id: string,
    label: string,
    x: number, y: number, w: number, h: number,
    style?: "dashed" | "solid",
    borderColor?: string,
    labelPosition?: "top-left" | "top-center"
  }],
  nodes: [{
    id: string,
    service: string,
    label?: string,
    subtitle?: string,
    x: number, y: number,
    step?: number,
    iconSize?: number
  }],
  edges?: [{
    from: string,
    to: string,
    label?: string,
    arrow?: "->" | "-->" | "<->",
    routing?: "straight" | "ortho",
    color?: string
  }],
  footer?: {
    leftText?: string,
    rightText?: string,
    showAzureLogo?: boolean
  }
}
```

### Minimal example

```json
{
  "title": "Retrieval augmented generation",
  "groups": [
    { "id": "app", "label": "Application", "x": 1.2, "y": 1.5, "w": 5.2, "h": 3.0 }
  ],
  "nodes": [
    { "id": "client", "service": "browser", "label": "User", "x": 1.5, "y": 2.6, "step": 1 },
    { "id": "api", "service": "app-service", "x": 3.3, "y": 2.6, "step": 2 },
    { "id": "search", "service": "ai-search", "label": "Vector index", "x": 5.1, "y": 2.6 }
  ],
  "edges": [
    { "from": "client", "to": "api" },
    { "from": "api", "to": "search", "routing": "ortho", "label": "retrieve" }
  ],
  "footer": { "showAzureLogo": true }
}
```

## Layout tips

### Coordinates

The slide is 13.333 by 7.5 inches. Think in a 14 column x 7 row grid:

- Column width is about 0.95 in. Row height is about 1.0 in.
- Keep titles above y=1.3. Put most diagram nodes between y=1.7 and y=6.2.
- Node coordinates are centers, not top-left corners. A default node is about 1.6 in wide by 1.4 in tall.
- Snap node centers to grid intersections, then nudge only when edge labels collide.
- Leave at least 1.4 in between neighboring node centers horizontally and 1.2 in vertically.

### Groups

- Use dashed groups for logical boundaries such as "Data pipeline", "Microsoft Foundry", or "Orchestration".
- Use solid groups sparingly for hard deployment boundaries, such as a virtual network or resource group.
- Keep group labels short. Put labels top-left for containment and top-center for a subcluster inside a larger group.

### Step badges

- Add green step badges when telling an implementation or data-flow story.
- Reuse the same step number for parallel inputs or outputs.
- Avoid numbering every supporting component; leave infrastructure helpers unnumbered.

### Edges

- Use straight edges for same-row flows.
- Use `routing: "ortho"` for right-angled paths that avoid grouped nodes.
- Use `arrow: "-->"` for dashed deployment, publish, or optional flows.
- Use `arrow: "<->"` only for true bidirectional interaction.

## Worked example: customer call insights pipeline

This example rebuilds the first reference image as an annotated JSON diagram. The production sample lives in `recipes/families/azure-solution/data.json`.

```json
{
  "title": "Customer call insights architecture",
  "groups": [
    { "id": "pipeline", "label": "Process data pipeline", "x": 2.0, "y": 1.55, "w": 7.95, "h": 4.05 },
    { "id": "foundry", "label": "Microsoft Foundry", "x": 6.45, "y": 1.85, "w": 3.35, "h": 2.45, "labelPosition": "top-center" },
    { "id": "orchestration", "label": "Orchestration", "x": 9.85, "y": 2.45, "w": 2.75, "h": 2.45 }
  ],
  "nodes": [
    { "id": "call-audio", "service": "storage-account", "label": "Call audio", "x": 1.0, "y": 2.2, "step": 1 },
    { "id": "sync-data", "service": "function-app", "label": "Sync data", "x": 2.7, "y": 3.45, "step": 2 },
    { "id": "content-understanding", "service": "form-recognizer", "label": "Content Understanding", "x": 5.5, "y": 2.4, "step": 3 },
    { "id": "foundry-iq", "service": "cognitive-search", "label": "Foundry IQ", "subtitle": "Vectorized call transcripts", "x": 7.2, "y": 2.4, "step": 4 },
    { "id": "foundry", "service": "ai-studio", "label": "Microsoft Foundry", "subtitle": "Topic modeling", "x": 8.9, "y": 3.45, "step": 5 },
    { "id": "web-frontend", "service": "browser", "label": "Web front end", "subtitle": "Explore call insights", "x": 11.85, "y": 2.05, "step": 8 },
    { "id": "cosmos-db", "service": "cosmos-db", "label": "Azure Cosmos DB", "subtitle": "Chat history", "x": 11.85, "y": 5.75, "step": 9 }
  ],
  "edges": [
    { "from": "call-audio", "to": "sync-data", "routing": "ortho" },
    { "from": "content-understanding", "to": "foundry-iq", "label": "vectors" },
    { "from": "foundry", "to": "agent-framework", "label": "topics" },
    { "from": "app-service-2", "to": "cosmos-db", "label": "chat" }
  ],
  "footer": { "showAzureLogo": true }
}
```

Notes:

- `form-recognizer` is used for Content Understanding / Document Intelligence.
- `cognitive-search` renders Azure AI Search for vectorized transcripts.
- `ai-studio` is used for Microsoft Foundry because the V21 icon set does not include a separate Foundry SVG.
- `bot-services` is used for Agent Framework through the manifest alias.

## Service catalog (95 services)

The catalog below is generated from `assets/azure-icons/manifest.json`. Use either the service ID or any listed alias in the `service` field.

### ai

- `ai-studio` — Azure AI Studio (aliases: `azure-foundry`, `foundry`, `microsoft-foundry`)
- `azure-openai` — Azure OpenAI (aliases: `openai`)
- `bot-services` — Azure Bot Service (aliases: `agent-framework`, `ms-agent-framework`)
- `cognitive-search` — Azure AI Search (aliases: `ai-search`, `azure-ai-search`)
- `cognitive-services` — Azure AI Services (aliases: `ai-services`)
- `computer-vision` — Computer Vision
- `content-safety` — Content Safety
- `form-recognizer` — Document Intelligence (aliases: `content-understanding`, `document-intelligence`)
- `language` — Azure AI Language
- `machine-learning` — Azure Machine Learning
- `speech-services` — Azure AI Speech

### analytics

- `azure-workbook` — Azure Workbook
- `data-lake-analytics` — Data Lake Analytics
- `databricks` — Azure Databricks
- `hdinsight` — HDInsight
- `power-bi` — Power BI
- `stream-analytics` — Stream Analytics
- `synapse-analytics` — Azure Synapse Analytics

### app

- `app-service` — App Service (aliases: `appservice`)
- `app-service-plan` — App Service Plan (aliases: `asp`)
- `signalr` — SignalR
- `static-web-app` — Static Web App

### compute

- `azure-spring-apps` — Azure Spring Apps
- `batch` — Batch
- `function-app` — Function App (aliases: `function`, `functions`)
- `service-fabric` — Service Fabric
- `virtual-machine` — Virtual Machine (aliases: `vm`)
- `vm-scale-set` — VM Scale Set

### containers

- `aks` — Azure Kubernetes Service (aliases: `k8s`, `kubernetes`)
- `aks-automatic` — AKS Automatic
- `container-apps` — Container Apps (aliases: `aca`)
- `container-instances` — Container Instances (aliases: `aci`)
- `container-registry` — Container Registry (aliases: `acr`)

### databases

- `azure-managed-redis` — Azure Managed Redis
- `azure-sql` — Azure SQL
- `azure-sql-database` — Azure SQL Database (aliases: `sql`, `sqldb`)
- `cosmos-db` — Azure Cosmos DB (aliases: `cosmos`, `cosmosdb`)
- `data-factory` — Azure Data Factory
- `mysql` — Azure DB for MySQL
- `postgresql` — Azure DB for PostgreSQL
- `redis-cache` — Azure Cache for Redis (aliases: `cache`, `redis`)
- `sql-managed-instance` — SQL Managed Instance
- `sql-server` — SQL Server

### devops

- `azure-devops` — Azure DevOps
- `load-testing` — Azure Load Testing

### general

- `browser` — Browser / Client (aliases: `client`, `web-client`)
- `dashboard` — Dashboard
- `folder` — Folder
- `gear` — Settings
- `globe` — Globe / Internet (aliases: `internet`)
- `mobile` — Mobile
- `resource-group` — Resource Group
- `search` — Search
- `subscription` — Subscription
- `user` — User

### identity

- `entra-enterprise-apps` — Enterprise Applications (aliases: `active-directory`, `azure-ad`, `entra-id`)
- `entra-managed-identity` — Managed Identity (aliases: `managed-identity`)
- `entra-users` — Entra Users (aliases: `users`)

### integration

- `api-connection` — API Connection
- `api-management` — API Management (aliases: `apim`)
- `app-configuration` — App Configuration
- `event-grid` — Event Grid (aliases: `eventgrid`)
- `event-hub` — Event Hubs (aliases: `eventhub`)
- `logic-apps` — Logic Apps (aliases: `logic-app`)
- `service-bus` — Service Bus (aliases: `servicebus`)

### monitor

- `alerts` — Alerts
- `application-insights` — Application Insights (aliases: `appinsights`)
- `auto-scale` — Auto Scale
- `azure-arc` — Azure Arc
- `log-analytics` — Log Analytics (aliases: `logs`)
- `metrics` — Metrics
- `monitor` — Azure Monitor

### networking

- `application-gateway` — Application Gateway (aliases: `appgw`)
- `cdn` — CDN
- `dns-zone` — DNS Zone
- `firewall` — Azure Firewall
- `front-door` — Front Door & CDN (aliases: `afd`)
- `load-balancer` — Load Balancer (aliases: `lb`)
- `nat-gateway` — NAT Gateway
- `network-security-group` — Network Security Group
- `private-endpoint` — Private Endpoint
- `private-link` — Private Link
- `public-ip` — Public IP
- `traffic-manager` — Traffic Manager
- `virtual-network` — Virtual Network (aliases: `vnet`)
- `vpn-gateway` — VPN Gateway

### security

- `defender-for-cloud` — Defender for Cloud
- `key-vault` — Key Vault (aliases: `kv`)
- `sentinel` — Microsoft Sentinel

### storage

- `blob-storage` — Blob Storage (aliases: `blob`)
- `data-box` — Data Box
- `data-lake-storage` — Data Lake Storage
- `file-storage` — Azure Files (aliases: `fileshare`)
- `queue-storage` — Queue Storage (aliases: `queue`)
- `storage-account` — Storage Account (aliases: `storage`)

## Alias reference

| Alias | Resolves to |
|---|---|
| `aca` | `container-apps` |
| `aci` | `container-instances` |
| `acr` | `container-registry` |
| `active-directory` | `entra-enterprise-apps` |
| `afd` | `front-door` |
| `agent-framework` | `bot-services` |
| `ai-search` | `cognitive-search` |
| `ai-services` | `cognitive-services` |
| `apim` | `api-management` |
| `appgw` | `application-gateway` |
| `appinsights` | `application-insights` |
| `appservice` | `app-service` |
| `asp` | `app-service-plan` |
| `azure-ad` | `entra-enterprise-apps` |
| `azure-ai-search` | `cognitive-search` |
| `azure-foundry` | `ai-studio` |
| `blob` | `blob-storage` |
| `cache` | `redis-cache` |
| `client` | `browser` |
| `content-understanding` | `form-recognizer` |
| `cosmos` | `cosmos-db` |
| `cosmosdb` | `cosmos-db` |
| `document-intelligence` | `form-recognizer` |
| `entra-id` | `entra-enterprise-apps` |
| `eventgrid` | `event-grid` |
| `eventhub` | `event-hub` |
| `fileshare` | `file-storage` |
| `foundry` | `ai-studio` |
| `function` | `function-app` |
| `functions` | `function-app` |
| `internet` | `globe` |
| `k8s` | `aks` |
| `kubernetes` | `aks` |
| `kv` | `key-vault` |
| `lb` | `load-balancer` |
| `logic-app` | `logic-apps` |
| `logs` | `log-analytics` |
| `managed-identity` | `entra-managed-identity` |
| `microsoft-foundry` | `ai-studio` |
| `ms-agent-framework` | `bot-services` |
| `openai` | `azure-openai` |
| `queue` | `queue-storage` |
| `redis` | `redis-cache` |
| `servicebus` | `service-bus` |
| `sql` | `azure-sql-database` |
| `sqldb` | `azure-sql-database` |
| `storage` | `storage-account` |
| `users` | `entra-users` |
| `vm` | `virtual-machine` |
| `vnet` | `virtual-network` |
| `web-client` | `browser` |

## License

Azure service icons are governed by Microsoft's icon terms. See [assets/azure-icons/LICENSE.md](../assets/azure-icons/LICENSE.md).
