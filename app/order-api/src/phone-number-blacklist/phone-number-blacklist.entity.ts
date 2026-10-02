import { AutoMap } from '@automapper/classes';
import { Base } from 'src/app/base.entity';
import { Column, Entity } from 'typeorm';

@Entity('phone_number_blacklist_tbl')
export class PhoneNumberBlacklist extends Base {
  /**
   * HMAC-SHA256 digest of the normalized phone number.
   *
   * The plain phone number is never stored: it is removed from the user row
   * when the account is deleted and only this one-way digest is kept, so the
   * original number can not be derived from this table. No @AutoMap on
   * purpose, the digest must never be exposed through a response DTO.
   */
  @Column({ name: 'phone_number_hash_column', unique: true })
  phoneNumberHash: string;

  @AutoMap()
  @Column({ name: 'expires_at_column', type: 'timestamp' })
  expiresAt: Date;
}
