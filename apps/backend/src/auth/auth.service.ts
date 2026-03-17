import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService:   JwtService,
    private readonly config:        ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<{ user: Omit<User, 'passwordHash'>; accessToken: string }> {
    const user = await this.usersService.create({
      email:    dto.email,
      password: dto.password,
      fullName: dto.fullName,
      role:     dto.role,
    });

    const accessToken = this.generateToken(user);
    const { passwordHash, ...safeUser } = user;
    return { user: safeUser as any, accessToken };
  }

  async login(dto: LoginDto): Promise<{ user: Omit<User, 'passwordHash'>; accessToken: string }> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await this.usersService.validatePassword(user, dto.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    if (!user.isActive) throw new UnauthorizedException('Account is disabled');

    const accessToken = this.generateToken(user);
    const { passwordHash, ...safeUser } = user;
    return { user: safeUser as any, accessToken };
  }

  async validateUser(userId: string): Promise<User> {
    return this.usersService.findById(userId);
  }

  private generateToken(user: User): string {
    const payload = { sub: user.id, email: user.email, role: user.role };
    return this.jwtService.sign(payload, {
      secret:    this.config.get('JWT_SECRET'),
      expiresIn: this.config.get('JWT_EXPIRES_IN', '15m'),
    });
  }
}
