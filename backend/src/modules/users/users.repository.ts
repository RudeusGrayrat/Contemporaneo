import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";
import { JsonDatabaseService } from "../../database/json-database.service";
import {
  CreatorStatus,
  PlatformRole,
  SafeUser,
  StoredUser,
  SubscriptionTier,
} from "../../common/types/auth.types";
import { resolvePermissions } from "../../common/types/permissions.map";

@Injectable()
export class UsersRepository {
  private readonly collection = "users";

  constructor(private readonly database: JsonDatabaseService) {}

  findAll() {
    return this.database.readCollection<StoredUser[]>(this.collection, []);
  }

  saveAll(users: StoredUser[]) {
    this.database.writeCollection(this.collection, users);
  }

  findById(id: string) {
    return this.findAll().find((user) => user.id === id) ?? null;
  }

  findByEmail(email: string) {
    return this.findAll().find((user) => user.email === email) ?? null;
  }

  findByUsername(username: string) {
    return this.findAll().find((user) => user.username === username) ?? null;
  }

  create(input: {
    email: string;
    username: string;
    displayName: string;
    passwordHash: string;
    roles?: PlatformRole[];
    subscriptionTier?: SubscriptionTier;
    creatorStatus?: CreatorStatus;
  }) {
    const now = new Date().toISOString();
    const roles = input.roles ?? [PlatformRole.User];
    const user: StoredUser = {
      id: randomUUID(),
      email: input.email,
      username: input.username,
      displayName: input.displayName,
      passwordHash: input.passwordHash,
      roles,
      subscriptionTier: input.subscriptionTier ?? SubscriptionTier.Free,
      creatorStatus: input.creatorStatus ?? CreatorStatus.None,
      permissions: resolvePermissions(roles),
      createdAt: now,
      updatedAt: now,
    };

    const users = this.findAll();
    users.push(user);
    this.saveAll(users);
    return user;
  }

  update(userId: string, updater: (user: StoredUser) => StoredUser) {
    const users = this.findAll();
    const index = users.findIndex((user) => user.id === userId);
    if (index === -1) return null;

    users[index] = { ...updater(users[index]), updatedAt: new Date().toISOString() };
    users[index].permissions = resolvePermissions(users[index].roles);
    this.saveAll(users);
    return users[index];
  }

  toSafeUser(user: StoredUser): SafeUser {
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }
}
