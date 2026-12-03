import { Module } from '@nestjs/common';
import { ClientsModule, GrpcOptions, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';

export const CATALOG_GRPC_DEADLINE_MS = 5_000;

export function createCatalogGrpcOptions(config: ConfigService): GrpcOptions {
    return {
        transport: Transport.GRPC,
        options: {
            package: 'catalog',
            protoPath: join(process.cwd(), 'libs/contracts/src/proto/catalog.proto'),
            url: config.get<string>('gateway.catalogGrpcUrl', 'localhost:50052'),
            channelOptions: {
                'grpc.service_config': JSON.stringify({
                    methodConfig: [
                        {
                            name: [{ service: 'catalog.CatalogService' }],
                            timeout: `${CATALOG_GRPC_DEADLINE_MS / 1000}s`,
                        },
                    ],
                }),
            },
        },
    };
}

@Module({
    imports: [
        ClientsModule.registerAsync([
            {
                name: 'CATALOG_PACKAGE',
                inject: [ConfigService],
                useFactory: createCatalogGrpcOptions,
            },
        ]),
    ],
    exports: [ClientsModule],
})
export class CatalogClientModule { }
