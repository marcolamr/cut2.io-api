import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';

import { LoggerService } from '~/common/logger/logger.service';
import * as drizzleService from '~/database/drizzle.service';
import { roles, users } from '~/database/schema';

import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    @Inject(drizzleService.DRIZZLE) private db: drizzleService.DrizzleDB,
    private jwtService: JwtService,
    private configService: ConfigService,
    private logger: LoggerService,
  ) {
    this.logger.setContext(AuthService.name);
  }

  async register(registerDto: RegisterDto) {
    this.logger.log(`Registering new user: ${registerDto.email}`);

    // Verifica se usuário já existe
    const [existingUser] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, registerDto.email))
      .limit(1);

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // Busca role padrão (user)
    const [userRole] = await this.db
      .select()
      .from(roles)
      .where(eq(roles.name, 'user'))
      .limit(1);

    if (!userRole) {
      throw new Error('Default role not found');
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    // Cria usuário
    const [newUser] = await this.db
      .insert(users)
      .values({
        email: registerDto.email,
        password: hashedPassword,
        name: registerDto.name,
        roleId: userRole.id,
      })
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
      });

    this.logger.log(`User registered successfully: ${newUser.email}`);

    return {
      user: newUser,
      accessToken: this.generateAccessToken(
        newUser.id,
        newUser.email,
        userRole.name,
      ),
    };
  }

  async login(loginDto: LoginDto) {
    this.logger.log(`Login attempt for: ${loginDto.email}`);

    const [user] = await this.db
      .select({
        id: users.id,
        email: users.email,
        password: users.password,
        name: users.name,
        isActive: users.isActive,
        roleId: users.roleId,
      })
      .from(users)
      .where(eq(users.email, loginDto.email))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const [userRole] = await this.db
      .select({ name: roles.name })
      .from(roles)
      .where(eq(roles.id, user.roleId))
      .limit(1);

    this.logger.log(`User logged in successfully: ${user.email}`);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: userRole?.name,
      },
      accessToken: this.generateAccessToken(
        user.id,
        user.email,
        userRole?.name || 'user',
      ),
    };
  }

  private generateAccessToken(
    userId: string,
    email: string,
    role: string,
  ): string {
    const payload: JwtPayload = {
      sub: userId,
      email,
      role,
    };

    return this.jwtService.sign(payload);
  }

  async validateUser(userId: string) {
    const [user] = await this.db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        roleId: users.roleId,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    return user;
  }
}
