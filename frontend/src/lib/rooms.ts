import type { Socket } from "socket.io-client";

export function requestRoomCreation(socket: Socket, username: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let requestSent = false;

    const cleanup = () => {
      clearTimeout(timeout);
      socket.off("room-created", onRoomCreated);
      socket.off("connect_error", onConnectionError);
      socket.off("connect", onConnected);
    };
    const fail = (error: Error) => {
      cleanup();
      reject(error);
    };
    const onRoomCreated = (payload: unknown) => {
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("roomId" in payload) ||
        typeof payload.roomId !== "string" ||
        !payload.roomId
      ) {
        fail(new Error("The server returned an invalid room."));
        return;
      }
      cleanup();
      resolve(payload.roomId);
    };
    const onConnectionError = () =>
      fail(new Error("Unable to connect to the study server. Check your connection and try again."));
    const onConnected = () => {
      if (requestSent) return;
      requestSent = true;
      socket.emit("create-room", { username });
    };
    const timeout = setTimeout(
      () => fail(new Error("The server did not respond. Please try again.")),
      10_000,
    );

    socket.on("room-created", onRoomCreated);
    socket.on("connect_error", onConnectionError);
    socket.on("connect", onConnected);
    if (socket.connected) onConnected();
    else socket.connect();
  });
}
