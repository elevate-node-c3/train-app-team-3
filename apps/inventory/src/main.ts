import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const port = process.env.INVENTORY_PORT ?? '50053';
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.GRPC,
      options: {
        package: 'inventory',
        protoPath: join(
          process.cwd(),
          'libs/contracts/src/proto/inventory.proto',
        ),
        url: `0.0.0.0:${port}`,
      },
    },
  );
  await app.listen();
}

void bootstrap();
