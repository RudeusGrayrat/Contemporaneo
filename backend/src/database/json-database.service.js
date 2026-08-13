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
exports.JsonDatabaseService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const fs_1 = require("fs");
const path_1 = require("path");
let JsonDatabaseService = class JsonDatabaseService {
    configService;
    dataDir = "data";
    constructor(configService) {
        this.configService = configService;
    }
    onModuleInit() {
        this.dataDir = this.configService.get("app.dataDir") ?? (0, path_1.join)(process.cwd(), "data");
        (0, fs_1.mkdirSync)(this.dataDir, { recursive: true });
    }
    readCollection(collectionName, initialValue) {
        const filePath = this.getCollectionPath(collectionName);
        this.ensureCollection(filePath, initialValue);
        const raw = (0, fs_1.readFileSync)(filePath, "utf8").replace(/^\uFEFF/, "");
        return JSON.parse(raw || JSON.stringify(initialValue));
    }
    writeCollection(collectionName, value) {
        const filePath = this.getCollectionPath(collectionName);
        this.ensureCollection(filePath, value);
        (0, fs_1.writeFileSync)(filePath, JSON.stringify(value, null, 2));
    }
    getCollectionPath(collectionName) {
        return (0, path_1.join)(this.dataDir, `${collectionName}.json`);
    }
    ensureCollection(filePath, initialValue) {
        if (!(0, fs_1.existsSync)(filePath)) {
            (0, fs_1.writeFileSync)(filePath, JSON.stringify(initialValue, null, 2));
        }
    }
};
exports.JsonDatabaseService = JsonDatabaseService;
exports.JsonDatabaseService = JsonDatabaseService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], JsonDatabaseService);
//# sourceMappingURL=json-database.service.js.map