import { CanActivate, ExecutionContext } from "@nestjs/common";
import { JwtService } from "../../modules/auth/jwt.service";
import { UsersRepository } from "../../modules/users/users.repository";
export declare class JwtAuthGuard implements CanActivate {
    private readonly jwtService;
    private readonly usersRepository;
    constructor(jwtService: JwtService, usersRepository: UsersRepository);
    canActivate(context: ExecutionContext): boolean;
    private extractBearerToken;
}
