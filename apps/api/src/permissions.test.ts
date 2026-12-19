import assert from 'node:assert/strict';
import test from 'node:test';

import { Permission, applyOverwrites, hasPermission } from './permissions.js';
import { authRateLimit, canSendWithinLimit, messageRateLimit } from './rate-limit.js';

test('ordinary roles only receive permissions they hold', () => {
  const granted = Permission.VIEW_CHANNEL | Permission.SEND_MESSAGES;
  assert.equal(hasPermission(granted, Permission.VIEW_CHANNEL), true);
  assert.equal(hasPermission(granted, Permission.MANAGE_SERVER), false);
});

test('administrator bypasses individual permission checks', () => {
  assert.equal(hasPermission(Permission.ADMINISTRATOR, Permission.MANAGE_ROLES), true);
});

test('channel deny is applied before explicit allow', () => {
  const result = applyOverwrites(
    Permission.VIEW_CHANNEL | Permission.SEND_MESSAGES,
    Permission.SEND_MESSAGES,
    Permission.SEND_MESSAGES,
  );
  assert.equal(hasPermission(result, Permission.SEND_MESSAGES), true);
});

test('message rate policy caps bursts and auth policy is windowed', () => {
  assert.equal(canSendWithinLimit(7), true);
  assert.equal(canSendWithinLimit(8), false);
  assert.equal(authRateLimit.windowMs, 15 * 60 * 1000);
  assert.equal(messageRateLimit.windowMs, 10 * 1000);
});
