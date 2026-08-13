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
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const auth_types_1 = require("../../common/types/auth.types");
const password_service_1 = require("../auth/password.service");
const users_repository_1 = require("./users.repository");
let UsersService = class UsersService {
    usersRepository;
    passwordService;
    configService;
    constructor(usersRepository, passwordService, configService) {
        this.usersRepository = usersRepository;
        this.passwordService = passwordService;
        this.configService = configService;
    }
    onModuleInit() {
        this.ensureDefaultAdmin();
    }
    findAllSafe() {
        return this.usersRepository.findAll().map((user) => this.usersRepository.toSafeUser(user));
    }
    findSafeById(id) {
        const user = this.usersRepository.findById(id);
        return user ? this.usersRepository.toSafeUser(user) : null;
    }
    async createUser(input) {
        const passwordHash = await this.passwordService.hash(input.password);
        const user = this.usersRepository.create({
            ...input,
            passwordHash,
            roles: [auth_types_1.PlatformRole.User],
            subscriptionTier: auth_types_1.SubscriptionTier.Free,
            creatorStatus: auth_types_1.CreatorStatus.None,
        });
        return this.usersRepository.toSafeUser(user);
    }
    grantMember(userId, tier) {
        return this.usersRepository.update(userId, (user) => ({
            ...user,
            subscriptionTier: tier,
            roles: Array.from(new Set([...user.roles, auth_types_1.PlatformRole.Member])),
        }));
    }
    activateCreator(userId) {
        return this.usersRepository.update(userId, (user) => ({
            ...user,
            creatorStatus: auth_types_1.CreatorStatus.Active,
            roles: Array.from(new Set([...user.roles, auth_types_1.PlatformRole.Creator])),
        }));
    }
    async ensureDefaultAdmin() {
        const email = this.configService.get("app.defaultAdmin.email") ?? "admin@contemporaneo.local";
        const existingAdmin = this.usersRepository.findByEmail(email);
        if (existingAdmin)
            return;
        const password = this.configService.get("app.defaultAdmin.password") ?? "Admin12345!";
        const username = this.configService.get("app.defaultAdmin.username") ?? "admin";
        const displayName = this.configService.get("app.defaultAdmin.displayName") ?? "Administrador Contemporaneo";
        const passwordHash = await this.passwordService.hash(password);
        this.usersRepository.create({
            email,
            username,
            displayName,
            passwordHash,
            roles: [auth_types_1.PlatformRole.Admin],
            subscriptionTier: auth_types_1.SubscriptionTier.Pro,
            creatorStatus: auth_types_1.CreatorStatus.Active,
        });
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [users_repository_1.UsersRepository,
        password_service_1.PasswordService,
        config_1.ConfigService])
], UsersService);
//# sourceMappingURL=users.service.js.map