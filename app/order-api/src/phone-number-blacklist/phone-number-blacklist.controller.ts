import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  ValidationPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiResponseWithType } from 'src/app/app.decorator';
import { AppResponseDto } from 'src/app/app.dto';
import { RoleEnum } from 'src/role/role.enum';
import { HasRoles } from 'src/role/roles.decorator';
import {
  FindPhoneNumberBlacklistRequestDto,
  PhoneNumberBlacklistResponseDto,
} from './phone-number-blacklist.dto';
import { PhoneNumberBlacklistService } from './phone-number-blacklist.service';

@Controller('phone-number-blacklist')
@ApiTags('Phone Number Blacklist')
@ApiBearerAuth()
export class PhoneNumberBlacklistController {
  constructor(
    private readonly phoneNumberBlacklistService: PhoneNumberBlacklistService,
  ) {}

  // POST instead of GET on purpose: the phone number travels in the body so it
  // does not end up in access logs the way a query string would
  @Post('search')
  @HasRoles(RoleEnum.Manager, RoleEnum.Admin, RoleEnum.SuperAdmin)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Search a phone number in the registration blacklist',
    description:
      'The phone number is hashed server side and looked up by hash, the stored value is never reversed',
  })
  @ApiResponseWithType({
    status: HttpStatus.OK,
    description: 'The phone number is in the blacklist',
    type: PhoneNumberBlacklistResponseDto,
  })
  async findByPhoneNumber(
    @Body(new ValidationPipe({ transform: true, whitelist: true }))
    requestData: FindPhoneNumberBlacklistRequestDto,
  ) {
    const result =
      await this.phoneNumberBlacklistService.findByPhoneNumber(requestData);
    return {
      message: 'The phone number is in the blacklist',
      statusCode: HttpStatus.OK,
      timestamp: new Date().toISOString(),
      result,
    } as AppResponseDto<PhoneNumberBlacklistResponseDto>;
  }

  @Delete(':slug')
  @HasRoles(RoleEnum.Manager, RoleEnum.Admin, RoleEnum.SuperAdmin)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Remove a phone number from the registration blacklist',
  })
  @ApiResponseWithType({
    status: HttpStatus.OK,
    description: 'The phone number was removed from the blacklist',
    type: String,
  })
  async remove(@Param('slug') slug: string) {
    await this.phoneNumberBlacklistService.remove(slug);
    return {
      message: 'The phone number was removed from the blacklist',
      statusCode: HttpStatus.OK,
      timestamp: new Date().toISOString(),
    } as AppResponseDto<void>;
  }
}
