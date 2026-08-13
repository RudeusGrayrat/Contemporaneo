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
exports.UsersRepository = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const json_database_service_1 = require("../../database/json-database.service");
const auth_types_1 = require("../../common/types/auth.types");
const permissions_map_1 = require("../../common/types/permissions.map");
let UsersRepository = class UsersRepository {
    database;
    collection = "users";
    constructor(database) {
        this.database = database;
    }
    findAll() {
        return this.database.readCollection(this.collection, []);
    }
    saveAll(users) {
        this.database.writeCollection(this.collection, users);
    }
    findById(id) {
        return this.findAll().find((user) => user.id === id) ?? null;
    }
    findByEmail(email) {
        return this.findAll().find((user) => user.email === email) ?? null;
    }
    findByUsername(username) {
        return this.findAll().find((user) => user.username === username) ?? null;
    }
    create(input) {
        const now = new Date().toISOString();
        const roles = input.roles ?? [auth_types_1.PlatformRole.User];
        const user = {
            id: (0, crypto_1.randomUUID)(),
            email: input.email,
            username: input.username,
            displayName: input.displayName,
            passwordHash: input.passwordHash,
            roles,
            subscriptionTier: input.subscriptionTier ?? auth_types_1.SubscriptionTier.Free,
            creatorStatus: input.creatorStatus ?? auth_types_1.CreatorStatus.None,
            permissions: (0, permissions_map_1.resolvePermissions)(roles),
            createdAt: now,
            updatedAt: now,
        };
        const users = this.findAll();
        users.push(user);
        this.saveAll(users);
        return user;
    }
    update(userId, updater) {
        const users = this.findAll();
        const index = users.findIndex((user) => user.id === userId);
        if (index === -1)
            return null;
        users[index] = { ...updater(users[index]), updatedAt: new Date().toISOString() };
        users[index].permissions = (0, permissions_map_1.resolvePermissions)(users[index].roles);
        this.saveAll(users);
        return users[index];
    }
    toSafeUser(user) {
        const { passwordHash: _passwordHash, ...safeUser } = user;
        return safeUser;
    }
};
exports.UsersRepository = UsersRepository;
exports.UsersRepository = UsersRepository = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [json_database_service_1.JsonDatabaseService])
], UsersRepository);
//# sourceMappingURL=users.repository.js.map