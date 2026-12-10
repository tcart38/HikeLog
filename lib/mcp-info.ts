/** Tools exposed at /mcp, for display in Settings. Keep in step with lib/mcp.ts. */
export const MCP_TOOLS = [
  { name: "list_hikes", description: "List hikes, filtered by date, person, peak, list or text", write: false },
  { name: "get_hike", description: "Full details of one hike", write: false },
  { name: "search_peaks", description: "Find peaks by name, optionally within a list", write: false },
  { name: "list_peak_lists", description: "All peakbagging lists", write: false },
  { name: "list_people", description: "Hikers with hike and peak counts", write: false },
  { name: "get_progress", description: "Peak list progress for a person", write: false },
  { name: "log_hike", description: "Add a hike (idempotent with externalId)", write: true },
] as const
