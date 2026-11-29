// Two-letter initials for an avatar chip. Lives here rather than in the
// systems canvas so that importing it does not pull the canvas (and
// @xyflow/react) into whichever bundle asked for it: SpeedBriefSheet, which
// every staff page mounts, used to bring the whole flow editor into the entry
// chunk the client sign-off page also loads.
export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? "" : "";
  return (first + last).toUpperCase();
}
