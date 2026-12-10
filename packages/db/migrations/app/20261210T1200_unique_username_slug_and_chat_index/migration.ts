#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/612967c36001b682e7a8d16ebc5d9a4b3ce0b01b1896a27a7031eda1b1ecb59e/contract';
import endContract from '../../snapshots/612967c36001b682e7a8d16ebc5d9a4b3ce0b01b1896a27a7031eda1b1ecb59e/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/954fb255c6bad6ba229886db80fd1a8845f873242015f4d0cf15637c72f4e2a0/contract';
import startContract from '../../snapshots/954fb255c6bad6ba229886db80fd1a8845f873242015f4d0cf15637c72f4e2a0/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Chat',
        column: col('createdAt', 'timestamptz(3)', {
          notNull: true,
          default: fn(sql`now()`),
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.setDefault({
        schema: 'public',
        table: 'User',
        column: col('photo', 'text', { default: lit(''), codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'Room',
        constraint: 'Room_slug_key',
        columns: ['slug'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_username_key',
        columns: ['username'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Chat',
        index: 'Chat_roomId_createdAt_idx_71ac5cd0',
        columns: ['roomId', 'createdAt'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
