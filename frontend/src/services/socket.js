import { io } from "socket.io-client";

let socketInstance = null;
let pollingInterval = null;
let pollingInFlight = false;
const POLLING_INTERVAL_MS = 5000;

export function connectSocket(token, options = {}) {
  if (!token) return null;

  disconnectSocket();
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "";
  const apiOrigin = /^https?:\/\//i.test(apiBaseUrl)
    ? new URL(apiBaseUrl).origin
    : window.location.origin;
  const socketUrl = import.meta.env.VITE_SOCKET_URL || apiOrigin;
  socketInstance = io(socketUrl, {
    auth: { token },
    transports: ["polling", "websocket"],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
  });

  socketInstance.on("connect", () => {
    stopPolling();
    options.onConnect?.();
  });
  socketInstance.on("disconnect", (reason) => {
    options.onDisconnect?.(reason);
    if (reason !== "io client disconnect") startPolling(options);
  });
  socketInstance.on("connect_error", (error) => {
    options.onError?.(error);
    startPolling(options);
  });
  socketInstance.io.on("reconnect_failed", () => startPolling(options));

  return socketInstance;
}

function startPolling(options = {}) {
  if (
    pollingInterval
    || (!options.fetchStudentOrders && !options.fetchKitchenOrders)
  ) {
    return;
  }

  pollingInterval = setInterval(async () => {
    if (pollingInFlight) return;
    pollingInFlight = true;
    try {
      if (options.fetchStudentOrders) {
        const result = await options.fetchStudentOrders();
        options.onStudentOrders?.(result.orders || []);
      }
      if (options.fetchKitchenOrders) {
        const result = await options.fetchKitchenOrders();
        options.onKitchenOrders?.(result);
      }
    } catch (error) {
      console.error("[Polling] Failed to refresh order data:", error);
      options.onPollingError?.(error);
    } finally {
      pollingInFlight = false;
    }
  }, POLLING_INTERVAL_MS);
}

export function stopPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
    pollingInFlight = false;
  }
}

export function disconnectSocket() {
  stopPolling();
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

export function getSocket() {
  return socketInstance;
}

export function isConnected() {
  return socketInstance?.connected ?? false;
}

export function reconnectSocket() {
  socketInstance?.connect();
}
