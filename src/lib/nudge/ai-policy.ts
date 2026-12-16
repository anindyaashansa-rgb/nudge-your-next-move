export function liveAiAllowed(enabled: string | undefined, userId: string | null) {
  return enabled === 'true' && Boolean(userId);
}
