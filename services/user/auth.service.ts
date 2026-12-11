import {
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthRepository } from '../../repositories/user/auth.repository';
import { LoginDto } from '../../user/dto/login.dto';
import { RegisterDto } from '../../user/dto/register.dto';
import { UserFileLogger } from './userFileLogger'; 

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly fileLogger: UserFileLogger;

  constructor(
    @Inject(AuthRepository) private readonly authRepo: AuthRepository,
    @Optional() @Inject(UserFileLogger) fileLogger?: UserFileLogger,
  ) {
    this.fileLogger = fileLogger ?? new UserFileLogger();
  }

  async register(dto: RegisterDto) {
    try {
      const normalizedEmail = dto.email.trim().toLowerCase();
      const existing = await this.authRepo.findActiveAccountByEmail(normalizedEmail);
      if (existing) {
        this.fileLogger.warn('Register respins: email deja existent', {
          email: normalizedEmail,
        });
        throw new ConflictException('Există deja un cont cu acest email.');
      }

      const passwordHash = await bcrypt.hash(dto.password, 10);
      const created = await this.authRepo.createUserAccount({
        email: normalizedEmail,
        password_hash: passwordHash,
        full_name: dto.fullName,
      });

      this.logger.log(`Cont nou creat pentru user #${created.id} (${created.email})`);
      this.fileLogger.info('Cont nou creat', {
        userId: created.id,
        email: created.email,
      });
      return this.sanitizeAccount(created);
    } catch (err) {
      if (err instanceof ConflictException) {
        throw err;
      }
      this.fileLogger.error('Eroare neașteptată la register', err);
      throw new InternalServerErrorException('Eroare la crearea contului.');
    }
  }

  async login(dto: LoginDto) {
    try {
      const normalizedEmail = dto.email.trim().toLowerCase();
      const account = await this.authRepo.findActiveAccountByEmail(normalizedEmail);
      if (!account) {
        this.fileLogger.warn('Login eșuat: cont inexistent sau șters logic', {
          email: normalizedEmail,
        });
        throw new UnauthorizedException('Email sau parolă incorectă.');
      }

      if (!account.is_active) {
        this.fileLogger.warn('Login eșuat: cont inactiv', {
          userId: account.id,
          email: account.email,
        });
        throw new UnauthorizedException('Email sau parolă incorectă.');
      }

      const isMatch = await bcrypt.compare(dto.password, account.password_hash);
      if (!isMatch) {
        this.fileLogger.warn('Login eșuat: parolă incorectă', {
          userId: account.id,
          email: account.email,
        });
        throw new UnauthorizedException('Email sau parolă incorectă.');
      }

      this.logger.log(`Login reușit pentru user #${account.id} (${account.email})`);
      this.fileLogger.info('Login reușit', {
        userId: account.id,
        email: account.email,
      });
      return {
        authenticated: true,
        user: this.sanitizeAccount(account),
      };
    } catch (err) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      this.fileLogger.error('Eroare neașteptată la login', err);
      throw new InternalServerErrorException('Eroare la autentificare.');
    }
  }

  private sanitizeAccount(account: any) {
    const { password_hash, ...safeAccount } = account;
    return safeAccount;
  }
}