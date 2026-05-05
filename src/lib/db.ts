/**
 * @module db
 * @description In-memory data store used as a database placeholder for MVP/demo mode.
 * Provides async CRUD operations that mirror a typical ORM interface, making it
 * straightforward to swap for Prisma queries in production.
 *
 * @remarks
 * This module is being progressively replaced by Prisma-backed queries in
 * {@link module:data-service} and {@link module:live-data}. New features should
 * use `prisma` directly rather than creating new InMemoryStore instances.
 */

/** Generic database record shape. */
export type DbRecord = Record<string, unknown>;

/**
 * A generic in-memory data store with async CRUD operations.
 *
 * @typeParam T - Entity type that must have a string `id` field.
 *
 * @example
 * ```ts
 * interface Property { id: string; name: string; city: string }
 * const store = new InMemoryStore<Property>();
 * store.seed([{ id: "1", name: "Casa Romagna", city: "Forlì" }]);
 * const all = await store.findAll(); // [{ id: "1", ... }]
 * ```
 */
export class InMemoryStore<T extends { id: string }> {
  private data: Map<string, T> = new Map();

  /** Retrieve all records. */
  async findAll(): Promise<T[]> {
    return Array.from(this.data.values());
  }

  /**
   * Find a single record by its ID.
   * @param id - The unique identifier of the record.
   * @returns The matching record, or `undefined` if not found.
   */
  async findById(id: string): Promise<T | undefined> {
    return this.data.get(id);
  }

  /**
   * Insert a new record. Overwrites if the ID already exists.
   * @param item - The record to insert.
   * @returns The inserted record.
   */
  async create(item: T): Promise<T> {
    this.data.set(item.id, item);
    return item;
  }

  /**
   * Partially update an existing record.
   * @param id - The ID of the record to update.
   * @param updates - Partial fields to merge into the existing record.
   * @returns The updated record, or `undefined` if the ID was not found.
   */
  async update(id: string, updates: Partial<T>): Promise<T | undefined> {
    const existing = this.data.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates } as T;
    this.data.set(id, updated);
    return updated;
  }

  /**
   * Delete a record by ID.
   * @param id - The ID of the record to delete.
   * @returns `true` if the record existed and was removed, `false` otherwise.
   */
  async delete(id: string): Promise<boolean> {
    return this.data.delete(id);
  }

  /**
   * Filter records by a predicate function.
   * @param predicate - A function that returns `true` for records to include.
   * @returns An array of matching records.
   */
  async filter(predicate: (item: T) => boolean): Promise<T[]> {
    return Array.from(this.data.values()).filter(predicate);
  }

  /** Get the total number of records in the store. */
  async count(): Promise<number> {
    return this.data.size;
  }

  /**
   * Bulk-load records into the store. Typically called at app startup
   * to hydrate demo/seed data.
   * @param items - Array of records to insert.
   */
  seed(items: T[]): void {
    items.forEach((item) => this.data.set(item.id, item));
  }
}
