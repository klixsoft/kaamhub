/*
 * Audit actions are stored as "<entity>.<verb>" codes such as
 * member.invitation_sent. This turns them into readable sentences without a
 * hand-written label for every code.
 */
export function describeAuditAction(action: string): string {
  const text = action.replace(/[._]/g, " ").trim()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : action
}
