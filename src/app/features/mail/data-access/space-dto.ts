import type { Space, MailColor } from '../models/space';

// Wire format: collection entries use name; legacy embedded references use label.
export interface SpaceDto {
  id: string | number;
  name?: string;
  label?: string;
  color: MailColor;
}

export function fromSpaceDto(dto: SpaceDto): Space {
  return { id: String(dto.id), name: dto.name ?? dto.label ?? '', color: dto.color };
}

export function toSpaceDto(space: Space | null): SpaceDto | null {
  return space ? { id: space.id, label: space.name, color: space.color } : null;
}
