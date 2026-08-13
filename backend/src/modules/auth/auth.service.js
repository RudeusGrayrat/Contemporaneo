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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const users_repository_1 = require("../users/users.repository");
const users_service_1 = require("../users/users.service");
const jwt_service_1 = require("./jwt.service");
const password_service_1 = require("./password.service");
let AuthService = class AuthService {
    usersRepository;
    usersService;
    passwordService;
    jwtService;
    constructor(usersRepository, usersService, passwordService, jwtService) {
        this.usersRepository = usersRepository;
        this.usersService = usersService;
        this.passwordService = passwordService;
        this.jwtService = jwtService;
    }
    async register(dto) {
        const email = dto.email.trim().toLowerCase();
        const username = this.normalizeUsername(dto.username);
        if (this.usersRepository.findByEmail(email))
            throw new common_1.ConflictException("Ya existe una cuenta con ese correo.");
        if (this.usersRepository.findByUsername(username))
            throw new common_1.ConflictException("Ese usuario ya esta tomado.");
        const user = await this.usersService.createUser({
            email,
            username,
            displayName: dto.displayName.trim(),
            password: dto.password,
        });
        return this.createSession(user);
    }
    async login(dto) {
        const email = dto.email.trim().toLowerCase();
        const user = this.usersRepository.findByEmail(email);
        if (!user)
            throw new common_1.UnauthorizedException("Credenciales invalidas.");
        const isPasswordValid = await this.passwordService.verify(dto.password, user.passwordHash);
        if (!isPasswordValid)
            throw new common_1.UnauthorizedException("Credenciales invalidas.");
        return this.createSession(this.usersRepository.toSafeUser(user));
    }
    createSession(user) {
        const session = this.jwtService.sign({
            sub: user.id,
            email: user.email,
            username: user.username,
            roles: user.roles,
        });
        return {
            user,
            token: session.token,
            expiresInSeconds: session.expiresInSeconds,
        };
    }
    normalizeUsername(username) {
        return username
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_.-]/g, "-")
            .replace(/-+/g, "-")
            .slice(0, 32);
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [users_repository_1.UsersRepository,
        users_service_1.UsersService,
        password_service_1.PasswordService,
        jwt_service_1.JwtService])
], AuthService);
//# sourceMappingURL=auth.service.js.map