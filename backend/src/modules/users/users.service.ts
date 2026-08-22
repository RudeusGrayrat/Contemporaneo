import { Injectable } from "@nestjs/common";
import { CreatorStatus, PlatformRole, SubscriptionTier } from "../../common/types/auth.types";
import { PasswordService } from "../auth/password.service";
import { UsersRepository } from "./users.repository";

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordService: PasswordService,
  ) {}

  async findAllSafe() {
    const users = await this.usersRepository.findAll();
    return users.map((user) => this.usersRepository.toSafeUser(user));
  }

  async findSafeById(id: string) {
    const user = await this.usersRepository.findById(id);
    return user ? this.usersRepository.toSafeUser(user) : null;
  }

  async createUser(input: { email: string; username: string; displayName: string; password: string }) {
    const passwordHash = await this.passwordService.hash(input.password);
    const user = await this.usersRepository.create({
      ...input,
      passwordHash,
      roles: [PlatformRole.User],
      subscriptionTier: SubscriptionTier.Free,
      creatorStatus: CreatorStatus.None,
    });

    return this.usersRepository.toSafeUser(user);
  }

  async grantMember(userId: string, tier: SubscriptionTier) {
    const user = await this.usersRepository.update(userId, (current) => ({
      ...current,
      subscriptionTier: tier,
      roles: Array.from(new Set([...current.roles, PlatformRole.Member])),
    }));

    return user ? this.usersRepository.toSafeUser(user) : null;
  }

  async activateCreator(userId: string) {
    const user = await this.usersRepository.update(userId, (current) => ({
      ...current,
      creatorStatus: CreatorStatus.Active,
      roles: Array.from(new Set([...current.roles, PlatformRole.Creator])),
    }));

    return user ? this.usersRepository.toSafeUser(user) : null;
  }
}
