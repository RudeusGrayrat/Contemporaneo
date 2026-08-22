import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import { Permission, PlatformRole, SafeUser } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";
import { AssetUrlSignerService, AssetDisposition } from "../storage/asset-url-signer.service";
import { PRIVATE_STORAGE, PrivateStoragePort } from "../storage/private-storage.port";
import { CreateEditionDto } from "./dto/create-edition.dto";
import { CreateWorkDto } from "./dto/create-work.dto";
import { MusicFileValidatorService, MusicXmlAnalysisReport, UploadSlot, ValidatedUpload } from "./validation/music-file-validator.service";

type UploadFiles = Partial<Record<UploadSlot, Express.Multer.File[]>>;

const workspaceInclude = Prisma.validator<Prisma.WorkInclude>()({
  composerEntity: true,
  license: true,
  tags: { include: { tag: true } },
  editions: {
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    include: {
      instrumentEntity: true,
      parts: { orderBy: { sortOrder: "asc" } },
      versions: {
        orderBy: { version: "desc" },
        include: { assets: { orderBy: { createdAt: "asc" } } },
      },
    },
  },
});

type WorkspaceWork = Prisma.WorkGetPayload<{
  include: typeof workspaceInclude;
}>;
type WorkspaceVersion = WorkspaceWork["editions"][number]["versions"][number];

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function asJsonArray(value: Prisma.JsonValue): Prisma.JsonArray {
  return Array.isArray(value) ? value : [];
}

function asJsonObject(value: Prisma.JsonValue): Prisma.JsonObject {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
}

@Injectable()
export class CatalogService {
  private readonly quotaBytes: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly validator: MusicFileValidatorService,
    private readonly signer: AssetUrlSignerService,
    private readonly configService: ConfigService,
    @Inject(PRIVATE_STORAGE) private readonly storage: PrivateStoragePort,
  ) {
    this.quotaBytes = this.configService.getOrThrow<number>("app.storage.creatorStorageQuotaBytes");
  }

  async createWork(user: SafeUser, input: CreateWorkDto) {
    this.assertCreator(user);
    const baseSlug = this.slugify(input.title);
    const slug = await this.uniqueSlug(baseSlug);
    const composerSlug = this.slugify(input.composer);
    const instrumentSlug = this.slugify(input.instrument);
    const licenseCode = input.licenseCode || "platform-standard";
    const normalizedTags = Array.from(new Set((input.tags ?? []).map((tag) => tag.trim()).filter(Boolean)));

    const result = await this.prisma.$transaction(async (tx) => {
      const composer = await tx.composer.upsert({
        where: { slug: composerSlug },
        update: { name: input.composer },
        create: { slug: composerSlug, name: input.composer },
      });
      const instrument = await tx.instrument.upsert({
        where: { slug: instrumentSlug },
        update: { name: input.instrument, isActive: true },
        create: {
          slug: instrumentSlug,
          name: input.instrument,
          family: "other",
        },
      });
      const license = await tx.license.findUnique({
        where: { code: licenseCode },
      });
      if (!license) throw new BadRequestException("La licencia seleccionada no existe.");

      const tags = [];
      for (const name of normalizedTags) {
        const tagSlug = this.slugify(name);
        tags.push(
          await tx.tag.upsert({
            where: { slug: tagSlug },
            update: { name },
            create: { slug: tagSlug, name },
          }),
        );
      }

      return tx.work.create({
        data: {
          ownerId: user.id,
          slug,
          title: input.title,
          summary: input.summary,
          composer: input.composer,
          composerId: composer.id,
          arranger: input.arranger || null,
          instrument: input.instrument,
          level: input.level,
          tempo: input.tempo ?? null,
          musicalKey: input.musicalKey || null,
          timeSignature: input.timeSignature || null,
          visibility: "private",
          accessTier: input.accessTier,
          status: "draft",
          licenseId: license.id,
          tags: { create: tags.map((tag) => ({ tagId: tag.id })) },
          editions: {
            create: {
              slug: instrumentSlug,
              title: "Edicion para " + input.instrument,
              instrument: input.instrument,
              instrumentId: instrument.id,
              accessTier: input.accessTier,
              status: "draft",
              isDefault: true,
              parts: {
                create: {
                  code: instrumentSlug,
                  name: input.instrument,
                  instrument: input.instrument,
                  sortOrder: 1,
                },
              },
              accessPolicies: {
                create: [
                  {
                    capability: "play",
                    audience: "guest",
                    requiredPermission: Permission.ContentPreview,
                    previewStartMeasure: 1,
                    previewEndMeasure: this.configService.getOrThrow<number>("app.storage.previewMeasureCount"),
                  },
                  {
                    capability: "play",
                    audience: "member",
                    requiredPermission: input.accessTier === "free" ? Permission.ContentPlayFree : Permission.ContentPlayPremium,
                  },
                ],
              },
            },
          },
        },
        include: workspaceInclude,
      });
    });

    await this.audit(user.id, "catalog.work.created", "Work", result.id, {
      slug: result.slug,
      accessTier: result.accessTier,
    });
    return this.serializeWorkspace(result);
  }

  async createEdition(user: SafeUser, workId: string, input: CreateEditionDto) {
    this.assertCreator(user);
    const work = await this.prisma.work.findUnique({
      where: { id: workId },
      include: { editions: true },
    });
    this.assertManageWork(user, work);
    if (work.status !== "draft") {
      throw new ConflictException("Las nuevas ediciones se crean mientras la obra esta en borrador.");
    }

    const sourceEdition = input.sourceEditionId ? work.editions.find((edition) => edition.id === input.sourceEditionId) : null;
    if (input.sourceEditionId && !sourceEdition) {
      throw new BadRequestException("La edicion de origen no pertenece a esta obra.");
    }

    const instrumentSlug = this.slugify(input.instrument);
    const baseSlug = this.slugify(input.title) || instrumentSlug || "edicion";
    const slug = await this.uniqueEditionSlug(workId, baseSlug);
    const edition = await this.prisma.$transaction(async (tx) => {
      const instrument = await tx.instrument.upsert({
        where: { slug: instrumentSlug },
        update: { name: input.instrument, isActive: true },
        create: {
          slug: instrumentSlug,
          name: input.instrument,
          family: "other",
        },
      });
      return tx.edition.create({
        data: {
          workId,
          slug,
          title: input.title,
          instrument: input.instrument,
          instrumentId: instrument.id,
          accessTier: input.accessTier,
          status: "draft",
          isDefault: false,
          origin: sourceEdition ? "manual-arrangement" : "manual-edition",
          editorialStatus: sourceEdition ? "requires-review" : "authoritative",
          sourceEditionId: sourceEdition?.id ?? null,
          transformationKind: sourceEdition ? "instrument-arrangement" : null,
          accessPolicies: {
            create: [
              {
                capability: "play",
                audience: "guest",
                requiredPermission: Permission.ContentPreview,
                previewStartMeasure: 1,
                previewEndMeasure: this.configService.getOrThrow<number>("app.storage.previewMeasureCount"),
              },
              {
                capability: "play",
                audience: "member",
                requiredPermission: input.accessTier === "free" ? Permission.ContentPlayFree : Permission.ContentPlayPremium,
              },
            ],
          },
        },
        include: { parts: true, versions: { include: { assets: true } } },
      });
    });

    await this.audit(user.id, "catalog.edition.created", "Edition", edition.id, {
      workId,
      sourceEditionId: sourceEdition?.id ?? null,
      origin: edition.origin,
      instrument: edition.instrument,
    });
    return { edition };
  }

  async listWorkspace(user: SafeUser) {
    this.assertCreator(user);
    const works = await this.prisma.work.findMany({
      where: user.roles.includes(PlatformRole.Admin) ? {} : { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      include: workspaceInclude,
    });
    return { works: works.map((work) => this.serializeWorkspace(work)) };
  }

  async getWorkspace(user: SafeUser, workId: string) {
    const work = await this.prisma.work.findUnique({
      where: { id: workId },
      include: workspaceInclude,
    });
    this.assertManageWork(user, work);
    return { work: this.serializeWorkspace(work!) };
  }

  async uploadVersion(user: SafeUser, editionId: string, files: UploadFiles) {
    this.assertCreator(user);
    const edition = await this.prisma.edition.findUnique({
      where: { id: editionId },
      include: { work: true },
    });
    if (!edition) throw new NotFoundException("Edicion no encontrada.");
    this.assertManageWork(user, edition.work);
    if (edition.work.status === "published" || edition.work.status === "blocked") {
      throw new ConflictException("Una obra publicada o bloqueada requiere un flujo de revision nuevo.");
    }

    const scoreFile = files.score?.[0];
    if (!scoreFile) throw new BadRequestException("Debes incluir una partitura MusicXML en el campo score.");

    const uploads: ValidatedUpload[] = [this.validator.validate("score", scoreFile)];
    for (const slot of ["midi", "pdf", "audio"] as const) {
      const file = files[slot]?.[0];
      if (file) uploads.push(this.validator.validate(slot, file));
    }

    const scoreAnalysis = uploads[0].report as MusicXmlAnalysisReport;
    const qualityStatus = scoreAnalysis.quality.status;
    const preview = this.validator.createMusicXmlPreview(uploads[0].buffer);
    const incomingBytes = uploads.reduce((sum, upload) => sum + upload.sizeBytes, preview.sizeBytes);
    await this.assertQuota(edition.work.ownerId, incomingBytes);

    const latest = await this.prisma.scoreVersion.aggregate({
      where: { editionId },
      _max: { version: true },
    });
    const version = (latest._max.version ?? 0) + 1;
    const prefix = "owners/" + edition.work.ownerId + "/works/" + edition.workId + "/editions/" + editionId + "/versions/" + version;
    const storedKeys: string[] = [];

    const storedUploads = uploads.map((upload) => ({
      upload,
      storageKey: prefix + "/" + randomUUID() + (upload.extension || extname(upload.originalName)),
    }));
    const previewKey = prefix + "/" + randomUUID() + ".preview.musicxml";

    try {
      for (const item of storedUploads) {
        await this.storage.put(item.storageKey, item.upload.buffer);
        storedKeys.push(item.storageKey);
      }
      await this.storage.put(previewKey, preview.buffer);
      storedKeys.push(previewKey);

      const fullPermission = edition.accessTier === "free" ? Permission.ContentPlayFree : Permission.ContentPlayPremium;
      const downloadPermission = edition.accessTier === "free" ? Permission.ContentDownloadFree : Permission.ContentDownloadPremium;
      const assetData: Prisma.AssetUncheckedCreateWithoutScoreVersionInput[] = [
        {
          editionId,
          code: "score-full",
          kind: "score",
          mimeType: uploads[0].mimeType,
          storageKey: storedUploads[0].storageKey,
          storageProvider: "local",
          originalName: uploads[0].originalName,
          checksum: uploads[0].checksum,
          sizeBytes: uploads[0].sizeBytes,
          access: edition.accessTier,
          requiredPermission: fullPermission,
          downloadable: false,
          isOriginal: true,
          isPreview: false,
          validationStatus: qualityStatus,
          validationReport: toJson(uploads[0].report),
          processingStatus: "ready",
        },
        {
          editionId,
          code: "score-preview",
          kind: "score",
          mimeType: "application/vnd.recordare.musicxml+xml",
          storageKey: previewKey,
          storageProvider: "local",
          originalName: this.previewName(uploads[0].originalName),
          checksum: preview.checksum,
          sizeBytes: preview.sizeBytes,
          access: "free",
          requiredPermission: Permission.ContentPreview,
          downloadable: false,
          isOriginal: false,
          isPreview: true,
          validationStatus: qualityStatus,
          validationReport: toJson(preview.report),
          processingStatus: "ready",
        },
      ];

      for (const item of storedUploads.slice(1)) {
        assetData.push({
          editionId,
          code: item.upload.slot + "-original",
          kind: item.upload.slot,
          mimeType: item.upload.mimeType,
          storageKey: item.storageKey,
          storageProvider: "local",
          originalName: item.upload.originalName,
          checksum: item.upload.checksum,
          sizeBytes: item.upload.sizeBytes,
          access: edition.accessTier,
          requiredPermission: downloadPermission,
          downloadable: true,
          isOriginal: true,
          isPreview: false,
          validationStatus: "valid",
          validationReport: toJson(item.upload.report),
          processingStatus: "ready",
        });
      }

      const scoreVersion = await this.prisma.$transaction(async (tx) => {
        const created = await tx.scoreVersion.create({
          data: {
            editionId,
            version,
            sourceFormat: "musicxml",
            status: "draft",
            validationStatus: qualityStatus,
            validationReport: toJson({
              files: uploads.length,
              previewGenerated: true,
              checksumsVerified: true,
              score: {
                root: scoreAnalysis.root,
                partCount: scoreAnalysis.partCount,
                measures: scoreAnalysis.measures,
              },
              quality: scoreAnalysis.quality,
            }),
            createdById: user.id,
            assets: { create: assetData },
          },
          include: { assets: true },
        });
        const partCodes = scoreAnalysis.parts.map((part) => part.code);
        await tx.editionPart.deleteMany({
          where: { editionId, code: { notIn: partCodes } },
        });
        for (const [index, part] of scoreAnalysis.parts.entries()) {
          const partData = {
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
            tuning: toJson(part.tuning),
            sortOrder: index + 1,
          };
          await tx.editionPart.upsert({
            where: { editionId_code: { editionId, code: part.code } },
            update: partData,
            create: { editionId, code: part.code, ...partData },
          });
        }

        await tx.edition.update({
          where: { id: editionId },
          data: { status: "draft" },
        });
        await tx.work.update({
          where: { id: edition.workId },
          data: { status: "draft", reviewNote: null, submittedAt: null },
        });
        return created;
      });

      await this.audit(user.id, "catalog.version.uploaded", "ScoreVersion", scoreVersion.id, {
        workId: edition.workId,
        editionId,
        version,
        files: uploads.map((upload) => upload.slot),
        bytes: incomingBytes,
        qualityStatus,
        qualitySummary: scoreAnalysis.quality.summary,
      });
      return { version: this.serializeVersion(scoreVersion) };
    } catch (error) {
      await Promise.all(storedKeys.map((key) => this.storage.delete(key).catch(() => undefined)));
      throw error;
    }
  }

  async submitForReview(user: SafeUser, workId: string) {
    const work = await this.prisma.work.findUnique({
      where: { id: workId },
      include: workspaceInclude,
    });
    this.assertManageWork(user, work);
    if (work!.status !== "draft") {
      throw new ConflictException("Solo una obra en borrador puede enviarse a revision.");
    }

    const validVersion = work!.editions.some((edition) =>
      edition.versions.some(
        (version) =>
          ["valid", "warning"].includes(version.validationStatus) && version.assets.some((asset) => asset.code === "score-full") && version.assets.some((asset) => asset.code === "score-preview"),
      ),
    );
    if (!validVersion) {
      throw new BadRequestException("La obra necesita una version MusicXML publicable. Corrige primero los diagnosticos bloqueantes.");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.edition.updateMany({
        where: { workId },
        data: { status: "review" },
      });
      await tx.scoreVersion.updateMany({
        where: { edition: { workId }, status: "draft" },
        data: { status: "review" },
      });
      return tx.work.update({
        where: { id: workId },
        data: { status: "review", submittedAt: new Date(), reviewNote: null },
        include: workspaceInclude,
      });
    });

    await this.audit(user.id, "catalog.work.submitted", "Work", workId, {});
    return { work: this.serializeWorkspace(updated) };
  }

  async publish(user: SafeUser, workId: string) {
    this.assertAdmin(user);
    const work = await this.prisma.work.findUnique({
      where: { id: workId },
      include: workspaceInclude,
    });
    if (!work) throw new NotFoundException("Obra no encontrada.");
    if (work.status !== "review") {
      throw new ConflictException("Solo una obra en revision puede publicarse.");
    }

    const edition = work.editions.find((item) => item.isDefault) ?? work.editions[0];
    const version = edition?.versions.find((item) => ["valid", "warning"].includes(item.validationStatus));
    if (!edition || !version) {
      throw new BadRequestException("No existe una version publicable; los diagnosticos bloqueantes deben corregirse.");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.scoreVersion.updateMany({
        where: { editionId: edition.id, status: "published" },
        data: { status: "archived" },
      });
      await tx.scoreVersion.update({
        where: { id: version.id },
        data: { status: "published", publishedAt: new Date() },
      });
      await tx.edition.update({
        where: { id: edition.id },
        data: { status: "published" },
      });
      return tx.work.update({
        where: { id: workId },
        data: {
          status: "published",
          visibility: "public",
          publishedAt: new Date(),
          blockedAt: null,
          reviewNote: null,
        },
        include: workspaceInclude,
      });
    });

    await this.audit(user.id, "catalog.work.published", "Work", workId, {
      editionId: edition.id,
      version: version.version,
    });
    return { work: this.serializeWorkspace(updated) };
  }

  async block(user: SafeUser, workId: string, reason: string) {
    this.assertAdmin(user);
    const note = reason.trim();
    if (note.length < 5 || note.length > 500) {
      throw new BadRequestException("Indica un motivo de bloqueo entre 5 y 500 caracteres.");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.edition.updateMany({
        where: { workId },
        data: { status: "blocked" },
      });
      return tx.work.update({
        where: { id: workId },
        data: {
          status: "blocked",
          visibility: "private",
          blockedAt: new Date(),
          reviewNote: note,
        },
        include: workspaceInclude,
      });
    });
    await this.audit(user.id, "catalog.work.blocked", "Work", workId, {
      reason: note,
    });
    return { work: this.serializeWorkspace(updated) };
  }

  async reviewQueue(user: SafeUser) {
    this.assertAdmin(user);
    const works = await this.prisma.work.findMany({
      where: { status: "review" },
      orderBy: { submittedAt: "asc" },
      include: workspaceInclude,
    });
    return { works: works.map((work) => this.serializeWorkspace(work)) };
  }

  async metadata() {
    const [composers, instruments, licenses, tags] = await this.prisma.$transaction([
      this.prisma.composer.findMany({ orderBy: { name: "asc" } }),
      this.prisma.instrument.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      }),
      this.prisma.license.findMany({ orderBy: { name: "asc" } }),
      this.prisma.tag.findMany({ orderBy: { name: "asc" } }),
    ]);
    return { composers, instruments, licenses, tags };
  }

  async publishedCatalog(query?: string) {
    const works = await this.prisma.work.findMany({
      where: {
        status: "published",
        visibility: "public",
        ...(query?.trim()
          ? {
              OR: [{ title: { contains: query.trim() } }, { composer: { contains: query.trim() } }, { instrument: { contains: query.trim() } }],
            }
          : {}),
      },
      orderBy: { publishedAt: "desc" },
      take: 50,
      include: {
        composerEntity: true,
        license: true,
        tags: { include: { tag: true } },
        editions: {
          where: { status: "published" },
          include: { instrumentEntity: true },
        },
      },
    });
    return { works };
  }

  async createAssetUrl(user: SafeUser, assetId: string, disposition: AssetDisposition) {
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      include: { edition: { include: { work: true } } },
    });
    if (!asset) throw new NotFoundException("Asset no encontrado.");

    const ownsWork = asset.edition.work.ownerId === user.id;
    const isAdmin = user.roles.includes(PlatformRole.Admin);
    const allowedPublishedDownload = asset.edition.work.status === "published" && asset.downloadable && user.permissions.includes(asset.requiredPermission as Permission);
    if (!ownsWork && !isAdmin && !allowedPublishedDownload) {
      throw new ForbiddenException("No tienes permiso para solicitar este asset.");
    }
    if (asset.storageProvider !== "local") {
      throw new ConflictException("El proveedor de este asset no admite URLs locales.");
    }

    await this.audit(user.id, "asset.url.issued", "Asset", asset.id, {
      disposition,
    });
    return {
      asset: {
        id: asset.id,
        originalName: asset.originalName,
        mimeType: asset.mimeType,
        checksum: asset.checksum,
        sizeBytes: asset.sizeBytes,
      },
      ...this.signer.create(asset.id, disposition),
    };
  }

  async openSignedAsset(assetId: string, expires: number, disposition: AssetDisposition, signature: string) {
    this.signer.verify(assetId, expires, disposition, signature);
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
    });
    if (!asset || asset.storageProvider !== "local") {
      throw new NotFoundException("Asset privado no encontrado.");
    }
    const object = await this.storage.open(asset.storageKey);
    return { asset, object, disposition };
  }

  private async assertQuota(ownerId: string, incomingBytes: number) {
    const usage = await this.prisma.asset.aggregate({
      where: { edition: { work: { ownerId } }, storageProvider: "local" },
      _sum: { sizeBytes: true },
    });
    const usedBytes = usage._sum.sizeBytes ?? 0;
    if (usedBytes + incomingBytes > this.quotaBytes) {
      throw new ForbiddenException("La carga supera la cuota privada del creador.");
    }
  }

  private assertCreator(user: SafeUser) {
    if (!user.permissions.includes(Permission.CreatorUpload)) {
      throw new ForbiddenException("Necesitas modo creador activo.");
    }
  }

  private assertAdmin(user: SafeUser) {
    if (!user.roles.includes(PlatformRole.Admin)) {
      throw new ForbiddenException("Solo un administrador puede realizar esta accion.");
    }
  }

  private assertManageWork(user: SafeUser, work: { ownerId: string } | null): asserts work is { ownerId: string } {
    if (!work) throw new NotFoundException("Obra no encontrada.");
    if (work.ownerId !== user.id && !user.roles.includes(PlatformRole.Admin)) {
      throw new ForbiddenException("No puedes administrar esta obra.");
    }
  }

  private async uniqueSlug(base: string) {
    const normalized = base || "obra";
    for (let index = 0; index < 100; index += 1) {
      const slug = index ? normalized + "-" + (index + 1) : normalized;
      const exists = await this.prisma.work.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (!exists) return slug;
    }
    return normalized + "-" + randomUUID().slice(0, 8);
  }

  private async uniqueEditionSlug(workId: string, base: string) {
    for (let index = 0; index < 100; index += 1) {
      const slug = index ? base + "-" + (index + 1) : base;
      const exists = await this.prisma.edition.findUnique({
        where: { workId_slug: { workId, slug } },
        select: { id: true },
      });
      if (!exists) return slug;
    }
    return base + "-" + randomUUID().slice(0, 8);
  }

  private slugify(value: string) {
    return value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80);
  }

  private previewName(originalName: string) {
    return originalName.replace(/(\.musicxml|\.xml)$/i, "") + ".preview.musicxml";
  }

  private serializeWorkspace(work: WorkspaceWork) {
    return {
      id: work.id,
      slug: work.slug,
      title: work.title,
      summary: work.summary,
      composer: work.composerEntity?.name ?? work.composer,
      arranger: work.arranger,
      instrument: work.instrument,
      level: work.level,
      tempo: work.tempo,
      musicalKey: work.musicalKey,
      timeSignature: work.timeSignature,
      status: work.status,
      visibility: work.visibility,
      accessTier: work.accessTier,
      reviewNote: work.reviewNote,
      submittedAt: work.submittedAt,
      publishedAt: work.publishedAt,
      license: work.license,
      tags: work.tags.map((item) => item.tag),
      editions: work.editions.map((edition) => ({
        id: edition.id,
        slug: edition.slug,
        title: edition.title,
        instrument: edition.instrumentEntity?.name ?? edition.instrument,
        accessTier: edition.accessTier,
        status: edition.status,
        isDefault: edition.isDefault,
        origin: edition.origin,
        editorialStatus: edition.editorialStatus,
        sourceEditionId: edition.sourceEditionId,
        transformationKind: edition.transformationKind,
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
          tuning: asJsonArray(part.tuning),
          sortOrder: part.sortOrder,
        })),
        versions: edition.versions.map((version) => this.serializeVersion(version)),
      })),
      createdAt: work.createdAt,
      updatedAt: work.updatedAt,
    };
  }

  private serializeVersion(version: WorkspaceVersion) {
    return {
      id: version.id,
      version: version.version,
      sourceFormat: version.sourceFormat,
      status: version.status,
      validationStatus: version.validationStatus,
      validationReport: asJsonObject(version.validationReport),
      publishedAt: version.publishedAt,
      createdAt: version.createdAt,
      assets: version.assets.map((asset) => ({
        id: asset.id,
        code: asset.code,
        kind: asset.kind,
        originalName: asset.originalName,
        mimeType: asset.mimeType,
        checksum: asset.checksum,
        sizeBytes: asset.sizeBytes,
        access: asset.access,
        downloadable: asset.downloadable,
        isPreview: asset.isPreview,
        validationStatus: asset.validationStatus,
        processingStatus: asset.processingStatus,
      })),
    };
  }

  private async audit(actorId: string, action: string, targetType: string, targetId: string, metadata: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: {
        actorId,
        action,
        targetType,
        targetId,
        metadata: toJson(metadata),
      },
    });
  }
}
