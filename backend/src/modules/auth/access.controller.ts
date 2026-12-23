import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpException,
  Post,
  Req,
  ServiceUnavailableException,
  UseGuards,
} from "@nestjs/common";
import { IsEmail, IsString, Matches, MaxLength, MinLength } from "class-validator";
import { createHash, randomBytes } from "node:crypto";
import type { Request } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { SafeUser } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";
import { UsersRepository } from "../users/users.repository";
import { AuthService } from "./auth.service";
import { PasswordService } from "./password.service";

class EmailDto {
  @IsEmail() @MaxLength(254) email!: string;
}
class TokenDto {
  @Matches(/^[a-zA-Z0-9_-]{43}$/) token!: string;
}
class ResetDto extends TokenDto {
  @IsString() @MinLength(8) @MaxLength(256) password!: string;
}
class PasswordChangeDto {
  @IsString() @MinLength(8) @MaxLength(256) currentPassword!: string;
  @IsString() @MinLength(12) @MaxLength(256) password!: string;
}
class GoogleDto {
  @IsString() @MinLength(5) @MaxLength(4096) code!: string;
  @Matches(/^[A-Za-z0-9_-]{43,128}$/) verifier!: string;
}
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const origin = () => process.env.APP_PUBLIC_URL?.trim().replace(/\/$/, "");
const emailEnabled = () => Boolean(origin() && process.env.RESEND_API_KEY && process.env.MAIL_FROM);
const googleEnabled = () =>
  Boolean(origin() && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
const callback = () => origin() + "/api/auth/google/callback";

@Controller("auth")
export class AccessController {
  constructor(
    private db: PrismaService,
    private users: UsersRepository,
    private auth: AuthService,
    private passwords: PasswordService,
  ) {}
  private attempts = new Map<string, { until: number; count: number }>();
  private throttle(key: string, limit: number) {
    const now = Date.now();
    for (const [k, v] of this.attempts) if (v.until <= now) this.attempts.delete(k);
    const value = this.attempts.get(key) ?? { until: now + 600000, count: 0 };
    if (++value.count > limit || this.attempts.size > 10000)
      throw new HttpException("Espera unos minutos para volver a intentarlo.", 429);
    this.attempts.set(key, value);
  }
  @Get("options")
  options() {
    return {
      mail: emailEnabled(),
      google: googleEnabled() ? { clientId: process.env.GOOGLE_CLIENT_ID, redirectUri: callback() } : null,
    };
  }

  // Only a server-to-server token exchange is accepted. The browser cannot assert a profile.
  private async googleProfile(input: GoogleDto) {
    if (!googleEnabled()) throw new ServiceUnavailableException("Google sin configurar.");
    this.throttle("google", 150);
    const tokens = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({
        code: input.code,
        code_verifier: input.verifier,
        grant_type: "authorization_code",
        redirect_uri: callback(),
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      }),
    });
    if (!tokens.ok) throw new BadRequestException("Autorización caducada.");
    const { access_token: access } = (await tokens.json()) as { access_token?: string };
    if (!access) throw new BadRequestException();
    const res = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: "Bearer " + access },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new BadRequestException();
    const p = (await res.json()) as { sub: string; email: string; email_verified: boolean; name?: string };
    if (!p.sub || !p.email || p.email_verified !== true)
      throw new BadRequestException("Verifica tu correo en Google.");
    return { subject: p.sub, email: p.email.trim().toLowerCase(), name: p.name?.trim().slice(0, 90) };
  }

  @Post("google")
  async google(@Body() input: GoogleDto) {
    const p = await this.googleProfile(input);
    let existing = await this.db.user.findUnique({
      where: { googleSubject: p.subject },
      select: { id: true },
    });
    if (!existing) {
      if (await this.users.findByEmail(p.email))
        throw new ConflictException("Vincula Google desde tu cuenta.");
      existing = await this.db.user.create({
        data: {
          googleSubject: p.subject,
          email: p.email,
          emailVerifiedAt: new Date(),
          username: "musico-" + randomBytes(6).toString("hex"),
          displayName: p.name || "Músico",
          passwordHash: await this.passwords.hash(randomBytes(48).toString("hex")),
          roles: { create: { role: "user" } },
          profile: { create: {} },
        },
        select: { id: true },
      });
    }
    const u = await this.users.findById(existing.id);
    if (!u) throw new BadRequestException();
    return this.auth.createSession(this.users.toSafeUser(u), u.sessionVersion);
  }

  @UseGuards(JwtAuthGuard)
  @Post("google/link")
  async link(@CurrentUser() user: SafeUser, @Body() input: GoogleDto) {
    const p = await this.googleProfile(input);
    if (p.email !== user.email) throw new ConflictException("Usa la misma dirección de correo.");
    const { count } = await this.db.user.updateMany({
      where: { id: user.id, googleSubject: null, email: p.email },
      data: { googleSubject: p.subject, emailVerifiedAt: new Date() },
    });
    if (!count) throw new ConflictException("Cuenta ya vinculada.");
    return { ok: true };
  }

  private async send(email: string, verify: boolean) {
    const u = await this.db.user.findUnique({
      where: { email },
      select: { id: true, emailVerifiedAt: true },
    });
    if (!u || (verify && u.emailVerifiedAt)) return;
    const token = randomBytes(32).toString("base64url");
    const expires = new Date(Date.now() + 1800000);
    await this.db.user.update({
      where: { id: u.id },
      data: verify
        ? { verificationHash: digest(token), verificationExpiresAt: expires }
        : { resetHash: digest(token), resetExpiresAt: expires },
    });
    const subject = verify ? "Verifica tu correo" : "Recupera tu cuenta";
    const link = origin() + "/acceso?accion=" + (verify ? "verificar" : "restablecer") + "#" + token;
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        to: [email],
        from: process.env.MAIL_FROM,
        subject: "Contemporáneo · " + subject,
        text:
          subject +
          " en Contemporáneo. Abre este enlace durante los próximos 30 minutos. Solo funciona una vez.\n\n" +
          link +
          "\n\nSi no lo solicitaste, puedes ignorar este mensaje.",
      }),
    });
    if (!result.ok) throw new ServiceUnavailableException("No se pudo enviar el mensaje.");
  }

  @Post("forgot")
  forgot(@Body() body: EmailDto, @Req() req: Request) {
    if (!emailEnabled())
      throw new ServiceUnavailableException("La recuperación por correo aún no está habilitada.");
    const email = body.email.trim().toLowerCase();
    this.throttle("forgot:" + req.ip, 100);
    this.throttle(digest(email), 3);
    void this.send(email, false).catch(() => console.warn("No se pudo entregar un correo de recuperación."));
    return { ok: true };
  }
  @UseGuards(JwtAuthGuard)
  @Post("verify-request")
  async requestVerification(@CurrentUser() u: SafeUser) {
    if (!emailEnabled()) throw new ServiceUnavailableException("Envío sin configurar.");
    this.throttle("verify:" + u.id, 3);
    await this.send(u.email, true);
    return { ok: true };
  }
  @Post("verify")
  async verify(@Body() body: TokenDto) {
    const r = await this.db.user.updateMany({
      where: { verificationHash: digest(body.token), verificationExpiresAt: { gt: new Date() } },
      data: { verificationHash: null, verificationExpiresAt: null, emailVerifiedAt: new Date() },
    });
    if (!r.count) throw new BadRequestException("El enlace ya no es válido.");
    return { ok: true };
  }
  @UseGuards(JwtAuthGuard)
  @Post("password")
  async changePassword(@CurrentUser() user:SafeUser, @Body() body:PasswordChangeDto){
    this.throttle("password:"+user.id,8);
    const row=await this.db.user.findUnique({where:{id:user.id},select:{passwordHash:true,sessionVersion:true}});
    if(!row || !(await this.passwords.verify(body.currentPassword,row.passwordHash))){
      throw new BadRequestException("La contraseña actual no coincide.");
    }
    if(body.password===body.currentPassword)throw new BadRequestException("Elige una contraseña distinta de la actual.");
    const passwordHash=await this.passwords.hash(body.password);
    const result=await this.db.user.updateMany({
      where:{id:user.id,sessionVersion:row.sessionVersion,passwordHash:row.passwordHash},
      data:{passwordHash,sessionVersion:{increment:1},resetHash:null,resetExpiresAt:null}
    });
    if(!result.count)throw new ConflictException("La sesión cambió. Vuelve a entrar.");
    return {ok:true};
  }

  @Post("reset")
  async reset(@Body() body: ResetDto) {
    const resetHash = digest(body.token);
    if (
      !(await this.db.user.findFirst({
        where: { resetHash, resetExpiresAt: { gt: new Date() } },
        select: { id: true },
      }))
    )
      throw new BadRequestException("El enlace ya no es válido.");
    const passwordHash = await this.passwords.hash(body.password);
    const r = await this.db.user.updateMany({
      where: { resetHash, resetExpiresAt: { gt: new Date() } },
      data: {
        resetHash: null,
        resetExpiresAt: null,
        passwordHash,
        sessionVersion: { increment: 1 },
        emailVerifiedAt: new Date(),
      },
    });
    if (!r.count) throw new BadRequestException("El enlace ya no es válido.");
    return { ok: true };
  }
}
