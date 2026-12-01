import * as tasklistsServices from "../services/tasklists.services";
import { sendToUsers } from "./socket";

export type EventType =
    | "task.created" | "task.updated" | "task.deleted"
    | "tasklist.created" | "tasklist.updated" | "tasklist.deleted"
    | "tasklist.added" | "tasklist.removed"
    | "member.added" | "member.updated" | "member.removed";

/**
 * parseShared()
 * Returns the sharedUsers of a list row as an array (it can come as a JSON string or null).
 *
 * @author Yu Zhang
 * @since 01/12/2026
 * @param list Any
 * @returns Array
 */
export function parseShared(list: any): Array<{ id: number | string; permissions?: any }> {
    let shared = list?.sharedUsers;
    if (typeof shared === "string") shared = JSON.parse(shared);
    return Array.isArray(shared) ? shared : [];
}

/**
 * memberIdsOf()
 * Returns the ids of the owner and the shared users of a list row.
 *
 * @author Yu Zhang
 * @since 01/12/2026
 * @param list Any
 * @returns Array of Number or String
 */
export function memberIdsOf(list: any): Array<number | string> {
    return [list.userId, ...parseShared(list).map((s) => s.id)];
}

/**
 * notifyList()
 * Sends an event to the owner and the shared users of a list, except the excluded user.
 * It never throws, a failure here must not change the HTTP response.
 *
 * @author Yu Zhang
 * @since 01/12/2026
 * @param listId Number
 * @param type EventType
 * @param data Unknown
 * @param exclude Number or String
 * @returns Promise<Void>
 */
export async function notifyList(listId: number, type: EventType, data: unknown, exclude?: number | string) {
    try {
        const list = await tasklistsServices.getMembers(listId);
        if (!list) return;

        const ids = memberIdsOf(list).filter((id) => exclude === undefined || String(id) !== String(exclude));
        sendToUsers(ids, { type, listId: String(listId), data, at: Date.now() });
    } catch (err) {
        console.log(`${err}`);
    }
}

/**
 * notifyUsers()
 * Sends an event to specific users. It never throws.
 *
 * @author Yu Zhang
 * @since 01/12/2026
 * @param userIds Array of Number or String
 * @param type EventType
 * @param listId Number
 * @param data Unknown
 * @returns Void
 */
export function notifyUsers(userIds: Array<number | string>, type: EventType, listId: number, data: unknown) {
    try {
        sendToUsers(userIds, { type, listId: String(listId), data, at: Date.now() });
    } catch (err) {
        console.log(`${err}`);
    }
}
