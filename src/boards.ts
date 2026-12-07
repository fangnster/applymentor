// Groups describe employers or feeds. Check each role for location restrictions.
export const boards: {
  source: string;
  query: string;
  name: string;
  group: string;
}[] = [
  { source: "v2ex", query: "latest", name: "V2EX · 酷工作", group: "China" },
  { source: "greenhouse", query: "coinbase", name: "Coinbase", group: "Web3" },
  { source: "greenhouse", query: "ripple", name: "Ripple", group: "Web3" },
  {
    source: "greenhouse",
    query: "fireblocks",
    name: "Fireblocks",
    group: "Web3",
  },
  {
    source: "greenhouse",
    query: "consensys",
    name: "Consensys",
    group: "Web3",
  },
  { source: "ashby", query: "phantom", name: "Phantom", group: "Web3" },
  { source: "ashby", query: "polymarket", name: "Polymarket", group: "Web3" },
  { source: "lever", query: "binance", name: "Binance", group: "Web3" },
  { source: "ashby", query: "cohere", name: "Cohere", group: "AI" },
  { source: "ashby", query: "perplexity", name: "Perplexity", group: "AI" },
  { source: "ashby", query: "elevenlabs", name: "ElevenLabs", group: "AI" },
  { source: "ashby", query: "lovable", name: "Lovable", group: "AI" },
  { source: "ashby", query: "modal", name: "Modal", group: "AI" },
  { source: "greenhouse", query: "scaleai", name: "Scale AI", group: "AI" },
  {
    source: "greenhouse",
    query: "discord",
    name: "Discord",
    group: "Product & Design",
  },
  {
    source: "greenhouse",
    query: "figma",
    name: "Figma",
    group: "Product & Design",
  },
  { source: "ashby", query: "ramp", name: "Ramp", group: "Product & Design" },
  {
    source: "ashby",
    query: "notion",
    name: "Notion",
    group: "Product & Design",
  },
  {
    source: "ashby",
    query: "linear",
    name: "Linear",
    group: "Product & Design",
  },
  {
    source: "ashby",
    query: "webflow",
    name: "Webflow",
    group: "Product & Design",
  },
  {
    source: "greenhouse",
    query: "duolingo",
    name: "Duolingo",
    group: "Product & Design",
  },
  {
    source: "lever",
    query: "spotify",
    name: "Spotify",
    group: "Product & Design",
  },
  {
    source: "greenhouse",
    query: "airbnb",
    name: "Airbnb",
    group: "Product & Design",
  },
  {
    source: "greenhouse",
    query: "datadog",
    name: "Datadog",
    group: "Engineering",
  },
  {
    source: "greenhouse",
    query: "stripe",
    name: "Stripe",
    group: "Engineering",
  },
  { source: "ashby", query: "replit", name: "Replit", group: "Engineering" },
  { source: "lever", query: "zoox", name: "Zoox", group: "Engineering" },
  {
    source: "lever",
    query: "palantir",
    name: "Palantir",
    group: "Engineering",
  },
  {
    source: "greenhouse",
    query: "reddit",
    name: "Reddit",
    group: "Engineering",
  },
  { source: "greenhouse", query: "gitlab", name: "GitLab", group: "Remote" },
  { source: "ashby", query: "zapier", name: "Zapier", group: "Remote" },
  { source: "ashby", query: "posthog", name: "PostHog", group: "Remote" },
  { source: "ashby", query: "supabase", name: "Supabase", group: "Remote" },
  { source: "ashby", query: "buffer", name: "Buffer", group: "Remote" },
  { source: "arbeitnow", query: "latest", name: "Arbeitnow", group: "Europe" },
];
