import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";
import {
  CreatorStatus,
  PlatformRole,
  SafeUser,
  StoredUser,
  SubscriptionTier,
} from "../../common/types/auth.types";
import { resolvePermissions } from "../../common/types/permissions.map";

type StoredUserInput = {
  email: string;
  username: string;
  displayName: string;
  passwordHash: string;
  roles?: PlatformRole[];
  subscriptionTier?: SubscriptionTier;
  creatorStatus?: CreatorStatus;
};

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const users = await this.prisma.user.findMany({
      include: { roles: true },
      orderBy: { createdAt: "asc" },
    });

    return users.map((user) => this.toStoredUser(user));
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, include: { roles: true } });
    return user ? this.toStoredUser(user) : null;
  }

  async findByEmail(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email }, include: { roles: true } });
    return user ? this.toStoredUser(user) : null;
  }

  async findByUsername(username: string) {
    const user = await this.prisma.user.findUnique({ where: { username }, include: { roles: true } });
    return user ? this.toStoredUser(user) : null;
  }

  async create(input: StoredUserInput) {
    const roles = input.roles ?? [PlatformRole.User];
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        username: input.username,
        displayName: input.displayName,
        passwordHash: input.passwordHash,
        subscriptionTier: input.subscriptionTier ?? SubscriptionTier.Free,
        creatorStatus: input.creatorStatus ?? CreatorStatus.None,
        roles: { create: roles.map((role) => ({ role })) },
        profile: { create: { headline: null, bio: null } },
      },
      include: { roles: true },
    });

    return this.toStoredUser(user);
  }

  async update(userId: string, updater: (user: StoredUser) => StoredUser) {
    const current = await this.findById(userId);
    if (!current) return null;

    const next = updater(current);
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        email: next.email,
        username: next.username,
        displayName: next.displayName,
        passwordHash: next.passwordHash,
        subscriptionTier: next.subscriptionTier,
        creatorStatus: next.creatorStatus,
        roles: {
          deleteMany: {},
          create: next.roles.map((role) => ({ role })),
        },
      },
      include: { roles: true },
    });

    return this.toStoredUser(user);
  }

  toSafeUser(user: StoredUser): SafeUser {
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }

  private toStoredUser(user: {
    id: string;
    email: string;
    username: string;
    displayName: string;
    passwordHash: string;
    subscriptionTier: string;
    creatorStatus: string;
    createdAt: Date;
    updatedAt: Date;
    roles: { role: string }[];
  }): StoredUser {
    const roles = user.roles.map((role) => role.role as PlatformRole);

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      passwordHash: user.passwordHash,
      roles,
      subscriptionTier: user.subscriptionTier as SubscriptionTier,
      creatorStatus: user.creatorStatus as CreatorStatus,
      permissions: resolvePermissions(roles),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
