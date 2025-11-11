import * as net from 'net';
import * as fs from 'fs';
import { EventEmitter } from 'events';

// Define the path where the socket file will live
const SOCKET_PATH = '/home/light/tmp/polybar-xsse.sock';

// --- Interface for IPC Communication ---
// Emits the parsed JSON object
export interface XIpcEvents {
  on(event: 'data', listener: (data: any) => void): this;
}

export class XIpc extends (EventEmitter as { new(): EventEmitter & XIpcEvents }) {
  private server: net.Server | null = null;
  
  constructor() {
    super();
    this._ensureSocketClean();
  }

  /**
   * Ensures any old socket file is removed before starting the new server.
   */
  private _ensureSocketClean() {
    if (fs.existsSync(SOCKET_PATH)) {
      try {
        fs.unlinkSync(SOCKET_PATH);
      } catch (error) {
        console.error(`[IPC] Could not remove old socket file at ${SOCKET_PATH}:`, error);
        process.exit(1); // Exit if we can't clean up
      }
    }
  }

  /**
   * Starts the UDS server to listen for data.
   */
  public start() {
    this.server = net.createServer((socket) => {
      // When data is received from the client (e.g., Polybar click or script)
      socket.on('data', (data) => {
        const jsonString = data.toString().trim();
        
        try {
          // Attempt to parse the incoming string as JSON
          const dataObject = JSON.parse(jsonString);
          
          // Emit the parsed object
          this.emit('data', dataObject);
          // console.log(`[IPC] Received JSON object.`);
          
        } catch (error) {
          console.error(error);
          // console.warn(`[INV] "${jsonString}"`);
          // You might choose to emit a different event or ignore invalid data
        }
      });

      // Ensure the socket is closed after the command is processed
      socket.on('end', () => {
        socket.end();
      });
    });

    // Handle errors like EADDRINUSE (socket still in use)
    this.server.on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`[IPC] Address ${SOCKET_PATH} is already in use. Retrying in 1s...`);
        setTimeout(() => this.server?.close(() => this.server?.listen(SOCKET_PATH)), 1000);
      } else {
        console.error(`[IPC] Server error:`, err);
      }
    });

    this.server.listen(SOCKET_PATH, () => {
      // console.log(`[IPC] UDS listening at ${SOCKET_PATH}`);
    });
  }

  /**
   * Stops the UDS server and cleans up the socket file.
   */
  public stop() {
    if (this.server) {
      this.server.close(() => {
        console.log('[IPC] UDS server closed.');
        if (fs.existsSync(SOCKET_PATH)) {
          fs.unlinkSync(SOCKET_PATH);
        }
      });
    }
  }
}

// Optional: Handle process exit signals to ensure the socket file is cleaned up
process.on('SIGINT', () => {
  const ipc = new XIpc();
  ipc.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  const ipc = new XIpc();
  ipc.stop();
  process.exit(0);
});

