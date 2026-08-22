import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Permission, PlatformRole, SubscriptionTier } from "../common/types/auth.types";
import { PrismaService } from "./prisma.service";
import { PasswordService } from "../modules/auth/password.service";

const permissionDescriptions: Record<Permission, string> = {
  [Permission.ContentPreview]: "Ver previews publicos de obras.",
  [Permission.ContentPlayFree]: "Reproducir contenido gratuito.",
  [Permission.ContentDownloadFree]: "Descargar recursos gratuitos.",
  [Permission.ContentPlayPremium]: "Reproducir contenido premium.",
  [Permission.ContentDownloadPremium]: "Descargar recursos premium.",
  [Permission.ContentPurchaseSingle]: "Comprar obras individuales.",
  [Permission.CommentCreate]: "Crear comentarios.",
  [Permission.ProfileManageOwn]: "Administrar el perfil propio.",
  [Permission.CreatorApply]: "Solicitar acceso al programa de creadores.",
  [Permission.CreatorUpload]: "Subir y administrar obras como creador.",
  [Permission.CreatorMonetize]: "Monetizar contenido publicado.",
  [Permission.AdminManageUsers]: "Gestionar usuarios.",
  [Permission.AdminManageCreators]: "Gestionar creadores.",
  [Permission.AdminManageSubscriptions]: "Gestionar suscripciones.",
  [Permission.AdminManageContent]: "Gestionar contenido.",
  [Permission.AdminGrantPermissions]: "Asignar permisos y roles.",
  [Permission.AdminViewMetrics]: "Ver metricas administrativas.",
};

const plans = [
  {
    code: "free",
    name: "Gratis",
    description: "Exploracion inicial con previews, reproduccion y descargas gratuitas.",
    priceCents: 0,
    tier: SubscriptionTier.Free,
    features: ["Previews publicos", "Reproduccion gratuita", "Descargas gratuitas seleccionadas"],
  },
  {
    code: "plus",
    name: "Plus",
    description: "Acceso premium para estudiantes y musicos activos.",
    priceCents: 1900,
    tier: SubscriptionTier.Plus,
    features: ["Reproduccion premium", "Descargas premium", "Comentarios", "Colecciones personales"],
  },
  {
    code: "pro",
    name: "Pro",
    description: "Experiencia completa para usuarios intensivos y equipos creativos.",
    priceCents: 3900,
    tier: SubscriptionTier.Pro,
    features: ["Todo Plus", "Herramientas avanzadas", "Solicitudes prioritarias", "Mayor limite de descargas"],
  },
];

const demoResources = [
  ["preview-score", "Vista previa de tablatura", "preview", "free", Permission.ContentPreview, "Todos pueden ver esta vista para entender el arreglo."],
  ["free-playback", "Reproducir fragmento gratis", "playback", "free", Permission.ContentPlayFree, "Playback simulado del primer fragmento."],
  ["free-pdf", "Descargar PDF gratis", "download", "free", Permission.ContentDownloadFree, "Descarga demo gratuita."],
  ["premium-playback", "Reproducir obra completa", "playback", "premium", Permission.ContentPlayPremium, "Disponible para miembros o admin."],
  ["premium-pack", "Descargar pack premium", "download", "premium", Permission.ContentDownloadPremium, "Incluye PDF, MusicXML, MIDI y backing track simulado."],
  ["creator-studio", "Editar como creador", "workspace", "creator", Permission.CreatorUpload, "Zona de carga/edicion para creadores aprobados."],
  ["admin-tools", "Herramientas admin", "workspace", "admin", Permission.AdminManageContent, "Publicar, bloquear, cambiar permisos y revisar ventas."],
] as const;

@Injectable()
export class PlatformSeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly passwordService: PasswordService,
  ) {}

  async run() {
    await this.seedPermissions();
    await this.seedPlans();
    await this.seedCatalogMetadata();
    const admin = await this.seedAdmin();
    await this.seedDemoWork(admin.id);
    await this.seedEnsembleWork(admin.id);
  }

  private async seedPermissions() {
    await Promise.all(
      Object.values(Permission).map((permission) =>
        this.prisma.permissionDefinition.upsert({
          where: { key: permission },
          update: { description: permissionDescriptions[permission] },
          create: {
            key: permission,
            description: permissionDescriptions[permission],
          },
        }),
      ),
    );
  }

  private async seedPlans() {
    await Promise.all(
      plans.map((plan) =>
        this.prisma.membershipPlan.upsert({
          where: { code: plan.code },
          update: {
            name: plan.name,
            description: plan.description,
            priceCents: plan.priceCents,
            tier: plan.tier,
            features: plan.features,
            isActive: true,
          },
          create: {
            code: plan.code,
            name: plan.name,
            description: plan.description,
            priceCents: plan.priceCents,
            tier: plan.tier,
            features: plan.features,
          },
        }),
      ),
    );
  }

  private async seedCatalogMetadata() {
    await Promise.all([
      this.prisma.license.upsert({
        where: { code: "platform-standard" },
        update: {
          name: "Licencia estandar de Contemporaneo",
          summary: "Reproduccion dentro de la plataforma; las descargas dependen del nivel de acceso.",
          allowsDownload: true,
          allowsCommercialUse: false,
          attributionRequired: true,
        },
        create: {
          code: "platform-standard",
          name: "Licencia estandar de Contemporaneo",
          summary: "Reproduccion dentro de la plataforma; las descargas dependen del nivel de acceso.",
          allowsDownload: true,
          allowsCommercialUse: false,
          attributionRequired: true,
        },
      }),
      this.prisma.license.upsert({
        where: { code: "all-rights-reserved" },
        update: {
          name: "Todos los derechos reservados",
          summary: "El titular conserva todos los derechos y autoriza solo el uso expresamente concedido.",
          allowsDownload: false,
          allowsCommercialUse: false,
          attributionRequired: true,
        },
        create: {
          code: "all-rights-reserved",
          name: "Todos los derechos reservados",
          summary: "El titular conserva todos los derechos y autoriza solo el uso expresamente concedido.",
          allowsDownload: false,
          allowsCommercialUse: false,
          attributionRequired: true,
        },
      }),
      this.prisma.instrument.upsert({
        where: { slug: "guitarra-clasica" },
        update: { name: "Guitarra clasica", family: "cuerda", isActive: true },
        create: {
          slug: "guitarra-clasica",
          name: "Guitarra clasica",
          family: "cuerda",
        },
      }),
    ]);
  }
  private async seedAdmin() {
    const email = this.configService.getOrThrow<string>("app.defaultAdmin.email");
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) return existing;

    const passwordHash = await this.passwordService.hash(this.configService.getOrThrow<string>("app.defaultAdmin.password"));
    const username = this.configService.getOrThrow<string>("app.defaultAdmin.username");
    const displayName = this.configService.getOrThrow<string>("app.defaultAdmin.displayName");

    return this.prisma.user.create({
      data: {
        email,
        username,
        displayName,
        passwordHash,
        subscriptionTier: SubscriptionTier.Pro,
        creatorStatus: "active",
        roles: {
          create: [{ role: PlatformRole.Admin }, { role: PlatformRole.Creator }, { role: PlatformRole.Member }],
        },
        profile: {
          create: {
            headline: "Administrador y curador principal",
            bio: "Cuenta semilla para operar la plataforma en desarrollo.",
          },
        },
        creatorAccount: {
          create: { status: "active", displayAlias: displayName },
        },
        notifications: {
          create: {
            type: "system",
            title: "Proyecto inicializado",
            body: "La base de dominio ya esta lista para crecer.",
          },
        },
      },
    });
  }

  private async seedDemoWork(ownerId: string) {
    const workData = {
      ownerId,
      title: "Estudio Contemporaneo",
      composer: "Contemporaneo",
      arranger: "Administrador Contemporaneo",
      instrument: "Guitarra clasica",
      level: "Intermedio",
      tempo: 86,
      musicalKey: "Am",
      timeSignature: "4/4",
      visibility: "public",
      accessTier: "mixed",
      status: "published",
      summary: "Estudio original para probar partitura interactiva, reproduccion sintetizada y acceso por membresia.",
      tablatureMock: [
        "e|-----------0-----------|-----------1-----------|",
        "B|--------1-----1--------|--------1-----1--------|",
        "G|-----2-----------2-----|-----2-----------2-----|",
        "D|--2-----------------2--|--3-----------------3--|",
        "A|0----------------------|-----------------------|",
        "E|-----------------------|1----------------------|",
      ],
    };

    const work = await this.prisma.work.upsert({
      where: { slug: "contemporaneo-demo" },
      update: workData,
      create: { slug: "contemporaneo-demo", ...workData },
    });

    await Promise.all(
      demoResources.map(([code, title, kind, access, requiredPermission, description], index) =>
        this.prisma.workResource.upsert({
          where: { workId_code: { workId: work.id, code } },
          update: {
            title,
            kind,
            access,
            requiredPermission,
            description,
            sortOrder: index + 1,
          },
          create: {
            workId: work.id,
            code,
            title,
            kind,
            access,
            requiredPermission,
            description,
            sortOrder: index + 1,
          },
        }),
      ),
    );

    const edition = await this.prisma.edition.upsert({
      where: { workId_slug: { workId: work.id, slug: "guitarra-clasica" } },
      update: {
        title: "Edicion para guitarra clasica",
        instrument: "Guitarra clasica",
        accessTier: "premium",
        status: "published",
        isDefault: true,
      },
      create: {
        workId: work.id,
        slug: "guitarra-clasica",
        title: "Edicion para guitarra clasica",
        instrument: "Guitarra clasica",
        accessTier: "premium",
        status: "published",
        isDefault: true,
      },
    });

    const scoreVersion = await this.prisma.scoreVersion.upsert({
      where: { editionId_version: { editionId: edition.id, version: 1 } },
      update: {
        sourceFormat: "musicxml",
        status: "published",
        validationStatus: "valid",
        createdById: ownerId,
      },
      create: {
        editionId: edition.id,
        version: 1,
        sourceFormat: "musicxml",
        status: "published",
        validationStatus: "valid",
        validationReport: { seeded: true },
        createdById: ownerId,
        publishedAt: new Date(),
      },
    });

    await this.prisma.editionPart.upsert({
      where: {
        editionId_code: { editionId: edition.id, code: "classical-guitar" },
      },
      update: {
        name: "Guitarra clasica",
        instrument: "Acoustic Guitar (nylon)",
        sortOrder: 1,
      },
      create: {
        editionId: edition.id,
        code: "classical-guitar",
        name: "Guitarra clasica",
        instrument: "Acoustic Guitar (nylon)",
        sortOrder: 1,
      },
    });

    await Promise.all([
      this.prisma.accessPolicy.upsert({
        where: {
          editionId_capability_audience: {
            editionId: edition.id,
            capability: "play",
            audience: "guest",
          },
        },
        update: {
          requiredPermission: Permission.ContentPreview,
          previewStartMeasure: 1,
          previewEndMeasure: 2,
        },
        create: {
          editionId: edition.id,
          capability: "play",
          audience: "guest",
          requiredPermission: Permission.ContentPreview,
          previewStartMeasure: 1,
          previewEndMeasure: 2,
        },
      }),
      this.prisma.accessPolicy.upsert({
        where: {
          editionId_capability_audience: {
            editionId: edition.id,
            capability: "play",
            audience: "member",
          },
        },
        update: { requiredPermission: Permission.ContentPlayPremium },
        create: {
          editionId: edition.id,
          capability: "play",
          audience: "member",
          requiredPermission: Permission.ContentPlayPremium,
        },
      }),
      this.prisma.asset.upsert({
        where: {
          scoreVersionId_code: {
            scoreVersionId: scoreVersion.id,
            code: "score-preview",
          },
        },
        update: {
          scoreVersionId: scoreVersion.id,
          storageKey: "demo/contemporaneo-demo.preview.musicxml",
          storageProvider: "legacy",
          checksum: "e5cfc6f9d62e23002a9f7a70b97db5626317140d2a5c426a4ec4cc31dc50be3b",
          sizeBytes: 7439,
        },
        create: {
          editionId: edition.id,
          scoreVersionId: scoreVersion.id,
          code: "score-preview",
          kind: "musicxml",
          mimeType: "application/vnd.recordare.musicxml+xml",
          storageKey: "demo/contemporaneo-demo.preview.musicxml",
          storageProvider: "legacy",
          originalName: "estudio-contemporaneo-preview.musicxml",
          checksum: "e5cfc6f9d62e23002a9f7a70b97db5626317140d2a5c426a4ec4cc31dc50be3b",
          sizeBytes: 7439,
          access: "free",
          requiredPermission: Permission.ContentPreview,
          validationStatus: "valid",
          isOriginal: false,
          isPreview: true,
        },
      }),
      this.prisma.asset.upsert({
        where: {
          scoreVersionId_code: {
            scoreVersionId: scoreVersion.id,
            code: "score-full",
          },
        },
        update: {
          scoreVersionId: scoreVersion.id,
          storageKey: "demo/contemporaneo-demo.full.musicxml",
          storageProvider: "legacy",
          checksum: "1179a76153199d3d103de909e4301e197ef0686120824f993ddcb1b843406338",
          sizeBytes: 24064,
        },
        create: {
          editionId: edition.id,
          scoreVersionId: scoreVersion.id,
          code: "score-full",
          kind: "musicxml",
          mimeType: "application/vnd.recordare.musicxml+xml",
          storageKey: "demo/contemporaneo-demo.full.musicxml",
          storageProvider: "legacy",
          originalName: "estudio-contemporaneo.musicxml",
          checksum: "1179a76153199d3d103de909e4301e197ef0686120824f993ddcb1b843406338",
          sizeBytes: 24064,
          access: "premium",
          requiredPermission: Permission.ContentPlayPremium,
          validationStatus: "valid",
          isOriginal: true,
          isPreview: false,
        },
      }),
    ]);
  }

  private async seedEnsembleWork(ownerId: string) {
    const publishedAt = new Date("2026-08-20T12:00:00.000Z");
    const workData = {
      ownerId,
      title: "Aurora de Cristal",
      composer: "Contemporaneo",
      arranger: "Equipo editorial Contemporaneo",
      instrument: "Ensamble de camara",
      level: "Avanzado",
      tempo: 78,
      musicalKey: "Dm",
      timeSignature: "4/4",
      visibility: "public",
      accessTier: "free",
      status: "published",
      publishedAt,
      summary: "Suite original de 16 compases para flauta, clarinete en Si bemol, violin, viola, violonchelo y piano.",
    };

    const work = await this.prisma.work.upsert({
      where: { slug: "aurora-de-cristal" },
      update: workData,
      create: { slug: "aurora-de-cristal", ...workData },
    });

    const edition = await this.prisma.edition.upsert({
      where: { workId_slug: { workId: work.id, slug: "ensamble-de-camara" } },
      update: {
        title: "Partitura general de camara",
        instrument: "Ensamble de camara",
        accessTier: "free",
        status: "published",
        isDefault: true,
        origin: "original",
        editorialStatus: "authoritative",
      },
      create: {
        workId: work.id,
        slug: "ensamble-de-camara",
        title: "Partitura general de camara",
        instrument: "Ensamble de camara",
        accessTier: "free",
        status: "published",
        isDefault: true,
        origin: "original",
        editorialStatus: "authoritative",
      },
    });

    const partData = [
      {
        code: "p1",
        sourceId: "P1",
        name: "Flauta",
        abbreviation: "Fl.",
        instrument: "Flauta",
        instrumentSound: "wind.flutes.flute",
        midiProgram: 74,
        midiChannel: 1,
        staffCount: 1,
        transpositionDiatonic: null,
        transpositionChromatic: 0,
      },
      {
        code: "p2",
        sourceId: "P2",
        name: "Clarinete en Si bemol",
        abbreviation: "Cl. Sib",
        instrument: "Clarinete en Si bemol",
        instrumentSound: "wind.reed.clarinet.bflat",
        midiProgram: 72,
        midiChannel: 2,
        staffCount: 1,
        transpositionDiatonic: -1,
        transpositionChromatic: -2,
      },
      {
        code: "p3",
        sourceId: "P3",
        name: "Violin",
        abbreviation: "Vln.",
        instrument: "Violin",
        instrumentSound: "strings.violin",
        midiProgram: 41,
        midiChannel: 3,
        staffCount: 1,
        transpositionDiatonic: null,
        transpositionChromatic: 0,
      },
      {
        code: "p4",
        sourceId: "P4",
        name: "Viola",
        abbreviation: "Vla.",
        instrument: "Viola",
        instrumentSound: "strings.viola",
        midiProgram: 42,
        midiChannel: 4,
        staffCount: 1,
        transpositionDiatonic: null,
        transpositionChromatic: 0,
      },
      {
        code: "p5",
        sourceId: "P5",
        name: "Violonchelo",
        abbreviation: "Vc.",
        instrument: "Violonchelo",
        instrumentSound: "strings.cello",
        midiProgram: 43,
        midiChannel: 5,
        staffCount: 1,
        transpositionDiatonic: null,
        transpositionChromatic: 0,
      },
      {
        code: "p6",
        sourceId: "P6",
        name: "Piano",
        abbreviation: "Pno.",
        instrument: "Piano",
        instrumentSound: "keyboard.piano.grand",
        midiProgram: 1,
        midiChannel: 6,
        staffCount: 2,
        transpositionDiatonic: null,
        transpositionChromatic: 0,
      },
    ];

    for (const [index, part] of partData.entries()) {
      const data = {
        sourceId: part.sourceId,
        name: part.name,
        abbreviation: part.abbreviation,
        instrument: part.instrument,
        instrumentSound: part.instrumentSound,
        midiProgram: part.midiProgram,
        midiChannel: part.midiChannel,
        measureCount: 16,
        staffCount: part.staffCount,
        transpositionDiatonic: part.transpositionDiatonic,
        transpositionChromatic: part.transpositionChromatic,
        transpositionOctave: 0,
        supportsTablature: false,
        tuning: [],
        sortOrder: index + 1,
      };
      await this.prisma.editionPart.upsert({
        where: { editionId_code: { editionId: edition.id, code: part.code } },
        update: data,
        create: { editionId: edition.id, code: part.code, ...data },
      });
    }

    const validationReport = {
      seeded: true,
      score: { root: "score-partwise", partCount: 6, measures: 16 },
    };
    const scoreVersion = await this.prisma.scoreVersion.upsert({
      where: { editionId_version: { editionId: edition.id, version: 1 } },
      update: {
        sourceFormat: "musicxml",
        status: "published",
        validationStatus: "valid",
        validationReport,
        createdById: ownerId,
        publishedAt,
      },
      create: {
        editionId: edition.id,
        version: 1,
        sourceFormat: "musicxml",
        status: "published",
        validationStatus: "valid",
        validationReport,
        createdById: ownerId,
        publishedAt,
      },
    });

    await Promise.all([
      this.prisma.accessPolicy.upsert({
        where: {
          editionId_capability_audience: {
            editionId: edition.id,
            capability: "play",
            audience: "guest",
          },
        },
        update: {
          requiredPermission: Permission.ContentPreview,
          previewStartMeasure: 1,
          previewEndMeasure: 4,
        },
        create: {
          editionId: edition.id,
          capability: "play",
          audience: "guest",
          requiredPermission: Permission.ContentPreview,
          previewStartMeasure: 1,
          previewEndMeasure: 4,
        },
      }),
      this.prisma.accessPolicy.upsert({
        where: {
          editionId_capability_audience: {
            editionId: edition.id,
            capability: "play",
            audience: "member",
          },
        },
        update: { requiredPermission: Permission.ContentPlayFree },
        create: {
          editionId: edition.id,
          capability: "play",
          audience: "member",
          requiredPermission: Permission.ContentPlayFree,
        },
      }),
      this.prisma.asset.upsert({
        where: {
          scoreVersionId_code: {
            scoreVersionId: scoreVersion.id,
            code: "score-preview",
          },
        },
        update: {
          storageKey: "demo/aurora-de-cristal.preview.musicxml",
          storageProvider: "legacy",
          checksum: "80622b627015252bb1e2309c26891c3b7ddb3c23cac4d2ae55b39423c55801d6",
          sizeBytes: 21719,
          validationReport: {
            root: "score-partwise",
            partCount: 6,
            measures: 4,
            generated: true,
          },
        },
        create: {
          editionId: edition.id,
          scoreVersionId: scoreVersion.id,
          code: "score-preview",
          kind: "score",
          mimeType: "application/vnd.recordare.musicxml+xml",
          storageKey: "demo/aurora-de-cristal.preview.musicxml",
          storageProvider: "legacy",
          originalName: "aurora-de-cristal.preview.musicxml",
          checksum: "80622b627015252bb1e2309c26891c3b7ddb3c23cac4d2ae55b39423c55801d6",
          sizeBytes: 21719,
          access: "free",
          requiredPermission: Permission.ContentPreview,
          downloadable: false,
          isOriginal: false,
          isPreview: true,
          validationStatus: "valid",
          validationReport: {
            root: "score-partwise",
            partCount: 6,
            measures: 4,
            generated: true,
          },
        },
      }),
      this.prisma.asset.upsert({
        where: {
          scoreVersionId_code: {
            scoreVersionId: scoreVersion.id,
            code: "score-full",
          },
        },
        update: {
          storageKey: "demo/aurora-de-cristal.full.musicxml",
          storageProvider: "legacy",
          checksum: "29dd111c0b48e1891d81931201d0699f2b4537aace3eea079be0fe197c322d03",
          sizeBytes: 72827,
          validationReport: {
            root: "score-partwise",
            partCount: 6,
            measures: 16,
          },
        },
        create: {
          editionId: edition.id,
          scoreVersionId: scoreVersion.id,
          code: "score-full",
          kind: "score",
          mimeType: "application/vnd.recordare.musicxml+xml",
          storageKey: "demo/aurora-de-cristal.full.musicxml",
          storageProvider: "legacy",
          originalName: "aurora-de-cristal.full.musicxml",
          checksum: "29dd111c0b48e1891d81931201d0699f2b4537aace3eea079be0fe197c322d03",
          sizeBytes: 72827,
          access: "free",
          requiredPermission: Permission.ContentPlayFree,
          downloadable: false,
          isOriginal: true,
          isPreview: false,
          validationStatus: "valid",
          validationReport: {
            root: "score-partwise",
            partCount: 6,
            measures: 16,
          },
        },
      }),
    ]);
  }
}
