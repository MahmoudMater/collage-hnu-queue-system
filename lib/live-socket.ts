import { io } from "socket.io-client";

/**
 * A socket on the API's live namespace. It asks for a real WebSocket first
 * and falls back to long polling where one cannot be opened, for example
 * through this site's own `/socket.io` proxy. Set `NEXT_PUBLIC_SOCKET_URL` to
 * the API's own address in production so the WebSocket is used.
 *
 * `sessionId` joins one discussion's board; `feed: "lists"` gets only
 * `changed { subjectId }` when something a list shows has changed.
 */
export const liveSocket = (auth: { sessionId: string } | { feed: "lists" }) =>
  io(process.env.NEXT_PUBLIC_SOCKET_URL ?? `${window.location.origin}/discussions`, {
    auth,
    transports: ["websocket", "polling"],
    tryAllTransports: true,
  });
