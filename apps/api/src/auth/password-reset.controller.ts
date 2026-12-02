import { Controller, Body, Post, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { PasswordResetService, Public } from '@nestjs/authentication';
import {
  ApiTags,
  ApiOperation,
  ApiAcceptedResponse,
  ApiOkResponse,
  ApiBadRequestResponse,
} from '@nestjs/swagger';
import { emailSchema, resetPasswordSchema } from '@repo/schemas';
import type { EmailDto, ResetPasswordDto } from '@repo/schemas';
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
  async forgot(@Body({ schema: emailSchema }) { email }: EmailDto) {
    await this.passwordResetService.request(email);
  }

  @ApiOperation({ summary: 'Reset password' })
  @ApiBadRequestResponse({
    description: 'Invalid or expired link',
    example: new BadRequestException('Invalid or expired link').getResponse(),
  })
  @ApiOkResponse({ description: 'Password has been reset successfully' })
  @Post('reset')
  @HttpCode(HttpStatus.OK)
  async reset(@Body({ schema: resetPasswordSchema }) { token, password }: ResetPasswordDto) {
    const result = await this.passwordResetService.reset(token, password, { signIn: true });

    if (!result) {
      throw new BadRequestException('Invalid or expired link');
    }
  }
}
