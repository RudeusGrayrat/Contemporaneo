import { Controller, Get, Param, Query, Req } from "@nestjs/common";
import { Request } from "express";
import { SafeUser } from "../../common/types/auth.types";
import { JwtService } from "../auth/jwt.service";
import { UsersRepository } from "../users/users.repository";
import { CatalogService } from "./catalog.service";
import { CatalogSearchDto } from "./dto/review-action.dto";

@Controller("catalog")
export class PublicCatalogController {
  constructor(
    private readonly catalogService: CatalogService,
    private readonly jwtService: JwtService,
    private readonly usersRepository: UsersRepository,
  ) {}

  @Get("metadata")
  metadata() {
    return this.catalogService.metadata();
  }

  @Get("works")
  works(@Query() query: CatalogSearchDto) {
    return this.catalogService.publishedCatalog(query);
  }

  @Get("works/:slug")
  async detail(@Param("slug") slug: string, @Req() request: Request) {
    const viewer = await this.resolveOptionalUser(request);
    return this.catalogService.publishedWorkDetail(slug, viewer);
  }

  private async resolveOptionalUser(request: Request): Promise<SafeUser | null> {
    const [scheme, token] = String(request.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) return null;
    try {
      const payload = this.jwtService.verify(token);
      const user = await this.usersRepository.findSessionUser(payload.sub, payload.version);
      return user ? this.usersRepository.toSafeUser(user) : null;
    } catch {
      return null;
    }
  }
}
