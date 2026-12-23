import { Controller, Get, Param, Req } from "@nestjs/common";
import { Request } from "express";
import { Permission, PlatformRole, SafeUser } from "../../common/types/auth.types";
import { rolePermissions } from "../../common/types/permissions.map";
import { PrismaService } from "../../database/prisma.service";
import { JwtService } from "../auth/jwt.service";
import { UsersRepository } from "../users/users.repository";

@Controller("content")
export class ContentController {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersRepository: UsersRepository,
    private readonly prisma: PrismaService,
  ) {}

  @Get("free")
  async freeContent() {
    const works = await this.prisma.work.findMany({
      where: { visibility: "public", status: "published" },
      orderBy: { createdAt: "desc" },
      take: 24,
    });

    return {
      items: works.map((work) => ({
        id: work.id,
        slug: work.slug,
        title: work.title,
        access: work.accessTier,
        canPlay: true,
        canDownload: work.accessTier === "free" || work.accessTier === "mixed",
      })),
    };
  }

  @Get("works/:slug")
  async getWork(@Param("slug") slug: string, @Req() request: Request) {
    const user = await this.resolveUserFromRequest(request);
    const viewer = this.resolveViewer(user);
    const work = await this.prisma.work.findUnique({
      where: { slug },
      include: { resources: { orderBy: { sortOrder: "asc" } } },
    });

    if (!work) {
      return { work: null, viewer, resources: [] };
    }

    return {
      work: {
        id: work.id,
        slug: work.slug,
        title: work.title,
        composer: work.composer,
        arranger: work.arranger,
        instrument: work.instrument,
        level: work.level,
        tempo: work.tempo,
        key: work.musicalKey,
        timeSignature: work.timeSignature,
        summary: work.summary,
        tablatureLines: Array.isArray(work.tablatureMock) ? work.tablatureMock.filter((line): line is string => typeof line === "string") : [],
      },
      viewer,
      resources: work.resources.map((resource) => this.resolveResource(resource, viewer.permissions)),
      simulatedActions: {
        play: "Este boton luego conectara con el motor real de audio/MIDI.",
        download: "Este boton luego entregara archivos reales segun licencia y compra.",
        workspace: "Este acceso luego abrira el visor musical real.",
      },
    };
  }

  private async resolveUserFromRequest(request: Request): Promise<SafeUser | null> {
    const authorization = request.headers.authorization;
    const [scheme, token] = String(authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) return null;

    try {
      const payload = this.jwtService.verify(token);
      const user = await this.usersRepository.findSessionUser(payload.sub, payload.version);
      return user ? this.usersRepository.toSafeUser(user) : null;
    } catch {
      return null;
    }
  }

  private resolveViewer(user: SafeUser | null) {
    const roles = user?.roles ?? [PlatformRole.Guest];
    const permissions = user?.permissions ?? rolePermissions[PlatformRole.Guest];

    return {
      status: user ? "authenticated" : "guest",
      displayName: user?.displayName ?? "Invitado",
      roles,
      subscriptionTier: user?.subscriptionTier ?? "none",
      creatorStatus: user?.creatorStatus ?? "none",
      permissions,
    };
  }

  private resolveResource(
    resource: {
      id: string;
      code: string;
      title: string;
      kind: string;
      access: string;
      requiredPermission: string;
      description: string;
    },
    permissions: Permission[],
  ) {
    const requiredPermission = resource.requiredPermission as Permission;
    const allowed = permissions.includes(requiredPermission);

    return {
      id: resource.code,
      title: resource.title,
      kind: resource.kind,
      access: resource.access,
      requiredPermission,
      description: resource.description,
      allowed,
      actionLabel: this.getActionLabel(resource.kind),
      lockedReason: allowed ? null : this.getLockedReason(resource.access),
      mockUrl: allowed ? `/mock-downloads/${resource.code}` : null,
    };
  }

  private getActionLabel(kind: string) {
    if (kind === "download") return "Descargar";
    if (kind === "playback") return "Reproducir";
    if (kind === "workspace") return "Abrir herramienta";
    return "Ver";
  }

  private getLockedReason(access: string) {
    if (access === "registered") return "Crea una cuenta para desbloquear este recurso.";
    if (access === "premium") return "Necesitas una membresia activa para este recurso.";
    if (access === "creator") return "Necesitas modo creador aprobado. No depende de la membresia.";
    if (access === "admin") return "Solo admin puede usar esta herramienta.";
    return "No tienes permiso para este recurso.";
  }
}
