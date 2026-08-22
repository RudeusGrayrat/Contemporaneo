import { Controller, Get, Query } from "@nestjs/common";
import { CatalogService } from "./catalog.service";
import { CatalogSearchDto } from "./dto/review-action.dto";

@Controller("catalog")
export class PublicCatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get("metadata")
  metadata() {
    return this.catalogService.metadata();
  }

  @Get("works")
  works(@Query() query: CatalogSearchDto) {
    return this.catalogService.publishedCatalog(query.query);
  }
}
