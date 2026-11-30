import { MigrationInterface, QueryRunner } from 'typeorm';

// Step 9.7 (after the mono sync): `point_payment_qr_tbl` of mono TRE-480
// leaves shared_user_db. It is renamed to _deprecated_*, like the order
// tables of 6B; DROP is stage 10 (step 10.4), a release of its own (rule 1 of
// 14/11/2026).
//
// Mono prod created the table from tag v7.0.0, so every copy of
// shared_user_db taken from mono prod after that tag has it. shared-user does
// not use it: point payment by QR lives in trend (D3), which owns the same
// rows in trend_db. shared-user has no entity and no query on this table.
//
// A database built from scratch (dev, test) has no such table: up and down
// skip. The foreign keys to `_deprecated_order_tbl`, `_deprecated_payment_tbl`
// (renamed in 6B, the keys followed) and `user_tbl` follow the renamed table,
// as in 6B. Step 10.4 must remove this table before `_deprecated_order_tbl` and
// `_deprecated_payment_tbl`, or MySQL refuses because of those keys.

const TABLE = 'point_payment_qr_tbl';
const PREFIX = '_deprecated_';

export class DeprecatePointPaymentQrTable1796005000100
  implements MigrationInterface
{
  name = 'DeprecatePointPaymentQrTable1796005000100';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await this.hasOnly(queryRunner, TABLE, `${PREFIX}${TABLE}`))) return;
    await queryRunner.query(
      `RENAME TABLE \`${TABLE}\` TO \`${PREFIX}${TABLE}\``,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!(await this.hasOnly(queryRunner, `${PREFIX}${TABLE}`, TABLE))) return;
    await queryRunner.query(
      `RENAME TABLE \`${PREFIX}${TABLE}\` TO \`${TABLE}\``,
    );
  }

  /** `from` exists and `to` does not => rename; `from` gone => skip; both => throw. */
  private async hasOnly(
    queryRunner: QueryRunner,
    from: string,
    to: string,
  ): Promise<boolean> {
    const hasFrom = await queryRunner.hasTable(from);
    const hasTo = await queryRunner.hasTable(to);
    if (hasFrom && hasTo) throw new Error(`Both ${from} and ${to} exist`);
    return hasFrom;
  }
}
