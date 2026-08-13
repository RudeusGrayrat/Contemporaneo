import { OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SubscriptionTier } from "../../common/types/auth.types";
import { PasswordService } from "../auth/password.service";
import { UsersRepository } from "./users.repository";
export declare class UsersService implements OnModuleInit {
    private readonly usersRepository;
    private readonly passwordService;
    private readonly configService;
    constructor(usersRepository: UsersRepository, passwordService: PasswordService, configService: ConfigService);
    onModuleInit(): void;
    findAllSafe(): import("../../common/types/auth.types").SafeUser[];
    findSafeById(id: string): import("../../common/types/auth.types").SafeUser | null;
    createUser(input: {
        email: string;
        username: string;
        displayName: string;
        password: string;
    }): Promise<import("../../common/types/auth.types").SafeUser>;
    grantMember(userId: string, tier: SubscriptionTier): import("../../common/types/auth.types").StoredUser | null;
    activateCreator(userId: string): import("../../common/types/auth.types").StoredUser | null;
    private ensureDefaultAdmin;
}
