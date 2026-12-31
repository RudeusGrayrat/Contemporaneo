import { ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Request } from "express";
import { createReadStream, existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { Permission, PlatformRole, SafeUser } from "../../common/types/auth.types";
import { rolePermissions } from "../../common/types/permissions.map";
import { PrismaService } from "../../database/prisma.service";
import { JwtService } from "../auth/jwt.service";
import { PRIVATE_STORAGE, PrivateStoragePort } from "../storage/private-storage.port";
import { UsersRepository } from "../users/users.repository";

@Injectable()
export class PlaybackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly usersRepository: UsersRepository,
    private readonly configService: ConfigService,
    @Inject(PRIVATE_STORAGE) private readonly storage: PrivateStoragePort,
  ) {}

  async getManifest(slug: string, request: Request, editionId?: string) {
    const user = await this.resolveUser(request);
    const viewer = this.resolveViewer(user);
    const work = await this.prisma.work.findUnique({
      where: { slug },
      include: {
        editions: {
          orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
          include: {
            parts: { orderBy: { sortOrder: "asc" } },
            accessPolicies: true,
            versions: {
              orderBy: { version: "desc" },
              include: { assets: true },
            },
          },
        },
      },
    });

    if (!work) throw new NotFoundException("Obra no encontrada.");

    const ownsWork = user?.id === work.ownerId;
    const isAdmin = viewer.roles.includes(PlatformRole.Admin);
    const canManage = ownsWork || isAdmin;
    const isPublic = work.status === "published" && work.visibility === "public";
    if (!isPublic && !canManage) throw new NotFoundException("Obra no encontrada.");
    if (work.status === "blocked" && !isAdmin) {
      throw new ForbiddenException("La obra esta bloqueada para revision.");
    }

    const availableEditions = work.editions.filter((item) => {
      const isEditionVisible = canManage ? item.status !== "blocked" : isPublic && item.status === "published";
      const hasPlayableVersion = item.versions.some((version) =>
        canManage ? ["valid", "warning"].includes(version.validationStatus) && version.status !== "archived" : version.status === "published",
      );
      return isEditionVisible && hasPlayableVersion;
    });
    const edition = editionId ? availableEditions.find((item) => item.id === editionId || item.slug === editionId) : availableEditions[0];
    if (editionId && !edition) {
      throw new NotFoundException("La edicion solicitada no esta disponible.");
    }
    const scoreVersion = edition?.versions.find((item) =>
      canManage ? ["valid", "warning"].includes(item.validationStatus) && item.status !== "archived" : item.status === "published",
    );
    if (!edition || !scoreVersion) {
      throw new NotFoundException("La obra no tiene una edicion reproducible disponible.");
    }

    const hasPurchased = user
      ? Boolean(
          await this.prisma.workPurchase.findUnique({
            where: { buyerId_workId: { buyerId: user.id, workId: work.id }, status: "paid", provider: { notIn: ["sandbox","simulator","paypal-sandbox"] } },
            select: { id: true },
          }),
        )
      : false;

    const singleSaleOnly = edition.accessTier === "single_sale" || work.accessTier === "single_sale";
    const canPlayFull =
      canManage ||
      hasPurchased ||
      (!singleSaleOnly &&
        (edition.accessTier === "free"
          ? viewer.permissions.includes(Permission.ContentPlayFree)
          : viewer.permissions.includes(Permission.ContentPlayPremium)));

    const previewAsset = scoreVersion.assets.find((asset) => asset.code === "score-preview");
    const fullAsset = scoreVersion.assets.find((asset) => asset.code === "score-full");
    const selectedAsset = canPlayFull ? (fullAsset ?? previewAsset) : previewAsset;

    if (!selectedAsset || (!canManage && !canPlayFull && !this.hasPermission(selectedAsset.requiredPermission, viewer.permissions))) {
      throw new ForbiddenException("No tienes acceso a una version reproducible de esta obra.");
    }

    const previewPolicy = edition.accessPolicies.find((policy) => policy.capability === "play" && policy.audience === "guest");

    return {
      manifestVersion: 3,
      engine: "alphatab",
      viewer,
      work: {
        id: work.id,
        slug: work.slug,
        title: work.title,
        composer: work.composer,
        arranger: work.arranger,
        summary: work.summary,
        level: work.level,
        tempo: work.tempo,
        musicalKey: work.musicalKey,
        timeSignature: work.timeSignature,
        accessTier: work.accessTier,
        priceCents: work.priceCents,
        youtubeUrl: work.youtubeUrl,
        hasPurchased,
        status: work.status,
      },
      availableEditions: availableEditions.map((item) => ({
        id: item.id,
        slug: item.slug,
        title: item.title,
        instrument: item.instrument,
        accessTier: item.accessTier,
        isDefault: item.isDefault,
        origin: item.origin,
        editorialStatus: item.editorialStatus,
        sourceEditionId: item.sourceEditionId,
      })),
      edition: {
        id: edition.id,
        slug: edition.slug,
        title: edition.title,
        instrument: edition.instrument,
        accessTier: edition.accessTier,
        status: edition.status,
        origin: edition.origin,
        editorialStatus: edition.editorialStatus,
        sourceEditionId: edition.sourceEditionId,
        transformationKind: edition.transformationKind,
      },
      scoreVersion: {
        id: scoreVersion.id,
        version: scoreVersion.version,
        sourceFormat: scoreVersion.sourceFormat,
        status: scoreVersion.status,
      },
      parts: edition.parts.map((part) => ({
        id: part.id,
        code: part.code,
        sourceId: part.sourceId,
        name: part.name,
        abbreviation: part.abbreviation,
        instrument: part.instrument,
        instrumentSound: part.instrumentSound,
        midiProgram: part.midiProgram,
        midiChannel: part.midiChannel,
        measureCount: part.measureCount,
        staffCount: part.staffCount,
        transpositionDiatonic: part.transpositionDiatonic,
        transpositionChromatic: part.transpositionChromatic,
        transpositionOctave: part.transpositionOctave,
        supportsTablature: part.supportsTablature,
        tuning: Array.isArray(part.tuning) ? part.tuning : [],
        sortOrder: part.sortOrder,
      })),
      source: {
        assetId: selectedAsset.id,
        url: "/api/playback/assets/" + selectedAsset.id,
        mimeType: selectedAsset.mimeType,
        originalName: selectedAsset.originalName,
        checksum: selectedAsset.checksum,
        access: selectedAsset.access,
      },
      downloads: scoreVersion.assets
        .filter((asset) => asset.downloadable && asset.storageProvider === "local")
        .map((asset) => {
          const allowed =
            canManage ||
            hasPurchased ||
            (!singleSaleOnly && this.hasPermission(asset.requiredPermission, viewer.permissions));
          return {
            id: asset.id,
            code: asset.code,
            kind: asset.kind,
            originalName: asset.originalName,
            mimeType: asset.mimeType,
            sizeBytes: asset.sizeBytes,
            access: asset.access,
            allowed,
          };
        }),
      capabilities: {
        canPreview: viewer.permissions.includes(Permission.ContentPreview),
        canPlayFull,
        canSaveProgress: Boolean(user),
        canCreateLoops: Boolean(user),
        canAnnotate: Boolean(user),
        canDownload: scoreVersion.assets.some((asset) => asset.downloadable && (canManage || this.hasPermission(asset.requiredPermission, viewer.permissions))),
        canManage,
      },
      limitation: canPlayFull
        ? null
        : {
            type: "preview",
            startMeasure: previewPolicy?.previewStartMeasure ?? 1,
            endMeasure: previewPolicy?.previewEndMeasure ?? 2,
            reason: work.priceCents
              ? singleSaleOnly
                ? `Esta obra es de venta exclusiva ($${(work.priceCents / 100).toFixed(2)} USD). Cómprala una vez para desbloquearla siempre.`
                : `Desbloquea la obra completa comprándola suelta ($${(work.priceCents / 100).toFixed(2)} USD) o con Membresía Plus / Pro.`
              : "Activa una membresía Plus o Pro para reproducir la edición completa.",
          },
    };
  }

  async getAuthorizedAsset(assetId: string, request: Request) {
    const user = await this.resolveUser(request);
    const viewer = this.resolveViewer(user);
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      include: { edition: { include: { work: true } }, scoreVersion: true },
    });
    if (!asset) throw new NotFoundException("Asset musical no encontrado.");

    const ownsWork = user?.id === asset.edition.work.ownerId;
    const isAdmin = viewer.roles.includes(PlatformRole.Admin);
    const canManage = ownsWork || isAdmin;
    const hasPurchased = user
      ? Boolean(
          await this.prisma.workPurchase.findUnique({
            where: { buyerId_workId: { buyerId: user.id, workId: asset.edition.work.id }, status: "paid", provider: { notIn: ["sandbox","simulator","paypal-sandbox"] } },
            select: { id: true },
          }),
        )
      : false;
    const singleSaleOnly = asset.edition.accessTier === "single_sale" || asset.edition.work.accessTier === "single_sale";
    const isPublished = asset.edition.work.status === "published" && asset.edition.status === "published" && asset.scoreVersion?.status === "published";

    if (!isPublished && !canManage) {
      throw new NotFoundException("Asset musical no encontrado.");
    }
    const allowedByPermission = asset.isPreview
      ? this.hasPermission(asset.requiredPermission, viewer.permissions)
      : hasPurchased || (!singleSaleOnly && this.hasPermission(asset.requiredPermission, viewer.permissions));
    if (!canManage && !allowedByPermission) {
      throw new ForbiddenException("No tienes permiso para acceder a este asset.");
    }

    if (asset.storageProvider === "local") {
      const object = await this.storage.open(asset.storageKey);
      return { ...asset, stream: object.stream, actualSize: object.size, entityTag: '"' + asset.checksum + '"' };
    }

    const root = resolve(this.configService.getOrThrow<string>("app.playbackAssetRoot"));
    const absolutePath = resolve(root, asset.storageKey);
    if (absolutePath !== root && !absolutePath.startsWith(root + sep)) {
      throw new ForbiddenException("Ruta de asset invalida.");
    }
    if (!existsSync(absolutePath)) {
      throw new NotFoundException("El archivo musical no esta disponible.");
    }

    const metadata = await stat(absolutePath);
    if (!metadata.isFile()) throw new NotFoundException("El archivo musical no esta disponible.");

    return {
      ...asset,
      stream: createReadStream(absolutePath),
      actualSize: metadata.size,
      // Legacy fixtures may have been replaced independently of their database metadata.
      // This weak validator describes the file on disk; it is not an integrity check.
      entityTag: `W/"${metadata.size.toString(16)}-${Math.trunc(metadata.mtimeMs).toString(16)}"`,
    };
  }

  private hasPermission(requiredPermission: string, permissions: Permission[]) {
    return permissions.includes(requiredPermission as Permission);
  }

  private async resolveUser(request: Request): Promise<SafeUser | null> {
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

  private resolveViewer(user: SafeUser | null) {
    const roles = user?.roles ?? [PlatformRole.Guest];
    const permissions = user?.permissions ?? rolePermissions[PlatformRole.Guest];

    return {
      status: user ? "authenticated" : "guest",
      id: user?.id ?? null,
      displayName: user?.displayName ?? "Invitado",
      roles,
      subscriptionTier: user?.subscriptionTier ?? "none",
      creatorStatus: user?.creatorStatus ?? "none",
      experienceLevel: user?.experienceLevel ?? "beginner",
      permissions,
    };
  }
}
