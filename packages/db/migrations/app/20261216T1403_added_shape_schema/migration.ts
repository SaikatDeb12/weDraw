#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/612967c36001b682e7a8d16ebc5d9a4b3ce0b01b1896a27a7031eda1b1ecb59e/contract';
import startContract from '../../snapshots/612967c36001b682e7a8d16ebc5d9a4b3ce0b01b1896a27a7031eda1b1ecb59e/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c14a23d1fed0f280bc9052231b7324409f42427462d0a47764a63819626d744c/contract';
import endContract from '../../snapshots/c14a23d1fed0f280bc9052231b7324409f42427462d0a47764a63819626d744c/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Shape',
        columns: [
          col('color', 'text', {
            notNull: true,
            default: lit('#000000'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('data', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('roomId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Shape',
        index: 'Shape_roomId_id_idx_4de6d13f',
        columns: ['roomId', 'id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Shape',
        index: 'Shape_roomId_idx_fe51d647',
        columns: ['roomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Shape',
        index: 'Shape_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Shape',
        foreignKey: {
          name: 'Shape_roomId_fkey',
          columns: ['roomId'],
          references: { schema: 'public', table: 'Room', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Shape',
        foreignKey: {
          name: 'Shape_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
