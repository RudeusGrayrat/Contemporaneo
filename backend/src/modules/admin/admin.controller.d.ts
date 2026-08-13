import { UsersService } from "../users/users.service";
export declare class AdminController {
    private readonly usersService;
    constructor(usersService: UsersService);
    summary(): {
        metrics: {
            users: number;
            admins: number;
            members: number;
            creators: number;
        };
        recentUsers: import("../../common/types/auth.types").SafeUser[];
    };
    users(): {
        users: import("../../common/types/auth.types").SafeUser[];
    };
    grantMember(id: string): {
        user: import("../../common/types/auth.types").StoredUser | null;
    };
    activateCreator(id: string): {
        user: import("../../common/types/auth.types").StoredUser | null;
    };
}
