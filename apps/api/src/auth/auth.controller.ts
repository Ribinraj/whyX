import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { AuthService } from './auth.service';
import { LogoutDto, RefreshTokenDto, RequestOtpDto, VerifyOtpDto } from './auth.dto';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('otp/request')
  @ApiOperation({ summary: 'Request a rate-limited mobile OTP' })
  requestOtp(@Body() dto: RequestOtpDto, @Headers('x-forwarded-for') requestIp?: string) {
    return this.auth.requestOtp(dto, requestIp?.split(',')[0]?.trim());
  }

  @Public()
  @Post('otp/verify')
  @ApiOperation({ summary: 'Verify OTP, register when requested, and issue tokens' })
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyOtp(dto);
  }

  @Public()
  @Post('refresh')
  refresh(@Body() dto: RefreshTokenDto) {
    return this.auth.refresh(dto);
  }

  @Public()
  @Post('logout')
  logout(@Body() dto: LogoutDto) {
    return this.auth.logout(dto.refreshToken);
  }

  @Get('me')
  @ApiBearerAuth()
  profile(@CurrentUser() principal: AuthPrincipal) {
    return this.auth.profile(principal);
  }
}
