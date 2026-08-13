import { SafeUser } from "../../common/types/auth.types";
import { UsersRepository } from "../users/users.repository";
import { UsersService } from "../users/users.service";
import { JwtService } from "./jwt.service";
import { PasswordService } from "./password.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
export declare class AuthService {
    private readonly usersRepository;
    private readonly usersService;
    private readonly passwordService;
    private readonly jwtService;
    constructor(usersRepository: UsersRepository, usersService: UsersService, passwordService: PasswordService, jwtService: JwtService);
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
    createSession(user: SafeUser): {
        user: SafeUser;
        token: string;
        expiresInSeconds: number;
    };
    private normalizeUsername;
}
