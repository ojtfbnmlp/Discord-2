export const Permission = {
  VIEW_CHANNEL: 1n << 0n,
  SEND_MESSAGES: 1n << 1n,
  MANAGE_CHANNELS: 1n << 2n,
  MANAGE_SERVER: 1n << 3n,
  MANAGE_ROLES: 1n << 4n,
  MANAGE_MESSAGES: 1n << 5n,
  CONNECT: 1n << 6n,
  SPEAK: 1n << 7n,
  ADMINISTRATOR: 1n << 60n,
} as const;

export type PermissionName = keyof typeof Permission;

export function hasPermission(granted: bigint, required: bigint): boolean {
  return (granted & Permission.ADMINISTRATOR) !== 0n || (granted & required) === required;
}

export function applyOverwrites(base: bigint, allow: bigint, deny: bigint): bigint {
  return (base & ~deny) | allow;
}

export function assertPermission(granted: bigint, required: bigint): void {
  if (!hasPermission(granted, required)) {
    const error = new Error('You do not have permission to perform this action.');
    Object.assign(error, { statusCode: 403 });
    throw error;
  }
}
