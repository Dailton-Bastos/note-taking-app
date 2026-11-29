import { Controller, Body, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { PasswordResetService, Public } from '@nestjs/authentication';
import { ApiTags, ApiOperation, ApiAcceptedResponse, ApiBadRequestResponse } from '@nestjs/swagger';
import { emailSchema } from '@repo/schemas';
import type { EmailDto } from '@repo/schemas';
import { AuthInputValidationDto } from './dto/auth-input-validation.dto.js';

@Public()
@ApiTags('Auth')
@Controller('auth/password')
export class PasswordResetController {
  constructor(private readonly passwordResetService: PasswordResetService) {}

  @ApiOperation({ summary: 'Request password reset' })
  @ApiBadRequestResponse({
    description: 'Invalid email',
    type: AuthInputValidationDto,
  })
  @ApiAcceptedResponse({ description: 'Password reset link sent successfully' })
  @Post('forgot')
  @HttpCode(HttpStatus.ACCEPTED)
  forgot(@Body({ schema: emailSchema }) { email }: EmailDto) {
    this.passwordResetService.request(email);
  }
}
