/**
 * Memory Manor — Scheduling & Due Set Logic
 * 
 * Pure functions for computing due facts and due sets per room.
 */

import type { Fact, Mastery, RoomId } from './types';
import { isDue } from './mastery';

/**
 * Get all fact IDs that are due for review.
 * @param masteryMap Map of factId -> Mastery
 * @param today ISO 8601 date string (YYYY-MM-DD)
 * @returns Set of fact IDs that are due
 */
export function dueSet(
  masteryMap: Map<string, Mastery>,
  today: string
): Set<string> {
  const due = new Set<string>();
  for (const [factId, mastery] of masteryMap) {
    if (isDue(mastery, today)) {
      due.add(factId);
    }
  }
  return due;
}

/**
 * Group due facts by room.
 * @param facts All facts
 * @param masteryMap Map of factId -> Mastery
 * @param today ISO 8601 date string (YYYY-MM-DD)
 * @returns Map of roomId -> array of due facts
 */
export function dueSetByRoom(
  facts: Fact[],
  masteryMap: Map<string, Mastery>,
  today: string
): Map<RoomId, Fact[]> {
  const dueIds = dueSet(masteryMap, today);
  const byRoom = new Map<RoomId, Fact[]>();

  for (const fact of facts) {
    if (dueIds.has(fact.id)) {
      const room = fact.roomId;
      if (!byRoom.has(room)) {
        byRoom.set(room, []);
      }
      byRoom.get(room)!.push(fact);
    }
  }

  return byRoom;
}

/**
 * Check if any facts in a room are due.
 * @param roomId Room to check
 * @param facts All facts
 * @param masteryMap Map of factId -> Mastery
 * @param today ISO 8601 date string (YYYY-MM-DD)
 * @returns true if any fact in the room is due
 */
export function isRoomDue(
  roomId: RoomId,
  facts: Fact[],
  masteryMap: Map<string, Mastery>,
  today: string
): boolean {
  const dueIds = dueSet(masteryMap, today);
  return facts.some(f => f.roomId === roomId && dueIds.has(f.id));
}
