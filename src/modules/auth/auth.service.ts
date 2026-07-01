import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AppConfig } from 'src/config/configuration';
import { Role } from 'src/common/enums';
import { UsersService } from 'src/modules/users/users.service';
import { User } from 'src/modules/users/entities/user.entity';
import { LoginDto, RegisterDto, TokensDto } from './dto/auth.dto';
import { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  async register(dto: RegisterDto): Promise<TokensDto> {
    const user = await this.users.create({
      email: dto.email,
      password: dto.password,
      fullName: dto.fullName,
      role: dto.role ?? Role.WORKER,
      organizationId: dto.organizationId,
    });
    return this.issueTokens(user);
  }

  async login(dto: LoginDto): Promise<TokensDto> {
    const user = await this.users.findByEmailWithSecret(dto.email);
    if (!user || !user.active) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await this.users.verifyPassword(user.passwordHash, dto.password);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    await this.users.updateLastLogin(user.id);
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string): Promise<TokensDto> {
    const { refreshSecret } = this.config.get('jwt', { infer: true });
    let payload: JwtPayload & { type: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, { secret: refreshSecret });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type');
    }

    const user = await this.users.findByEmailWithSecret(payload.email);
    if (!user || !user.active || !user.refreshTokenHash) {
      throw new UnauthorizedException('Session revoked');
    }
    const matches = await argon2.verify(user.refreshTokenHash, refreshToken).catch(() => false);
    if (!matches) {
      throw new UnauthorizedException('Refresh token mismatch');
    }
    return this.issueTokens(user);
  }

  async logout(userId: string): Promise<void> {
    await this.users.setRefreshTokenHash(userId, null);
  }

  private async issueTokens(user: User): Promise<TokensDto> {
    const jwtCfg = this.config.get('jwt', { infer: true });
    const basePayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId ?? null,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { ...basePayload, type: 'access' },
        { secret: jwtCfg.accessSecret, expiresIn: jwtCfg.accessTtl },
      ),
      this.jwt.signAsync(
        { ...basePayload, type: 'refresh' },
        { secret: jwtCfg.refreshSecret, expiresIn: jwtCfg.refreshTtl },
      ),
    ]);

    // Store hashed refresh token to allow rotation & server-side revocation.
    const refreshHash = await argon2.hash(refreshToken, { type: argon2.argon2id });
    await this.users.setRefreshTokenHash(user.id, refreshHash);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.ttlToSeconds(jwtCfg.accessTtl),
    };
  }

  private ttlToSeconds(ttl: string): number {
    const m = /^(\d+)([smhd])?$/.exec(ttl.trim());
    if (!m) return 900;
    const value = parseInt(m[1], 10);
    const unit = m[2] ?? 's';
    const mult = { s: 1, m: 60, h: 3600, d: 86400 }[unit] ?? 1;
    return value * mult;
  }
}
