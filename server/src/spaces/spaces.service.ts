import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type { CreateSpaceDto } from './create-space.dto';

const spaceFields = { id: true, name: true, color: true } as const;

@Injectable()
export class SpacesService {
  constructor(private readonly prisma: PrismaService) {}

  list(ownerId: string) {
    return this.prisma.client.space.findMany({
      where: { ownerId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: spaceFields,
    });
  }

  create(ownerId: string, { name, color }: CreateSpaceDto) {
    return this.prisma.client.space.create({
      data: { ownerId, name, color },
      select: spaceFields,
    });
  }
}
