import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsNumber, Min, Max } from "class-validator";

export enum Genre {
  ACTION = "action",
  COMEDY = "comedy",
  DRAMA = "drama",
  HORROR = "horror",
  SCI_FI = "sci-fi",
  THRILLER = "thriller",
  ROMANCE = "romance",
  DOCUMENTARY = "documentary",
  ANIMATION = "animation",
}

export class SearchMoviesDto {
  @ApiPropertyOptional({
    enum: Genre,
    description: "Género de la película",
    example: "drama",
  })
  @IsOptional()
  @IsEnum(Genre, { message: "genre must be a valid genre value" })
  genre?: string;

  @ApiPropertyOptional({
    description: "Año de lanzamiento (1888-2030)",
    example: 2010,
    minimum: 1888,
    maximum: 2030,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "year must be an integer number" })
  @Min(1888, { message: "year must be between 1888 and 2030" })
  @Max(2030, { message: "year must be between 1888 and 2030" })
  year?: number;

  @ApiPropertyOptional({
    description: "Rating mínimo (0.0-10.0)",
    example: 8.5,
    minimum: 0,
    maximum: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: "minRating must be a decimal number" })
  @Min(0, { message: "minRating must be between 0 and 10" })
  @Max(10, { message: "minRating must be between 0 and 10" })
  minRating?: number;
}
