import { Transform } from 'class-transformer';
import { IsEnum, IsString, Matches, NotContains } from 'class-validator';
import { SpaceColor } from '../generated/prisma/enums';

export class CreateSpaceDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Matches(/^[^\p{Surrogate}]{1,80}$/u, {
    message: 'name must contain 1 to 80 Unicode characters',
  })
  @NotContains('\0')
  name!: string;

  @IsEnum(SpaceColor)
  color!: SpaceColor;
}
