import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "../../modules/auth/jwt.service";
import { UsersRepository } from "../../modules/users/users.repository";
import { AuthenticatedRequest } from "../types/auth.types";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersRepository: UsersRepository,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request.headers.authorization);
    if (!token) throw new UnauthorizedException("Sesion requerida.");

    const payload = this.jwtService.verify(token);
    const user = await this.usersRepository.findSessionUser(payload.sub, payload.version);
    if (!user) throw new UnauthorizedException("Usuario no encontrado.");

    request.user = this.usersRepository.toSafeUser(user);
    return true;
  }

  private extractBearerToken(authorization?: string) {
    const [scheme, token] = String(authorization ?? "").split(" ");
    return scheme === "Bearer" ? token : null;
  }
}
