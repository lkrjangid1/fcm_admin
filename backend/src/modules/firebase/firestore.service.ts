import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { FirebaseService } from './firebase.service';
import { Firestore, CollectionReference, DocumentData, Query, Timestamp } from 'firebase-admin/firestore';

export interface QueryFilter {
  field: string;
  operator: FirebaseFirestore.WhereFilterOp;
  value: any;
}

export interface OrderBy {
  field: string;
  direction: 'asc' | 'desc';
}

export interface PaginationOptions {
  limit?: number;
  offset?: number;
  startAfter?: any;
}

@Injectable()
export class FirestoreService {
  private readonly logger = new Logger(FirestoreService.name);
  private db: Firestore;

  constructor(private firebaseService: FirebaseService) {
    this.db = this.firebaseService.getFirestore();
  }

  /**
   * Create a new document in a collection
   */
  async create<T extends Record<string, any>>(
    collection: string,
    data: T,
    userId?: string,
  ): Promise<string> {
    try {
      const now = Timestamp.now();
      const docData = {
        ...data,
        createdAt: now,
        updatedAt: now,
        ...(userId && { createdBy: userId, updatedBy: userId }),
      };

      const docRef = await this.db.collection(collection).add(docData);
      this.logger.debug(`Created document ${docRef.id} in ${collection}`);
      return docRef.id;
    } catch (error) {
      this.logger.error(`Error creating document in ${collection}`, error);
      throw error;
    }
  }

  /**
   * Create document with specific ID
   */
  async createWithId<T extends Record<string, any>>(
    collection: string,
    id: string,
    data: T,
    userId?: string,
  ): Promise<void> {
    try {
      const now = Timestamp.now();
      const docData = {
        ...data,
        id,
        createdAt: now,
        updatedAt: now,
        ...(userId && { createdBy: userId, updatedBy: userId }),
      };

      await this.db.collection(collection).doc(id).set(docData);
      this.logger.debug(`Created document ${id} in ${collection}`);
    } catch (error) {
      this.logger.error(`Error creating document ${id} in ${collection}`, error);
      throw error;
    }
  }

  /**
   * Read a document by ID
   */
  async read<T>(collection: string, id: string): Promise<T> {
    try {
      const docSnap = await this.db.collection(collection).doc(id).get();

      if (!docSnap.exists) {
        throw new NotFoundException(`Document ${id} not found in ${collection}`);
      }

      return { id: docSnap.id, ...docSnap.data() } as T;
    } catch (error) {
      this.logger.error(`Error reading document ${id} from ${collection}`, error);
      throw error;
    }
  }

  /**
   * Update a document
   */
  async update<T extends Record<string, any>>(
    collection: string,
    id: string,
    data: Partial<T>,
    userId?: string,
  ): Promise<void> {
    try {
      const updateData = {
        ...data,
        updatedAt: Timestamp.now(),
        ...(userId && { updatedBy: userId }),
      };

      await this.db.collection(collection).doc(id).update(updateData);
      this.logger.debug(`Updated document ${id} in ${collection}`);
    } catch (error) {
      this.logger.error(`Error updating document ${id} in ${collection}`, error);
      throw error;
    }
  }

  /**
   * Delete a document
   */
  async delete(collection: string, id: string): Promise<void> {
    try {
      await this.db.collection(collection).doc(id).delete();
      this.logger.debug(`Deleted document ${id} from ${collection}`);
    } catch (error) {
      this.logger.error(`Error deleting document ${id} from ${collection}`, error);
      throw error;
    }
  }

  /**
   * Query documents with filters
   */
  async query<T>(
    collection: string,
    filters: QueryFilter[] = [],
    orderBy?: OrderBy,
    pagination?: PaginationOptions,
  ): Promise<T[]> {
    try {
      let query: Query<DocumentData> = this.db.collection(collection);

      // Apply filters
      filters.forEach((filter) => {
        query = query.where(filter.field, filter.operator, filter.value);
      });

      // Apply ordering
      if (orderBy) {
        query = query.orderBy(orderBy.field, orderBy.direction);
      }

      // Apply pagination
      if (pagination?.startAfter) {
        query = query.startAfter(pagination.startAfter);
      }
      if (pagination?.offset) {
        query = query.offset(pagination.offset);
      }
      if (pagination?.limit) {
        query = query.limit(pagination.limit);
      }

      const snapshot = await query.get();
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as T));
    } catch (error) {
      this.logger.error(`Error querying ${collection}`, error);
      throw error;
    }
  }

  /**
   * Count documents matching filters
   */
  async count(collection: string, filters: QueryFilter[] = []): Promise<number> {
    try {
      let query: Query<DocumentData> = this.db.collection(collection);

      filters.forEach((filter) => {
        query = query.where(filter.field, filter.operator, filter.value);
      });

      const snapshot = await query.count().get();
      return snapshot.data().count;
    } catch (error) {
      this.logger.error(`Error counting documents in ${collection}`, error);
      throw error;
    }
  }

  /**
   * Batch write operations
   */
  async batchWrite(operations: Array<{
    type: 'create' | 'update' | 'delete';
    collection: string;
    id?: string;
    data?: any;
  }>): Promise<void> {
    try {
      const batch = this.db.batch();

      operations.forEach((op) => {
        const docRef = op.id
          ? this.db.collection(op.collection).doc(op.id)
          : this.db.collection(op.collection).doc();

        switch (op.type) {
          case 'create':
            batch.set(docRef, {
              ...op.data,
              id: docRef.id,
              createdAt: Timestamp.now(),
              updatedAt: Timestamp.now(),
            });
            break;
          case 'update':
            batch.update(docRef, {
              ...op.data,
              updatedAt: Timestamp.now(),
            });
            break;
          case 'delete':
            batch.delete(docRef);
            break;
        }
      });

      await batch.commit();
      this.logger.debug(`Executed batch write with ${operations.length} operations`);
    } catch (error) {
      this.logger.error('Error executing batch write', error);
      throw error;
    }
  }

  /**
   * Run transaction
   */
  async runTransaction<T>(
    updateFunction: (transaction: FirebaseFirestore.Transaction) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.db.runTransaction(updateFunction);
    } catch (error) {
      this.logger.error('Error running transaction', error);
      throw error;
    }
  }

  /**
   * Get collection reference
   */
  getCollection(collection: string): CollectionReference {
    return this.db.collection(collection);
  }

  /**
   * Get subcollection
   */
  getSubcollection(collection: string, docId: string, subcollection: string): CollectionReference {
    return this.db.collection(collection).doc(docId).collection(subcollection);
  }
}
