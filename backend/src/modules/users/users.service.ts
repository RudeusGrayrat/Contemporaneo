import { Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CreatorStatus, PlatformRole, SubscriptionTier } from "../../common/types/auth.types";
import { PasswordService } from "../auth/password.service";
import { UsersRepository } from "./users.repository";

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordService: PasswordService,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    this.ensureDefaultAdmin();
  }

  findAllSafe() {
    return this.usersRepository.findAll().map((user) => this.usersRepository.toSafeUser(user));
  }

  findSafeById(id: string) {
    const user = this.usersRepository.findById(id);
    return user ? this.usersRepository.toSafeUser(user) : null;
  }

  async createUser(input: { email: string; username: string; displayName: string; password: string }) {
    const passwordHash = await this.passwordService.hash(input.password);
    const user = this.usersRepository.create({
      ...input,
      passwordHash,
      roles: [PlatformRole.User],
      subscriptionTier: SubscriptionTier.Free,
      creatorStatus: CreatorStatus.None,
    });

    return this.usersRepository.toSafeUser(user);
  }

  grantMember(userId: string, tier: SubscriptionTier) {
    return this.usersRepository.update(userId, (user) => ({
      ...user,
      subscriptionTier: tier,
      roles: Array.from(new Set([...user.roles, PlatformRole.Member])),
    }));
  }

  activateCreator(userId: string) {
    return this.usersRepository.update(userId, (user) => ({
      ...user,
      creatorStatus: CreatorStatus.Active,
      roles: Array.from(new Set([...user.roles, PlatformRole.Creator])),
    }));
  }

  private async ensureDefaultAdmin() {
    const email = this.configService.get<string>("app.defaultAdmin.email") ?? "admin@contemporaneo.local";
    const existingAdmin = this.usersRepository.findByEmail(email);
    if (existingAdmin) return;

    const password = this.configService.get<string>("app.defaultAdmin.password") ?? "Admin12345!";
    const username = this.configService.get<string>("app.defaultAdmin.username") ?? "admin";
    const displayName = this.configService.get<string>("app.defaultAdmin.displayName") ?? "Administrador Contemporaneo";
    const passwordHash = await this.passwordService.hash(password);

    this.usersRepository.create({
      email,
      username,
      displayName,
      passwordHash,
      roles: [PlatformRole.Admin],
      subscriptionTier: SubscriptionTier.Pro,
      creatorStatus: CreatorStatus.Active,
    });
  }
}
