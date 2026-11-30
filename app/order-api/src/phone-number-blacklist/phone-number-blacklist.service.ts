import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac } from 'crypto';
import moment from 'moment';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { SystemConfigKey } from 'src/system-config/system-config.constant';
import { SystemConfigService } from 'src/system-config/system-config.service';
import { EntityManager, Repository } from 'typeorm';
import { DEFAULT_BLACKLIST_PHONE_NUMBER_DURATION_DAYS } from './phone-number-blacklist.constant';
import {
  FindPhoneNumberBlacklistRequestDto,
  PhoneNumberBlacklistResponseDto,
} from './phone-number-blacklist.dto';
import { PhoneNumberBlacklist } from './phone-number-blacklist.entity';
import { PhoneNumberBlacklistException } from './phone-number-blacklist.exception';
import { PhoneNumberBlacklistValidation } from './phone-number-blacklist.validation';

@Injectable()
export class PhoneNumberBlacklistService {
  private readonly hashSecret: string;

  constructor(
    @InjectRepository(PhoneNumberBlacklist)
    private readonly phoneNumberBlacklistRepository: Repository<PhoneNumberBlacklist>,
    @Inject(WINSTON_MODULE_NEST_PROVIDER)
    private readonly logger: Logger,
    private readonly configService: ConfigService,
    private readonly systemConfigService: SystemConfigService,
  ) {
    this.hashSecret = this.configService.get<string>(
      'PHONE_NUMBER_BLACKLIST_HASH_SECRET',
    );
  }

  /**
   * Add a phone number to the blacklist, blocking it from registering a new
   * account until the configured duration has passed.
   *
   * Only the hash of the phone number is persisted. When the number is already
   * on the list, its block is restarted instead of inserting a duplicate.
   *
   * @param {string} phonenumber The plain phone number, hashed before saving
   * @param {EntityManager} manager Optional manager to join a running transaction
   */
  async block(phonenumber: string, manager?: EntityManager): Promise<void> {
    const context = `${PhoneNumberBlacklistService.name}.${this.block.name}`;

    const repository = manager
      ? manager.getRepository(PhoneNumberBlacklist)
      : this.phoneNumberBlacklistRepository;

    const phoneNumberHash = this.hashPhoneNumber(phonenumber);
    const durationInDays = await this.getBlockDurationInDays();
    const expiresAt = moment().add(durationInDays, 'days').toDate();

    const existing = await repository.findOne({ where: { phoneNumberHash } });
    const entry = existing ?? repository.create({ phoneNumberHash });
    entry.expiresAt = expiresAt;

    await repository.save(entry);
    this.logger.log(
      `Phone number blocked from registration until ${expiresAt.toISOString()}`,
      context,
    );
  }

  /**
   * Throw when the phone number is currently blocked from registering.
   *
   * An entry whose block has already lapsed is treated as not blocked, the row
   * itself is kept so a manager can still see the account was deleted.
   *
   * @param {string} phonenumber The plain phone number, hashed before searching
   * @throws {PhoneNumberBlacklistException} Throw if the number is still blocked
   */
  async validateNotBlacklisted(phonenumber: string): Promise<void> {
    const context = `${PhoneNumberBlacklistService.name}.${this.validateNotBlacklisted.name}`;

    const entry = await this.phoneNumberBlacklistRepository.findOne({
      where: { phoneNumberHash: this.hashPhoneNumber(phonenumber) },
    });
    if (!entry) return;
    if (this.isExpired(entry)) return;

    this.logger.warn(
      `Registration rejected, phone number is blacklisted until ${entry.expiresAt.toISOString()}`,
      context,
    );
    throw new PhoneNumberBlacklistException(
      PhoneNumberBlacklistValidation.PHONE_NUMBER_BLACKLISTED,
      `This phone number has been blocked from registering a new account until ${moment(
        entry.expiresAt,
      ).format('DD/MM/YYYY HH:mm')}`,
    );
  }

  /**
   * Look up a phone number in the blacklist by its hash.
   *
   * @param {FindPhoneNumberBlacklistRequestDto} requestData The plain phone number
   * @returns {Promise<PhoneNumberBlacklistResponseDto>} The matching entry
   * @throws {PhoneNumberBlacklistException} Throw if the number is not on the list
   */
  async findByPhoneNumber(
    requestData: FindPhoneNumberBlacklistRequestDto,
  ): Promise<PhoneNumberBlacklistResponseDto> {
    const context = `${PhoneNumberBlacklistService.name}.${this.findByPhoneNumber.name}`;

    const entry = await this.phoneNumberBlacklistRepository.findOne({
      where: {
        phoneNumberHash: this.hashPhoneNumber(requestData.phonenumber),
      },
    });
    if (!entry) {
      this.logger.warn(`Phone number is not in the blacklist`, context);
      throw new PhoneNumberBlacklistException(
        PhoneNumberBlacklistValidation.PHONE_NUMBER_BLACKLIST_NOT_FOUND,
      );
    }

    return {
      slug: entry.slug,
      createdAt: entry.createdAt,
      expiresAt: entry.expiresAt,
      isExpired: this.isExpired(entry),
    };
  }

  /**
   * Remove an entry from the blacklist so the phone number can register again.
   *
   * The row is deleted for good, the hash is the only trace of the number and
   * keeping a soft deleted copy would block a later delete-account of the same
   * number on the unique hash.
   *
   * @param {string} slug The slug returned when searching the blacklist
   * @throws {PhoneNumberBlacklistException} Throw if the entry does not exist
   */
  async remove(slug: string): Promise<void> {
    const context = `${PhoneNumberBlacklistService.name}.${this.remove.name}`;

    const entry = await this.phoneNumberBlacklistRepository.findOne({
      where: { slug },
    });
    if (!entry) {
      this.logger.warn(`Blacklist entry ${slug} not found`, context);
      throw new PhoneNumberBlacklistException(
        PhoneNumberBlacklistValidation.PHONE_NUMBER_BLACKLIST_NOT_FOUND,
      );
    }

    try {
      await this.phoneNumberBlacklistRepository.delete({ id: entry.id });
      this.logger.log(`Blacklist entry ${slug} removed`, context);
    } catch (error) {
      this.logger.error(
        `Error when removing blacklist entry ${slug}: ${error.message}`,
        error.stack,
        context,
      );
      throw new PhoneNumberBlacklistException(
        PhoneNumberBlacklistValidation.ERROR_REMOVE_PHONE_NUMBER_BLACKLIST,
      );
    }
  }

  async getBlockDurationInDays(): Promise<number> {
    const value = await this.systemConfigService.get(
      SystemConfigKey.BLACKLIST_PHONE_NUMBER_DURATION_DAYS,
    );
    const durationInDays = Number(value);
    if (!durationInDays || durationInDays <= 0)
      return DEFAULT_BLACKLIST_PHONE_NUMBER_DURATION_DAYS;
    return durationInDays;
  }

  private isExpired(entry: PhoneNumberBlacklist): boolean {
    return moment(entry.expiresAt).isSameOrBefore(moment());
  }

  /**
   * Hash a phone number with HMAC-SHA256 and a server side secret.
   *
   * HMAC keyed with a secret, not a plain digest: the phone number space is
   * small enough to be enumerated, so a plain SHA-256 of it could be reversed
   * with a rainbow table. The digest is deterministic so the same number
   * always maps to the same row and can be searched for, but it can not be
   * turned back into the phone number.
   *
   * @param {string} phonenumber The plain phone number
   * @returns {string} The hex digest
   * @throws {PhoneNumberBlacklistException} Throw if the secret is not configured
   */
  private hashPhoneNumber(phonenumber: string): string {
    if (!this.hashSecret) {
      throw new PhoneNumberBlacklistException(
        PhoneNumberBlacklistValidation.PHONE_NUMBER_BLACKLIST_HASH_SECRET_NOT_CONFIGURED,
      );
    }

    return createHmac('sha256', this.hashSecret)
      .update(this.normalizePhoneNumber(phonenumber))
      .digest('hex');
  }

  /**
   * Normalize a phone number so the same number always hashes the same way.
   *
   * Incoming requests are already pinned to 10 digits starting with 0 by
   * VN_PHONE_NUMBER_REGEX, so this matters for block(): that one is handed the
   * number as it sits in user_tbl, which was never format checked, so older
   * rows can hold a +84 form or separators. Folding them to 0xxxxxxxxx is what
   * lets a manager find such an account by typing the plain 10 digit number.
   *
   * @param {string} phonenumber The plain phone number
   * @returns {string} The normalized phone number
   */
  private normalizePhoneNumber(phonenumber: string): string {
    const raw = (phonenumber ?? '').trim();
    const digits = raw.replace(/\D/g, '');

    // Fall back to the raw value for non numeric phone numbers, otherwise they
    // would all normalize to an empty string and share a single hash
    if (!digits) return raw.toLowerCase();

    if (digits.startsWith('840')) return `0${digits.slice(3)}`;
    if (digits.startsWith('84')) return `0${digits.slice(2)}`;
    return digits;
  }
}
