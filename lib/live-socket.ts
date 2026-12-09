import { io } from "socket.io-client";

/** The API's own live address. Without it the socket goes through this site's `/socket.io` proxy. */
const direct = process.env.NEXT_PUBLIC_SOCKET_URL;

/**
 * A socket on the API's live namespace. With `NEXT_PUBLIC_SOCKET_URL` it asks
 * the API itself for a real WebSocket first and falls back to long polling.
 * Without it the socket goes through this site's own proxy, which carries
 * long polling only, so it starts on polling as Socket.IO does by default.
 *
 * `sessionId` joins one discussion's board; `feed: "lists"` gets only
 * `changed { subjectId }` when something a list shows has changed.
 */
export const liveSocket = (auth: { sessionId: string } | { feed: "lists" }) =>
  io(direct || `${window.location.origin}/discussions`, {
    auth,
    ...(direct ? { transports: ["websocket", "polling"], tryAllTransports: true } : {}),
  });
