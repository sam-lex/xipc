import * as net from 'net';

const SOCKET_PATH = '/home/light/tmp/polybar-xsse.sock'; // Ensure this path is correct

export class XIpcClient {
  // The static private instance of the class (the singleton container)
  private static instance: XIpcClient | null = null;

  // Instance properties
  private client: net.Socket | null = null;
  private isConnected: boolean = false;

  // 1. Private constructor prevents direct instantiation outside the class
  private constructor() {
    this.connect();
  }

  /**
   * 2. Static accessor method to get the single instance.
   * This is the only way to create or retrieve the client.
   */
  public static getInstance(): XIpcClient {
    if (!XIpcClient.instance) {
      XIpcClient.instance = new XIpcClient();
    }
    return XIpcClient.instance;
  }

  public disconnect() {
    if (this.client) {
      // Remove listeners to stop the automatic reconnection loop
      this.client.removeAllListeners();
      this.client.destroy(); // Forcefully close the underlying socket
      this.client = null;
    }
    this.isConnected = false;
    XIpcClient.instance = null; // Optional: Reset the singleton instance
    console.log('[Client] Disconnected and halted.');
  }

  private connect() {
    if (this.isConnected) return;

    // Use a flag to prevent multiple connection attempts while waiting
    this.isConnected = false;

    // Clean up any old client instance before creating a new one
    if (this.client) {
      this.client.removeAllListeners();
    }

    this.client = net.createConnection(SOCKET_PATH);

    this.client.on('connect', () => {
      this.isConnected = true;
      console.log('[Client] Connected to UDS.');
    });

    this.client.on('error', (err: Error) => {
      this.isConnected = false;
      console.error(`[Client] Connection error: ${err.message}. Retrying in 2s...`);
      // Attempt to reconnect after a short delay
      setTimeout(() => this.connect(), 2000);
    });

    this.client.on('close', () => {
      this.isConnected = false;
      console.log('[Client] Connection closed. Attempting reconnect in 2s...');
      setTimeout(() => this.connect(), 2000);
    });
  }

  /**
   * Sends data using the persistent socket. 
   * @param data The JavaScript object to be serialized and sent.
   */
  public send(data: object): boolean {
    if (!this.isConnected || !this.client) {
      // Log this warning only if the application is actively trying to log status.
      // This prevents excessive logs during initial connection attempts.
      // console.warn('[Client] Not connected. Data dropped.');
      return false;
    }

    const jsonString = JSON.stringify(data) + '\n'; // Append newline for robustness

    // Use client.write(), which sends data over the established connection
    const success = this.client.write(jsonString);

    if (!success) {
      // This indicates backpressure (server/OS buffer is full)
      console.warn('[Client] Socket buffer full (backpressure).');
    }
    return success;
  }
}
