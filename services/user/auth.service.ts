import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthRepository } from '../../repositories/user/auth.repository';
import { LoginDto } from '../../user/dto/login.dto';
import { RegisterDto } from '../../user/dto/register.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(AuthRepository) private readonly authRepo: AuthRepository,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.authRepo.findActiveAccountByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Există deja un cont cu acest email.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const created = await this.authRepo.createUserAccount({
      email: dto.email,
      password_hash: passwordHash,
      full_name: dto.fullName,
    });

    this.logger.log(`Cont nou creat pentru user #${created.id} (${created.email})`);
    return this.sanitizeAccount(created);
  }

  async login(dto: LoginDto) {
    const account = await this.authRepo.findActiveAccountByEmail(dto.email);
    if (!account || !account.is_active) {
      throw new UnauthorizedException('Email sau parolă incorectă.');
    }

    const isMatch = await bcrypt.compare(dto.password, account.password_hash);
    if (!isMatch) {
      throw new UnauthorizedException('Email sau parolă incorectă.');
    }

    this.logger.log(`Login reușit pentru user #${account.id} (${account.email})`);
    return {
      authenticated: true,
      user: this.sanitizeAccount(account),
    };
  }

  private sanitizeAccount(account: any) {
    const { password_hash, ...safeAccount } = account;
    return safeAccount;
  }
}