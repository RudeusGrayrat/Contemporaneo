import { JsonDatabaseService } from "../../database/json-database.service";
import { CreatorStatus, PlatformRole, SafeUser, StoredUser, SubscriptionTier } from "../../common/types/auth.types";
export declare class UsersRepository {
    private readonly database;
    private readonly collection;
    constructor(database: JsonDatabaseService);
    findAll(): StoredUser[];
    saveAll(users: StoredUser[]): void;
    findById(id: string): StoredUser | null;
    findByEmail(email: string): StoredUser | null;
    findByUsername(username: string): StoredUser | null;
    create(input: {
        email: string;
        username: string;
        displayName: string;
        passwordHash: string;
        roles?: PlatformRole[];
        subscriptionTier?: SubscriptionTier;
        creatorStatus?: CreatorStatus;
    }): StoredUser;
    update(userId: string, updater: (user: StoredUser) => StoredUser): StoredUser | null;
    toSafeUser(user: StoredUser): SafeUser;
}
