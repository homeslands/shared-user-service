export enum VerificationMethod {
  EMAIL = 'email',
  PHONE_NUMBER = 'phone-number',
}

/**
 * Vietnamese phone number as it must be submitted: 10 digits starting with 0.
 * A country code form such as +84376295216 is rejected, callers send 0376295216.
 *
 * Deliberately looser than order-ui's VN_MOBILE_PHONE_REGEX, which also pins
 * the mobile prefixes (03/05/07/08/09) at the register step. The backend only
 * guards the shape so staff created and legacy landline numbers keep working.
 */
export const VN_PHONE_NUMBER_REGEX = /^0\d{9}$/;
