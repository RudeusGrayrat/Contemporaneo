import { OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
export declare class JsonDatabaseService implements OnModuleInit {
    private readonly configService;
    private dataDir;
    constructor(configService: ConfigService);
    onModuleInit(): void;
    readCollection<T>(collectionName: string, initialValue: T): T;
    writeCollection<T>(collectionName: string, value: T): void;
    private getCollectionPath;
    private ensureCollection;
}
