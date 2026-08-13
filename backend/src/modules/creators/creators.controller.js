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
exports.CreatorsController = void 0;
const common_1 = require("@nestjs/common");
const permissions_decorator_1 = require("../../common/decorators/permissions.decorator");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const permissions_guard_1 = require("../../common/guards/permissions.guard");
const auth_types_1 = require("../../common/types/auth.types");
let CreatorsController = class CreatorsController {
    program() {
        return {
            title: "Programa de creadores",
            description: "Un creador puede subir y monetizar contenido, pero eso no equivale a una membresia premium.",
            status: "planned",
        };
    }
    studio() {
        return {
            ok: true,
            message: "Zona privada para subir obras, gestionar ventas y revisar contenido publicado.",
        };
    }
};
exports.CreatorsController = CreatorsController;
__decorate([
    (0, common_1.Get)("program"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CreatorsController.prototype, "program", null);
__decorate([
    (0, common_1.Get)("studio"),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permissions_guard_1.PermissionsGuard),
    (0, permissions_decorator_1.RequirePermissions)(auth_types_1.Permission.CreatorUpload),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CreatorsController.prototype, "studio", null);
exports.CreatorsController = CreatorsController = __decorate([
    (0, common_1.Controller)("creators")
], CreatorsController);
//# sourceMappingURL=creators.controller.js.map