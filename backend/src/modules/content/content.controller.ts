import { Controller, Get, Param, Req } from "@nestjs/common";
import { Request } from "express";
import { JwtService } from "../auth/jwt.service";
import { UsersRepository } from "../users/users.repository";
import { Permission, PlatformRole, SafeUser } from "../../common/types/auth.types";
import { rolePermissions } from "../../common/types/permissions.map";

type DemoResource = {
  id: string;
  title: string;
  kind: "preview" | "playback" | "download" | "workspace";
  access: "free" | "registered" | "premium" | "creator" | "admin";
  requiredPermission: Permission;
  description: string;
};

const demoWork = {
  id: "work-demo-001",
  slug: "contemporaneo-demo",
  title: "Estudio Contemporaneo Demo",
  composer: "Contemporaneo",
  arranger: "Administrador Contemporaneo",
  instrument: "Guitarra / Piano",
  level: "Intermedio",
  tempo: 86,
  key: "Am",
  timeSignature: "4/4",
  summary:
    "Obra falsa para probar permisos del visor: invitado, usuario registrado, miembro premium, creador y admin.",
  tablatureLines: [
    "e|-----------0-----------|-----------0-----------|",
    "B|--------1-----1--------|--------1-----1--------|",
    "G|-----2-----------2-----|-----0-----------0-----|",
    "D|--2-----------------2--|--2-----------------2--|",
    "A|0----------------------|3----------------------|",
    "E|-----------------------|-----------------------|",
  ],
};

const demoResources: DemoResource[] = [
  {
    id: "preview-score",
    title: "Vista previa de tablatura",
    kind: "preview",
    access: "free",
    requiredPermission: Permission.ContentPreview,
    description: "Todos pueden ver esta vista para entender el arreglo.",
  },
  {
    id: "free-playback",
    title: "Reproducir fragmento gratis",
    kind: "playback",
    access: "free",
    requiredPermission: Permission.ContentPlayFree,
    description: "Playback simulado del primer fragmento.",
  },
  {
    id: "free-pdf",
    title: "Descargar PDF gratis",
    kind: "download",
    access: "free",
    requiredPermission: Permission.ContentDownloadFree,
    description: "Descarga demo gratuita.",
  },
  {
    id: "premium-playback",
    title: "Reproducir obra completa",
    kind: "playback",
    access: "premium",
    requiredPermission: Permission.ContentPlayPremium,
    description: "Disponible para miembros o admin.",
  },
  {
    id: "premium-pack",
    title: "Descargar pack premium",
    kind: "download",
    access: "premium",
    requiredPermission: Permission.ContentDownloadPremium,
    description: "Incluye PDF, MusicXML, MIDI y backing track simulado.",
  },
  {
    id: "creator-studio",
    title: "Editar como creador",
    kind: "workspace",
    access: "creator",
    requiredPermission: Permission.CreatorUpload,
    description: "Zona de carga/edicion para creadores aprobados.",
  },
  {
    id: "admin-tools",
    title: "Herramientas admin",
    kind: "workspace",
    access: "admin",
    requiredPermission: Permission.AdminManageContent,
    description: "Publicar, bloquear, cambiar permisos y revisar ventas.",
  },
];

@Controller("content")
export class ContentController {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersRepository: UsersRepository,
  ) {}

  @Get("free")
  freeContent() {
    return {
      items: [
        {
          id: demoWork.id,
          slug: demoWork.slug,
          title: demoWork.title,
          access: "free",
          canPlay: true,
          canDownload: true,
        },
      ],
    };
  }

  @Get("works/:slug")
  getWork(@Param("slug") slug: string, @Req() request: Request) {
    const user = this.resolveUserFromRequest(request);
    const viewer = this.resolveViewer(user);

    if (slug !== demoWork.slug) {
      return {
        work: null,
        viewer,
        resources: [],
      };
    }

    return {
      work: demoWork,
      viewer,
      resources: demoResources.map((resource) => this.resolveResource(resource, viewer.permissions)),
      simulatedActions: {
        play: "Este boton luego conectara con el motor real de audio/MIDI.",
        download: "Este boton luego entregara archivos reales segun licencia y compra.",
        workspace: "Este acceso luego abrira el visor musical real.",
      },
    };
  }

  private resolveUserFromRequest(request: Request): SafeUser | null {
    const authorization = request.headers.authorization;
    const [scheme, token] = String(authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) return null;

    try {
      const payload = this.jwtService.verify(token);
      const user = this.usersRepository.findById(payload.sub);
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

  private resolveResource(resource: DemoResource, permissions: Permission[]) {
    const allowed = permissions.includes(resource.requiredPermission);
    return {
      ...resource,
      allowed,
      actionLabel: this.getActionLabel(resource),
      lockedReason: allowed ? null : this.getLockedReason(resource),
      mockUrl: allowed ? `/mock-downloads/${resource.id}` : null,
    };
  }

  private getActionLabel(resource: DemoResource) {
    if (resource.kind === "download") return "Descargar";
    if (resource.kind === "playback") return "Reproducir";
    if (resource.kind === "workspace") return "Abrir herramienta";
    return "Ver";
  }

  private getLockedReason(resource: DemoResource) {
    if (resource.access === "registered") return "Crea una cuenta para desbloquear este recurso.";
    if (resource.access === "premium") return "Necesitas una membresia activa para este recurso.";
    if (resource.access === "creator") return "Necesitas modo creador aprobado. No depende de la membresia.";
    if (resource.access === "admin") return "Solo admin puede usar esta herramienta.";
    return "No tienes permiso para este recurso.";
  }
}
