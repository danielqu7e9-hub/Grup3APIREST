import type { Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import * as authServices from "../services/auth.services";

// Open sockets by user id (as String, because ids can come as number or string)
const clients = new Map<string, Set<WebSocket>>();

type AliveSocket = WebSocket & { isAlive?: boolean };

/**
 * attachWebSocket()
 * Creates the WebSocket server on the path /ws of the HTTP server. The user is authenticated
 * with the token query param or the TOKEN header, otherwise the socket is closed with code 4001.
 *
 * @author Yu Zhang
 * @since 01/12/2026
 * @param server Server
 * @returns Void
 */
export function attachWebSocket(server: Server) {
    const wss = new WebSocketServer({ server, path: "/ws" });

    wss.on("connection", async (socket, req) => {
        const ws = socket as AliveSocket;
        ws.on("error", (err) => console.log(`${err}`));

        try {
            const queryToken = new URL(req.url ?? "", "http://localhost").searchParams.get("token");
            const headerToken = req.headers["token"];
            const token = queryToken ?? (Array.isArray(headerToken) ? headerToken[0] : headerToken);
            if (!token) {
                ws.close(4001, "Unauthorized");
                return;
            }

            const user = await authServices.getByToken(token);
            if (!user) {
                ws.close(4001, "Unauthorized");
                return;
            }

            // The socket could have been closed while waiting for the database
            if (ws.readyState !== WebSocket.OPEN) return;

            const key = String(user.id);
            let sockets = clients.get(key);
            if (!sockets) {
                sockets = new Set();
                clients.set(key, sockets);
            }
            sockets.add(ws);

            ws.on("close", () => {
                sockets.delete(ws);
                if (sockets.size === 0 && clients.get(key) === sockets) clients.delete(key);
            });

            ws.isAlive = true;
            ws.on("pong", () => { ws.isAlive = true; });

            ws.send(JSON.stringify({ type: "ready", data: { userId: user.id } }));
        } catch (err) {
            console.log(`${err}`);
            ws.close(4001, "Unauthorized");
        }
    });

    // Heartbeat, closes the dead connections
    const interval = setInterval(() => {
        for (const socket of wss.clients) {
            const ws = socket as AliveSocket;
            if (ws.isAlive === false) {
                ws.terminate();
                continue;
            }
            ws.isAlive = false;
            ws.ping();
        }
    }, 30000);

    wss.on("close", () => clearInterval(interval));
}

/**
 * sendToUsers()
 * Sends a message to all the open sockets of these users.
 *
 * @author Yu Zhang
 * @since 01/12/2026
 * @param userIds Array of Number or String
 * @param message Object
 * @returns Void
 */
export function sendToUsers(userIds: Array<number | string>, message: object) {
    const payload = JSON.stringify(message);

    for (const id of new Set(userIds.map(String))) {
        for (const ws of clients.get(id) ?? []) {
            if (ws.readyState === WebSocket.OPEN) ws.send(payload);
        }
    }
}
