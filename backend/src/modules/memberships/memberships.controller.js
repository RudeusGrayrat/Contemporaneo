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
exports.MembershipsController = void 0;
const common_1 = require("@nestjs/common");
let MembershipsController = class MembershipsController {
    plans() {
        return {
            plans: [
                {
                    id: "free",
                    name: "Gratis",
                    priceCents: 0,
                    permissions: ["preview", "play_free", "download_free"],
                },
                {
                    id: "plus",
                    name: "Plus",
                    priceCents: 1900,
                    permissions: ["premium_play", "limited_premium_downloads", "comments"],
                },
                {
                    id: "pro",
                    name: "Pro",
                    priceCents: 3900,
                    permissions: ["premium_play", "premium_downloads", "workspace_tools", "priority_requests"],
                },
            ],
            note: "Creator mode is not a membership plan. It is a monetization capability granted separately.",
        };
    }
};
exports.MembershipsController = MembershipsController;
__decorate([
    (0, common_1.Get)("plans"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MembershipsController.prototype, "plans", null);
exports.MembershipsController = MembershipsController = __decorate([
    (0, common_1.Controller)("memberships")
], MembershipsController);
//# sourceMappingURL=memberships.controller.js.map