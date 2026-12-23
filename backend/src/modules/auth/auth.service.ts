import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { SafeUser } from "../../common/types/auth.types";
import { UsersRepository } from "../users/users.repository";
import { UsersService } from "../users/users.service";
import { JwtService } from "./jwt.service";
import { PasswordService } from "./password.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const username = this.normalizeUsername(dto.username);

    if (await this.usersRepository.findByEmail(email)) throw new ConflictException("Ya existe una cuenta con ese correo.");
    if (await this.usersRepository.findByUsername(username)) throw new ConflictException("Ese usuario ya esta tomado.");

    const user = await this.usersService.createUser({
      email,
      username,
      displayName: dto.displayName.trim(),
      password: dto.password,
      experienceLevel: dto.experienceLevel ?? "beginner",
    });

    return this.createSession(user);
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.usersRepository.findByEmail(email);
    if (!user) throw new UnauthorizedException("Credenciales invalidas.");

    const isPasswordValid = await this.passwordService.verify(dto.password, user.passwordHash);
    if (!isPasswordValid) throw new UnauthorizedException("Credenciales invalidas.");

    return this.createSession(this.usersRepository.toSafeUser(user), user.sessionVersion);
  }

  createSession(user: SafeUser, version = 0) {
    const session = this.jwtService.sign({
      sub: user.id, version,
      email: user.email,
      username: user.username,
      roles: user.roles,
    });

    return {
      user,
      token: session.token,
      expiresInSeconds: session.expiresInSeconds,
    };
  }

  private normalizeUsername(username: string) {
    return username
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 32);
  }
}
