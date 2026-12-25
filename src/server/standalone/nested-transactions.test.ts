import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { allowNestedTransactionSync } from "./nested-transactions";

// celld 0.5.1's rules on real SQLite: a call on the root handle always opens
// a top-level transaction, a call on a callback's view opens a savepoint.
function celldStorage(db: DatabaseSync, depth = 0) {
  return {
    transactionSync<T>(closure: (view: unknown) => T): T {
      const [start, commit, rollback] =
        depth === 0
          ? ["BEGIN", "COMMIT", "ROLLBACK"]
          : [
              `SAVEPOINT s${depth}`,
              `RELEASE s${depth}`,
              `ROLLBACK TO s${depth}; RELEASE s${depth}`,
            ];
      db.exec(start);
      try {
        const value = closure(celldStorage(db, depth + 1));
        db.exec(commit);
        return value;
      } catch (error) {
        db.exec(rollback);
        throw error;
      }
    },
  };
}

describe("allowNestedTransactionSync", () => {
  let db: DatabaseSync;
  let storage: DurableObjectStorage;
  const insert = (value: number) =>
    db.prepare("INSERT INTO example VALUES (?)").run(value);
  const values = () =>
    db
      .prepare("SELECT value FROM example ORDER BY value")
      .all()
      .map((row) => row.value);

  beforeEach(() => {
    db = new DatabaseSync(":memory:");
    db.exec("CREATE TABLE example (value INTEGER)");
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only transactionSync is used.
    storage = celldStorage(db) as unknown as DurableObjectStorage;
    allowNestedTransactionSync(storage);
  });

  it("commits nested calls with the outer transaction", () => {
    const result = storage.transactionSync(() => {
      insert(1);
      storage.transactionSync(() => {
        insert(2);
        storage.transactionSync(() => insert(3));
      });
      storage.transactionSync(() => insert(4));
      return "done";
    });

    expect(result).toBe("done");
    expect(values()).toEqual([1, 2, 3, 4]);
  });

  it("rolls back only a nested call whose error is caught", () => {
    storage.transactionSync(() => {
      insert(1);
      expect(() =>
        storage.transactionSync(() => {
          insert(2);
          throw new Error("inner");
        }),
      ).toThrow("inner");
      insert(3);
    });

    expect(values()).toEqual([1, 3]);
  });

  it("rolls back everything when the outer call fails, then works again", () => {
    expect(() =>
      storage.transactionSync(() => {
        storage.transactionSync(() => insert(1));
        throw new Error("outer");
      }),
    ).toThrow("outer");
    storage.transactionSync(() => insert(2));

    expect(values()).toEqual([2]);
  });
});
