import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  NotContains,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class EmailLinkDto {
  @IsInt()
  @Min(0)
  start!: number;

  @IsInt()
  @Min(1)
  end!: number;

  @IsString()
  url!: string;
}

export class ScheduleEmailDto {
  @IsISO8601({ strict: true })
  scheduledAt!: string;
}

export class AssignSpaceDto {
  @ValidateIf((_object, value: unknown) => value !== null)
  @IsUUID()
  spaceId!: string | null;
}

export class ComposeEmailDto extends AssignSpaceDto {
  @IsString()
  @NotContains('\0')
  recipient!: string;

  @IsString()
  @NotContains('\0')
  subject!: string;

  @IsString()
  @NotContains('\0')
  body!: string;

  @IsIn(['drafts', 'sent'])
  folder!: 'drafts' | 'sent';

  @IsOptional()
  @IsISO8601({ strict: true })
  scheduledAt?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EmailLinkDto)
  links?: EmailLinkDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  attachmentIds?: string[];
}

export class ReplyDto {
  @IsString()
  @NotContains('\0')
  body!: string;
}

export class MoveEmailDto {
  @IsIn(['archive', 'snoozed'])
  folder!: 'archive' | 'snoozed';
}
