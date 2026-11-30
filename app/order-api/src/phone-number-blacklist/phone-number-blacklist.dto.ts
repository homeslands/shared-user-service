import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, Matches } from 'class-validator';
import { VN_PHONE_NUMBER_REGEX } from 'src/auth/auth.constants';
import {
  INVALID_PHONENUMBER,
  INVALID_PHONENUMBER_FORMAT,
} from 'src/auth/auth.validation';

export class FindPhoneNumberBlacklistRequestDto {
  @ApiProperty({
    example: '0376295216',
    description:
      'The exact phone number to look up, 10 digits starting with 0. The server hashes it before searching',
  })
  @IsNotEmpty({ message: INVALID_PHONENUMBER })
  @Matches(VN_PHONE_NUMBER_REGEX, { message: INVALID_PHONENUMBER_FORMAT })
  phonenumber: string;
}

export class PhoneNumberBlacklistResponseDto {
  @ApiProperty()
  slug: string;

  @ApiProperty({ description: 'When the phone number was added to the list' })
  createdAt: Date;

  @ApiProperty({ description: 'When the registration block ends' })
  expiresAt: Date;

  @ApiProperty({ description: 'Whether the block has already lapsed' })
  isExpired: boolean;
}
