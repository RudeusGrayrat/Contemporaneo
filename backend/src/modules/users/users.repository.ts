import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";
import {
  CreatorStatus,
  ExperienceLevel,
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
  experienceLevel?: ExperienceLevel;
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

  async findSessionUser(id: string, version = 0) {
    const user = await this.findById(id);
    if (!user || user.sessionVersion !== version) return null;
    const gifts = await this.prisma.subscription.findMany({
      where: { userId: id, provider: "gift", status: "active", currentPeriodEnd: { gt: new Date() } },
      select: { plan: { select: { tier: true } } },
    });
    if (gifts.length) {
      if (!user.roles.includes(PlatformRole.Member)) user.roles.push(PlatformRole.Member);
      user.permissions = resolvePermissions(user.roles);
      if (gifts.some(g => g.plan.tier === "pro")) user.subscriptionTier = SubscriptionTier.Pro;
      else if (user.subscriptionTier === SubscriptionTier.Free) user.subscriptionTier = SubscriptionTier.Plus;
    }
    return user;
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
        experienceLevel: input.experienceLevel ?? "beginner",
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

        subscriptionTier: next.subscriptionTier,
        creatorStatus: next.creatorStatus,
        experienceLevel: next.experienceLevel,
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
    const { passwordHash: _passwordHash, sessionVersion: _version, ...safeUser } = user;
    return safeUser;
  }

  private toStoredUser(user: {
    id: string;
    email: string;
    username: string;
    displayName: string;
    passwordHash: string;
    sessionVersion: number;
    emailVerifiedAt: Date | null;
    googleSubject: string | null;
    subscriptionTier: string;
    creatorStatus: string;
    experienceLevel?: string;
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
      emailVerified: Boolean(user.emailVerifiedAt),
      googleLinked: Boolean(user.googleSubject),
      sessionVersion: user.sessionVersion,
      roles,
      subscriptionTier: user.subscriptionTier as SubscriptionTier,
      creatorStatus: user.creatorStatus as CreatorStatus,
      experienceLevel: (user.experienceLevel as ExperienceLevel) ?? "beginner",
      permissions: resolvePermissions(roles),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
