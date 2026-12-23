import { Injectable } from "@nestjs/common";
import { CreatorStatus, ExperienceLevel, PlatformRole, SubscriptionTier } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";
import { PasswordService } from "../auth/password.service";
import { UsersRepository } from "./users.repository";

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordService: PasswordService,
    private readonly prisma: PrismaService,
  ) {}

  async findAllSafe() {
    const users = await this.usersRepository.findAll();
    return users.map((user) => this.usersRepository.toSafeUser(user));
  }

  async findSafeById(id: string) {
    const user = await this.usersRepository.findById(id);
    return user ? this.usersRepository.toSafeUser(user) : null;
  }

  async createUser(input: { email: string; username: string; displayName: string; password: string; experienceLevel?: ExperienceLevel }) {
    const passwordHash = await this.passwordService.hash(input.password);
    const user = await this.usersRepository.create({
      ...input,
      passwordHash,
      roles: [PlatformRole.User],
      subscriptionTier: SubscriptionTier.Free,
      creatorStatus: CreatorStatus.None,
      experienceLevel: input.experienceLevel ?? "beginner",
    });

    return this.usersRepository.toSafeUser(user);
  }

  async updateExperienceLevel(userId: string, experienceLevel: ExperienceLevel) {
    const user = await this.usersRepository.update(userId, (current) => ({
      ...current,
      experienceLevel,
    }));
    return user ? this.usersRepository.toSafeUser(user) : null;
  }

  async requestCreator(userId: string, displayAlias?: string) {
    const current = await this.usersRepository.findById(userId);
    if (!current) return null;
    if (current.creatorStatus === CreatorStatus.Active) {
      return this.usersRepository.toSafeUser(current);
    }

    const updated = await this.usersRepository.update(userId, (item) => ({
      ...item,
      creatorStatus: CreatorStatus.Pending,
    }));

    await this.prisma.creatorAccount.upsert({
      where: { userId },
      create: {
        userId,
        status: "pending",
        displayAlias: displayAlias?.trim() || current.displayName,
      },
      update: {
        status: "pending",
        ...(displayAlias?.trim() ? { displayAlias: displayAlias.trim() } : {}),
      },
    });

    return updated ? this.usersRepository.toSafeUser(updated) : null;
  }

  async activateCreator(userId: string) {
    const user = await this.usersRepository.update(userId, (current) => ({
      ...current,
      creatorStatus: CreatorStatus.Active,
      roles: Array.from(new Set([...current.roles, PlatformRole.Creator])),
    }));

    if (user) {
      await this.prisma.creatorAccount.upsert({
        where: { userId },
        create: {
          userId,
          status: "active",
          displayAlias: user.displayName,
        },
        update: {
          status: "active",
        },
      });
      await this.prisma.notification.create({
        data: {
          userId,
          type: "creator.activated",
          title: "Creator Studio habilitado",
          body: "Tu perfil de creador fue aprobado. Ya puedes crear obras y subir partituras MusicXML desde Creator Studio.",
        },
      });
    }

    return user ? this.usersRepository.toSafeUser(user) : null;
  }
}
