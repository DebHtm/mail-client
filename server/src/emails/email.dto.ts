import {
  IsIn,
  IsString,
  IsUUID,
  NotContains,
  ValidateIf,
} from 'class-validator';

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
