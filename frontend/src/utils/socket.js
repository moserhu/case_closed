let socket = null;
let pendingMessages = [];
let reconnectTimer = null;
let lastOptions = null;
let lastOnConnected = null;
let lastOnMessage = null;

function getWebSocketUrl() {
  const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws';
  const host = window.location.host;
  return `${scheme}://${host}/ws`;
}

function scheduleReconnect() {
  if (!lastOptions || lastOptions.autoReconnect === false) return;
  if (reconnectTimer) return;

  const delayMs = lastOptions.reconnectDelayMs || 750;
  reconnectTimer = window.setTimeout(() => {
    reconnectTimer = null;
    connectWebSocket(lastOnConnected, lastOnMessage, lastOptions);
  }, delayMs);
}

/**
 * options:
 * - role: 'host'|'player'
 * - roomCode
 * - hostToken
 * - onClose
 * - autoReconnect (default true)
 * - reconnectDelayMs (default 750)
 * - onOpenMessages: array of message objects to send on open (e.g. join_room)
 */
export function connectWebSocket(onConnectedCallback, onMessageCallback, options = {}) {
  lastOptions = options;
  lastOnConnected = onConnectedCallback;
  lastOnMessage = onMessageCallback;

  if (socket && socket.readyState !== WebSocket.CLOSED) {
    console.log('Already connected ✅');
    if (onConnectedCallback) onConnectedCallback();
    if (onMessageCallback) socket.onmessage = onMessageCallback;
    return;
  }

  socket = new WebSocket(getWebSocketUrl());
  console.log('Connecting to WebSocket...');

  window.socket = socket;

  socket.onopen = () => {
    console.log('WebSocket connected ✅');

    // Host reconnect support (existing behavior)
    if (options.role === 'host' && options.roomCode && options.hostToken) {
      sendMessage({
        action: 'host_reconnect',
        roomCode: options.roomCode,
        hostToken: options.hostToken,
      });
    }

    // Optional on-open messages (player join/reconnect, etc.)
    if (Array.isArray(options.onOpenMessages)) {
      options.onOpenMessages.forEach((m) => sendMessage(m));
    }

    // Flush queued payloads
    pendingMessages.forEach((msg) => socket.send(msg));
    pendingMessages = [];

    if (onConnectedCallback) onConnectedCallback();
  };

  if (onMessageCallback) {
    socket.onmessage = onMessageCallback;
  }

  socket.onclose = () => {
    console.log('WebSocket disconnected ❌');
    if (options.onClose) options.onClose();
    scheduleReconnect();
  };

  socket.onerror = (error) => {
    console.error('WebSocket error:', error);
  };
}

export function sendMessage(message) {
  const messageString = JSON.stringify(message);

  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(messageString);
  } else {
    console.log('WebSocket not open yet, queueing message...');
    pendingMessages.push(messageString);
  }
}
