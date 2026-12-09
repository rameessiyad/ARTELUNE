/** Snapshot-based undo/redo stack. Framework- and canvas-agnostic: it only stores strings. */
export class History {
  private stack: string[] = [];
  private index = -1;

  constructor(private readonly limit = 50) {}

  reset(initial: string) {
    this.stack = [initial];
    this.index = 0;
  }

  get current(): string | undefined {
    return this.stack[this.index];
  }
  get canUndo() {
    return this.index > 0;
  }
  get canRedo() {
    return this.index >= 0 && this.index < this.stack.length - 1;
  }

  /** Records a new state. Returns false (and records nothing) if it equals the current state. */
  push(snapshot: string): boolean {
    if (snapshot === this.current) return false;
    this.stack = this.stack.slice(0, this.index + 1); // a new edit discards the redo branch
    this.stack.push(snapshot);
    if (this.stack.length > this.limit) this.stack.shift();
    this.index = this.stack.length - 1;
    return true;
  }

  undo(): string | null {
    if (!this.canUndo) return null;
    this.index -= 1;
    return this.stack[this.index] ?? null;
  }

  redo(): string | null {
    if (!this.canRedo) return null;
    this.index += 1;
    return this.stack[this.index] ?? null;
  }
}