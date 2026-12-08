/** Reads a /pricing deep-link hash safely: returns a plain anchor id, or null for anything malformed. */
export function readHash(hash: string): string | null {
  let id: string;
  try {
    id = decodeURIComponent(hash.replace(/^#/, ""));
  } catch {
    return null; // malformed escape such as "#%E0%A4%A"
  }
  return /^[a-z0-9-]{1,60}$/.test(id) ? id : null;
}
