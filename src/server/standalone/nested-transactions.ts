type TransactionSync = <T>(closure: (view?: SyncStorage) => T) => T;
type SyncStorage = { transactionSync: TransactionSync };

// celld 0.5.1 fails a transactionSync() started inside another one through
// the same storage handle ("cannot start a transaction within a transaction",
// denoland/celld#226). Think saves every finished chat answer that way, so the
// answer was lost. celld passes each callback a view of its own transaction,
// and a nested call through that view becomes a savepoint, as in workerd.
// Remove this once the image runs celld 0.6.0 or later.
export function allowNestedTransactionSync(storage: DurableObjectStorage) {
  const handle: SyncStorage = storage;
  const start: TransactionSync = handle.transactionSync.bind(handle);
  let active: SyncStorage | undefined;
  handle.transactionSync = (closure) => {
    const outer = active;
    const run: TransactionSync = outer
      ? (nested) => outer.transactionSync(nested)
      : start;
    return run((view) => {
      active = view;
      try {
        return closure(view);
      } finally {
        active = outer;
      }
    });
  };
}
