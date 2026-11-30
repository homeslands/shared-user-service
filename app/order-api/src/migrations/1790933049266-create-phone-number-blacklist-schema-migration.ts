import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePhoneNumberBlacklistSchemaMigration1790933049266
  implements MigrationInterface
{
  name = 'CreatePhoneNumberBlacklistSchemaMigration1790933049266';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`phone_number_blacklist_tbl\` (\`id_column\` varchar(36) NOT NULL, \`slug_column\` varchar(255) NOT NULL, \`created_at_column\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at_column\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at_column\` datetime(6) NULL, \`created_by_column\` varchar(255) NULL, \`phone_number_hash_column\` varchar(255) NOT NULL, \`expires_at_column\` timestamp NOT NULL, UNIQUE INDEX \`IDX_c7d5421944320c4763d7e83f61\` (\`slug_column\`), UNIQUE INDEX \`IDX_6e1708ae03a9bee90596dd8017\` (\`phone_number_hash_column\`), PRIMARY KEY (\`id_column\`)) ENGINE=InnoDB`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_6e1708ae03a9bee90596dd8017\` ON \`phone_number_blacklist_tbl\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_c7d5421944320c4763d7e83f61\` ON \`phone_number_blacklist_tbl\``,
    );
    await queryRunner.query(`DROP TABLE \`phone_number_blacklist_tbl\``);
  }
}
