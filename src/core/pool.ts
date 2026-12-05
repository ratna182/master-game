/**
 * Generic object pool for zero-allocation reuse in the frame loop.
 * Items are acquired and released; the pool never shrinks below initial size.
 */

export class Pool<T extends { active: boolean }> {
  private readonly items: T[];
  private readonly create: () => T;
  private readonly reset: (item: T) => void;

  constructor(create: () => T, reset: (item: T) => void, initialSize: number) {
    this.create = create;
    this.reset = reset;
    this.items = [];
    for (let i = 0; i < initialSize; i++) {
      this.items.push(this._makeInactive(create()));
    }
  }

  private _makeInactive(item: T): T {
    item.active = false;
    this.reset(item);
    return item;
  }

  /** Acquire an inactive item, creating a new one if the pool is exhausted. */
  acquire(): T {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (!item.active) {
        item.active = true;
        return item;
      }
    }
    // Pool exhausted: grow it (rare in steady state)
    const item = this._makeInactive(this.create());
    this.items.push(item);
    item.active = true;
    return item;
  }

  /** Release an item back to the pool. */
  release(item: T): void {
    if (item.active) {
      item.active = false;
      this.reset(item);
    }
  }

  /** Iterate over all active items. */
  forEachActive(callback: (item: T) => void): void {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.active) {
        callback(item);
      }
    }
  }

  /** Release all active items. */
  releaseAll(): void {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.active) {
        item.active = false;
        this.reset(item);
      }
    }
  }

  get size(): number {
    return this.items.length;
  }

  get activeCount(): number {
    let count = 0;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].active) count++;
    }
    return count;
  }
}
