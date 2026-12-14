// Vendored from @openai/sites-vite-plugin 0.2.0 (openai/sites#9).
// See sites-vite-plugin.LICENSE for the upstream MIT license.
import { cp, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import { resolve } from "node:path";
import type { Plugin } from "vite";

export function sites({ portable }: { portable: boolean }): Plugin {
  let root = process.cwd();
  let command: "build" | "serve" = "build";
  let emitting: Promise<void> | undefined;

  return {
    name: "sites",
    configResolved(config) {
      root = config.root;
      command = config.command;
    },
    configureServer(server) {
      if (!portable) return;
      // A browser cannot assert a hosted visitor identity in local preview.
      server.middlewares.use((request, _response, next) => {
        for (const name of Object.keys(request.headers)) {
          if (name.startsWith("oai-authenticated-user-")) {
            removeHeader(request, name);
          }
        }
        next();
      });
    },
    async closeBundle() {
      if (command !== "build") return;

      const outputDirectory = resolve(root, "dist", ".openai");
      const privateConfig = resolve(root, ".openai", "hosting.json");
      const hostingConfig = existsSync(privateConfig)
        ? privateConfig
        : resolve(root, ".openai", "hosting.example.json");

      // The build has several environments. Serialize their writes to the manifest on Windows.
      emitting = (emitting ?? Promise.resolve()).then(async () => {
        await rm(outputDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
        await mkdir(outputDirectory, { recursive: true });
        await cp(hostingConfig, resolve(outputDirectory, "hosting.json"));
        await cp(resolve(root, "drizzle"), resolve(outputDirectory, "drizzle"), { recursive: true });
      });
      await emitting;
    },
  };
}

export function removeHeader(request: IncomingMessage, name: string): void {
  delete request.headers[name];
  for (let index = request.rawHeaders.length - 2; index >= 0; index -= 2) {
    if (request.rawHeaders[index]?.toLowerCase() === name) {
      request.rawHeaders.splice(index, 2);
    }
  }
}
