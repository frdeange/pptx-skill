// recipes/lib/icon_keywords.js
// Infer a Lucide icon name from a free-text label so layouts can default sensibly
// when the deck author didn't pick an icon explicitly.

const RULES = [
  // money / business
  [/revenue|sales|profit|earn|money|dollar|price|cost|invoice|finance|payment|billing/i, "dollar-sign"],
  [/growth|increase|up\b|rising|expand|scale\b/i, "trending-up"],
  [/decrease|down\b|decline|shrink|drop/i, "trending-down"],
  [/chart|metric|kpi|stat|analytic/i, "bar-chart-3"],
  [/pie|share|distribution|breakdown/i, "pie-chart"],

  // people
  [/team|people|employee|staff|customer|client|audience|user|users\b/i, "users"],
  [/person|individual|member|profile|me\b/i, "user"],
  [/leader|ceo|founder|exec|management/i, "user-cog"],

  // time / speed
  [/speed|fast|quick|instant|latency|performance|real.?time/i, "zap"],
  [/time|hour|minute|day|schedule|deadline|timeline/i, "clock"],
  [/calendar|date|event|meeting|appointment/i, "calendar"],

  // security
  [/security|secure|protect|safe|guard|defense|defend/i, "shield"],
  [/lock|encrypt|private|confidential/i, "lock"],
  [/key|credential|access|auth/i, "key"],
  [/eye|watch|monitor|observe|audit/i, "eye"],

  // tech
  [/cloud|saas/i, "cloud"],
  [/server|backend|host/i, "server"],
  [/database|data\b|storage|store\b/i, "database"],
  [/code|develop|engineer|build|api/i, "code"],
  [/git|repo|version/i, "git-branch"],
  [/ai|ml|model|intelligen|machine.?learn/i, "brain-circuit"],
  [/bot|chat|assistant|agent\b/i, "bot"],
  [/automat|workflow|pipeline|orchestra/i, "workflow"],
  [/network|connect|integrat/i, "network"],
  [/global|world|international|worldwide/i, "globe"],

  // product
  [/launch|release|rocket|ship|deliver/i, "rocket"],
  [/idea|innovate|create|invent/i, "lightbulb"],
  [/target|goal|focus|objective|aim/i, "target"],
  [/quality|premium|gold|excellent|best/i, "award"],
  [/feature|component|module|piece/i, "puzzle"],
  [/design|paint|art|creative/i, "palette"],
  [/setting|config|gear|adjust|tune/i, "settings-2"],

  // process
  [/risk|warn|alert|danger|problem|issue/i, "alert-triangle"],
  [/check|done|complete|success|verify|approve/i, "check-circle-2"],
  [/star|favorite|highlight|important/i, "star"],
  [/heart|love|care|like|brand/i, "heart"],
  [/flag|milestone|priority/i, "flag"],
  [/search|find|discover|explore|research/i, "search"],
  [/learn|train|study|knowledge|education/i, "book-open"],
  [/communicate|message|chat|talk|speak/i, "message-circle"],
  [/mail|email|inbox|send/i, "mail"],
  [/document|paper|file|report|content/i, "file-text"],
  [/idea|insight|thinking|consider/i, "lightbulb"],
  [/risk|warning|caution/i, "alert-triangle"],

  // industry
  [/industr|factory|manufactur|production/i, "factory"],
  [/health|medical|hospital|patient|doctor|pharma/i, "stethoscope"],
  [/retail|shop|store|cart|ecommerce|purchase/i, "shopping-cart"],
  [/education|school|university|student/i, "graduation-cap"],
  [/transport|logistic|deliver|ship|truck/i, "truck"],
  [/energy|power|battery|sustain|green/i, "battery-charging"],
  [/legal|compliance|regulation|policy/i, "scale"],
];

function inferIcon(label, fallback = "circle") {
  if (!label) return fallback;
  for (const [re, icon] of RULES) {
    if (re.test(label)) return icon;
  }
  return fallback;
}

/**
 * Resolve an icon spec from possibly-shortcut content:
 *   - "rocket"          -> { src: "lucide", name: "rocket" }
 *   - "azure:cosmos-db" -> { src: "azure", name: "cosmos-db" }
 *   - { src, name, ... } -> passthrough
 */
function resolveIconSpec(spec) {
  if (!spec) return null;
  if (typeof spec === "object") {
    if (!spec.src) spec.src = "lucide";
    return spec;
  }
  if (typeof spec === "string") {
    if (spec.startsWith("azure:")) {
      return { src: "azure", name: spec.slice("azure:".length) };
    }
    return { src: "lucide", name: spec };
  }
  return null;
}

module.exports = { inferIcon, resolveIconSpec };
