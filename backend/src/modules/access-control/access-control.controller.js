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
exports.AccessControlController = void 0;
const common_1 = require("@nestjs/common");
const auth_types_1 = require("../../common/types/auth.types");
const permissions_map_1 = require("../../common/types/permissions.map");
let AccessControlController = class AccessControlController {
    matrix() {
        return {
            philosophy: "Consumer access and creator mode are separate axes. Creator can earn money without automatically becoming a paying member.",
            roles: Object.values(auth_types_1.PlatformRole),
            subscriptionTiers: Object.values(auth_types_1.SubscriptionTier),
            creatorStatuses: Object.values(auth_types_1.CreatorStatus),
            permissionsByRole: permissions_map_1.rolePermissions,
        };
    }
};
exports.AccessControlController = AccessControlController;
__decorate([
    (0, common_1.Get)("matrix"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AccessControlController.prototype, "matrix", null);
exports.AccessControlController = AccessControlController = __decorate([
    (0, common_1.Controller)("access-control")
], AccessControlController);
//# sourceMappingURL=access-control.controller.js.map