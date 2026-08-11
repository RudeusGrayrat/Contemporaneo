import { Controller, Get } from "@nestjs/common";

@Controller("memberships")
export class MembershipsController {
  @Get("plans")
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
}
