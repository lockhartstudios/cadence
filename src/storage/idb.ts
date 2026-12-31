import { toStorageError } from './errors'

/** Resolves when the data is really saved, not when the request is accepted. */
export function transaction<T>(
  db: IDBDatabase,
  stores: string[],
  mode: IDBTransactionMode,
  run: (tx: IDBTransaction) => IDBRequest<T> | void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(stores, mode)
      const request = run(tx)
      tx.oncomplete = () => resolve(request?.result as T)
      tx.onabort = () => reject(toStorageError(tx.error))
    } catch (error) {
      reject(toStorageError(error))
    }
  })
}
