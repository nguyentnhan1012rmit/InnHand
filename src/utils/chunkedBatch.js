import { writeBatch } from "firebase/firestore";
import { db } from "../firebaseConfig";

/**
 * Firestore writeBatch has a hard limit of 500 operations per batch.
 * This helper automatically splits operations into chunks of BATCH_LIMIT
 * and commits them sequentially.
 *
 * Usage:
 *   const batcher = createChunkedBatch();
 *   batcher.set(docRef, data);
 *   batcher.update(docRef, data);
 *   batcher.delete(docRef);
 *   await batcher.commit(); // commits all chunks
 */

const BATCH_LIMIT = 499; // Leave 1 margin for safety

export function createChunkedBatch() {
  let operations = [];

  const addOp = (op) => {
    operations.push(op);
  };

  return {
    set(ref, data, options) {
      addOp({ type: "set", ref, data, options });
    },

    update(ref, data) {
      addOp({ type: "update", ref, data });
    },

    delete(ref) {
      addOp({ type: "delete", ref });
    },

    /** Returns the total number of queued operations */
    get size() {
      return operations.length;
    },

    /** Commits all operations in chunks of BATCH_LIMIT */
    async commit() {
      const chunks = [];
      for (let i = 0; i < operations.length; i += BATCH_LIMIT) {
        chunks.push(operations.slice(i, i + BATCH_LIMIT));
      }

      for (const chunk of chunks) {
        const batch = writeBatch(db);
        for (const op of chunk) {
          switch (op.type) {
            case "set":
              batch.set(op.ref, op.data, op.options || {});
              break;
            case "update":
              batch.update(op.ref, op.data);
              break;
            case "delete":
              batch.delete(op.ref);
              break;
          }
        }
        await batch.commit();
      }

      // Reset after commit
      operations = [];
    },
  };
}
