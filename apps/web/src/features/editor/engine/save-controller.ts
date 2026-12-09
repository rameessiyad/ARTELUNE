export type SaveStatus = "idle" | "unsaved" | "saving" | "saved" | "error" | "conflict";

export interface SaveDeps<P> {
  /** Serializes the current document. Must be synchronous so the revision matches the payload. */
  snapshot: () => P;
  /** Persists the payload against `baseVersion`; resolves with the new server version. Errors may carry `status`. */
  save: (payload: P, baseVersion: number) => Promise<{ version: number }>;
  debounceMs?: number;
}

const MAX_BACKOFF_MS = 30_000;

/**
 * Autosave state machine.
 *  - Debounces bursts of edits into one request.
 *  - One request in flight at a time; edits made meanwhile trigger a follow-up save.
 *  - "saved" is only reported after the server confirms AND no newer edits exist,
 *    so a stale response can never mark newer changes as saved.
 *  - Network/5xx errors retry with exponential backoff; 409 stops (conflict); other 4xx need manual retry.
 */
export class SaveController<P> {
  status: SaveStatus = "idle";
  version: number;
  private revision = 0;
  private savedRevision = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running: Promise<void> | null = null;
  private failures = 0;
  private listeners = new Set<() => void>();
  private disposed = false;

  constructor(private readonly deps: SaveDeps<P>, initialVersion: number) {
    this.version = initialVersion;
  }

  get isDirty() {
    return this.revision > this.savedRevision;
  }
  /** True while there is anything the user could lose by leaving the page. */
  get hasUnsavedWork() {
    return this.isDirty || this.status === "saving" || this.status === "error" || this.status === "conflict";
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  private currentStatus(): SaveStatus {
    return this.status;
  }

  private set(status: SaveStatus) {
    if (this.status === status) return;
    this.status = status;
    this.listeners.forEach((l) => l());
  }

  /** Call after every document change. */
  markDirty() {
    this.revision += 1;
    if (this.status === "conflict") return; // never auto-save over a newer server version
    if (this.status !== "saving") this.set("unsaved");
    this.schedule(this.deps.debounceMs ?? 1500);
  }

  private schedule(ms: number) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.run(), ms);
  }

  /** Saves immediately (Ctrl+S, leaving the editor). Resolves true when everything is persisted. */
  async flush(): Promise<boolean> {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.status === "conflict") return false;
    if (this.running) await this.running;
    if (this.isDirty || this.status === "error") await this.run();
    const final = this.currentStatus(); // re-read: run() may have changed it
    return !this.isDirty && final !== "error" && final !== "conflict";
  }

  /** Manual retry after an error. */
  retry() {
    this.failures = 0;
    return this.flush();
  }

  /** After the user reloads the latest server version. */
  rebase(version: number) {
    this.version = version;
    this.savedRevision = this.revision;
    this.failures = 0;
    this.set("saved");
  }

  private run(): Promise<void> {
    if (this.running) return this.running;
    this.running = this.loop().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async loop() {
    while (!this.disposed && this.isDirty && this.status !== "conflict") {
      const revisionAtSnapshot = this.revision;
      const payload = this.deps.snapshot();
      this.set("saving");
      try {
        const res = await this.deps.save(payload, this.version);
        this.version = res.version;
        this.savedRevision = Math.max(this.savedRevision, revisionAtSnapshot);
        this.failures = 0;
        this.set(this.isDirty ? "unsaved" : "saved"); // newer edits arrived mid-flight -> loop again
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (status === 409) return this.set("conflict");
        this.set("error");
        const retryable = status === undefined || status >= 500 || status === 429;
        if (retryable && !this.disposed) {
          this.failures += 1;
          this.schedule(Math.min(2000 * 2 ** (this.failures - 1), MAX_BACKOFF_MS));
        }
        return;
      }
    }
  }

  dispose() {
    this.disposed = true;
    if (this.timer) clearTimeout(this.timer);
    this.listeners.clear();
  }
}