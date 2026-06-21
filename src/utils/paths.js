import { fileURLToPath } from "url";
import { dirname } from "path";

/**
 * Get __filename and __dirname equivalents for ES modules.
 * @param {string} importMetaUrl - Pass `import.meta.url` from the calling module.
 * @returns {{ __filename: string, __dirname: string }}
 */
export function getModulePaths(importMetaUrl) {
  const __filename = fileURLToPath(importMetaUrl);
  const __dirname = dirname(__filename);
  return { __filename, __dirname };
}
