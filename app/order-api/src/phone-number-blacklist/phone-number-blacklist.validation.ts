import { createErrorCode, TErrorCodeValue } from 'src/app/app.validation';

export const PHONE_NUMBER_BLACKLISTED = 'PHONE_NUMBER_BLACKLISTED';
export const PHONE_NUMBER_BLACKLIST_NOT_FOUND =
  'PHONE_NUMBER_BLACKLIST_NOT_FOUND';
export const PHONE_NUMBER_BLACKLIST_HASH_SECRET_NOT_CONFIGURED =
  'PHONE_NUMBER_BLACKLIST_HASH_SECRET_NOT_CONFIGURED';
export const ERROR_REMOVE_PHONE_NUMBER_BLACKLIST =
  'ERROR_REMOVE_PHONE_NUMBER_BLACKLIST';

export type TPhoneNumberBlacklistErrorCodeKey =
  | typeof PHONE_NUMBER_BLACKLISTED
  | typeof PHONE_NUMBER_BLACKLIST_NOT_FOUND
  | typeof PHONE_NUMBER_BLACKLIST_HASH_SECRET_NOT_CONFIGURED
  | typeof ERROR_REMOVE_PHONE_NUMBER_BLACKLIST;

// 160301 - 160400
export const PhoneNumberBlacklistValidation: Record<
  TPhoneNumberBlacklistErrorCodeKey,
  TErrorCodeValue
> = {
  PHONE_NUMBER_BLACKLISTED: createErrorCode(
    160301,
    'This phone number has been blocked from registering a new account',
  ),
  PHONE_NUMBER_BLACKLIST_NOT_FOUND: createErrorCode(
    160302,
    'This phone number is not in the blacklist',
  ),
  PHONE_NUMBER_BLACKLIST_HASH_SECRET_NOT_CONFIGURED: createErrorCode(
    160303,
    'Phone number blacklist hash secret is not configured',
  ),
  ERROR_REMOVE_PHONE_NUMBER_BLACKLIST: createErrorCode(
    160304,
    'Error when removing phone number from the blacklist',
  ),
};
