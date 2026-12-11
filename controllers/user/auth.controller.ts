import { Body, Controller, Inject, Post } from '@nestjs/common';
import { AuthService } from '../../services/user/auth.service';
import { LoginDto } from '../../user/dto/login.dto';
import { RegisterDto } from '../../user/dto/register.dto';

@Controller('user/auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
  ) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}