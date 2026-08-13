import { SafeUser } from "../../common/types/auth.types";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    register(dto: RegisterDto): Promise<{
        user: SafeUser;
        token: string;
        expiresInSeconds: number;
    }>;
    login(dto: LoginDto): Promise<{
        user: SafeUser;
        token: string;
        expiresInSeconds: number;
    }>;
    me(user: SafeUser): {
        user: SafeUser;
    };
}
