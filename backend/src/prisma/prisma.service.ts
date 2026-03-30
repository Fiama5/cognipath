import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    const config = {
      url: process.env.DATABASE_URL || 'file:./dev.db',
    };

    // El adaptador recibe solo la configuración
    const adapter = new PrismaLibSql(config);

    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }
}