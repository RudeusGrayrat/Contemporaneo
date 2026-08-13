"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContentController = void 0;
const common_1 = require("@nestjs/common");
const jwt_service_1 = require("../auth/jwt.service");
const users_repository_1 = require("../users/users.repository");
const auth_types_1 = require("../../common/types/auth.types");
const permissions_map_1 = require("../../common/types/permissions.map");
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
    summary: "Obra falsa para probar permisos del visor: invitado, usuario registrado, miembro premium, creador y admin.",
    tablatureLines: [
        "e|-----------0-----------|-----------0-----------|",
        "B|--------1-----1--------|--------1-----1--------|",
        "G|-----2-----------2-----|-----0-----------0-----|",
        "D|--2-----------------2--|--2-----------------2--|",
        "A|0----------------------|3----------------------|",
        "E|-----------------------|-----------------------|",
    ],
};
const demoResources = [
    {
        id: "preview-score",
        title: "Vista previa de tablatura",
        kind: "preview",
        access: "free",
        requiredPermission: auth_types_1.Permission.ContentPreview,
        description: "Todos pueden ver esta vista para entender el arreglo.",
    },
    {
        id: "free-playback",
        title: "Reproducir fragmento gratis",
        kind: "playback",
        access: "free",
        requiredPermission: auth_types_1.Permission.ContentPlayFree,
        description: "Playback simulado del primer fragmento.",
    },
    {
        id: "free-pdf",
        title: "Descargar PDF gratis",
        kind: "download",
        access: "free",
        requiredPermission: auth_types_1.Permission.ContentDownloadFree,
        description: "Descarga demo gratuita.",
    },
    {
        id: "premium-playback",
        title: "Reproducir obra completa",
        kind: "playback",
        access: "premium",
        requiredPermission: auth_types_1.Permission.ContentPlayPremium,
        description: "Disponible para miembros o admin.",
    },
    {
        id: "premium-pack",
        title: "Descargar pack premium",
        kind: "download",
        access: "premium",
        requiredPermission: auth_types_1.Permission.ContentDownloadPremium,
        description: "Incluye PDF, MusicXML, MIDI y backing track simulado.",
    },
    {
        id: "creator-studio",
        title: "Editar como creador",
        kind: "workspace",
        access: "creator",
        requiredPermission: auth_types_1.Permission.CreatorUpload,
        description: "Zona de carga/edicion para creadores aprobados.",
    },
    {
        id: "admin-tools",
        title: "Herramientas admin",
        kind: "workspace",
        access: "admin",
        requiredPermission: auth_types_1.Permission.AdminManageContent,
        description: "Publicar, bloquear, cambiar permisos y revisar ventas.",
    },
];
let ContentController = class ContentController {
    jwtService;
    usersRepository;
    constructor(jwtService, usersRepository) {
        this.jwtService = jwtService;
        this.usersRepository = usersRepository;
    }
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
    getWork(slug, request) {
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
    resolveUserFromRequest(request) {
        const authorization = request.headers.authorization;
        const [scheme, token] = String(authorization ?? "").split(" ");
        if (scheme !== "Bearer" || !token)
            return null;
        try {
            const payload = this.jwtService.verify(token);
            const user = this.usersRepository.findById(payload.sub);
            return user ? this.usersRepository.toSafeUser(user) : null;
        }
        catch {
            return null;
        }
    }
    resolveViewer(user) {
        const roles = user?.roles ?? [auth_types_1.PlatformRole.Guest];
        const permissions = user?.permissions ?? permissions_map_1.rolePermissions[auth_types_1.PlatformRole.Guest];
        return {
            status: user ? "authenticated" : "guest",
            displayName: user?.displayName ?? "Invitado",
            roles,
            subscriptionTier: user?.subscriptionTier ?? "none",
            creatorStatus: user?.creatorStatus ?? "none",
            permissions,
        };
    }
    resolveResource(resource, permissions) {
        const allowed = permissions.includes(resource.requiredPermission);
        return {
            ...resource,
            allowed,
            actionLabel: this.getActionLabel(resource),
            lockedReason: allowed ? null : this.getLockedReason(resource),
            mockUrl: allowed ? `/mock-downloads/${resource.id}` : null,
        };
    }
    getActionLabel(resource) {
        if (resource.kind === "download")
            return "Descargar";
        if (resource.kind === "playback")
            return "Reproducir";
        if (resource.kind === "workspace")
            return "Abrir herramienta";
        return "Ver";
    }
    getLockedReason(resource) {
        if (resource.access === "registered")
            return "Crea una cuenta para desbloquear este recurso.";
        if (resource.access === "premium")
            return "Necesitas una membresia activa para este recurso.";
        if (resource.access === "creator")
            return "Necesitas modo creador aprobado. No depende de la membresia.";
        if (resource.access === "admin")
            return "Solo admin puede usar esta herramienta.";
        return "No tienes permiso para este recurso.";
    }
};
exports.ContentController = ContentController;
__decorate([
    (0, common_1.Get)("free"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ContentController.prototype, "freeContent", null);
__decorate([
    (0, common_1.Get)("works/:slug"),
    __param(0, (0, common_1.Param)("slug")),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ContentController.prototype, "getWork", null);
exports.ContentController = ContentController = __decorate([
    (0, common_1.Controller)("content"),
    __metadata("design:paramtypes", [jwt_service_1.JwtService,
        users_repository_1.UsersRepository])
], ContentController);
//# sourceMappingURL=content.controller.js.map