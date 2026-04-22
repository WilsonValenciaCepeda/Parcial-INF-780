import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { Repository, MoreThanOrEqual } from "typeorm";
import { NotFoundException } from "@nestjs/common";
import { MoviesService } from "./movies.service";
import { Movie } from "./entities/movie.entity";
import { Genre } from "./entities/movie.entity";
import { CreateMovieDto } from "./dto/create-movie.dto";
import { UpdateMovieDto } from "./dto/update-movie.dto";
import { SearchMoviesDto } from "./dto/search-movies.dto";

type MockRepository = {
  [K in keyof Repository<Movie>]?: jest.Mock;
};

const createMockRepository = (): MockRepository => ({
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOneBy: jest.fn(),
  merge: jest.fn(),
  remove: jest.fn(),
});

const movieData: CreateMovieDto = {
  title: "Inception",
  director: "Christopher Nolan",
  genre: Genre.SCIFI,
  year: 2010,
  rating: 8.8,
  synopsis:
    "A thief who steals corporate secrets through the use of dream-sharing technology.",
};

const mockMovie: Movie = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  title: movieData.title,
  director: movieData.director,
  genre: movieData.genre,
  year: movieData.year,
  rating: movieData.rating,
  synopsis: movieData.synopsis ?? "",
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("MoviesService", () => {
  let service: MoviesService;
  let mockRepository: MockRepository;

  beforeEach(async () => {
    mockRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MoviesService,
        {
          provide: getRepositoryToken(Movie),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<MoviesService>(MoviesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("El servicio debe estar definido", () => {
    expect(service).toBeDefined();
  });

  describe("search", () => {
    it("B1 - sin filtros debe llamar a repository.find con where vacío y retornar todas las películas", async () => {
      const filters: SearchMoviesDto = {};
      const expectedMovies = [mockMovie];

      mockRepository.find!.mockResolvedValue(expectedMovies);

      const result = await service.search(filters);

      expect(mockRepository.find).toHaveBeenCalledWith({ where: {} });
      expect(result).toEqual(expectedMovies);
    });

    it('B2 - filtro por género debe llamar a repository.find con where: { genre: "drama" }', async () => {
      const filters: SearchMoviesDto = { genre: "drama" };

      mockRepository.find!.mockResolvedValue([]);

      await service.search(filters);

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { genre: "drama" },
      });
    });

    it("B3 - filtro por año debe llamar a repository.find con where: { year: 2010 }", async () => {
      const filters: SearchMoviesDto = { year: 2010 };

      mockRepository.find!.mockResolvedValue([]);

      await service.search(filters);

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { year: 2010 },
      });
    });

    it("B4 - filtro por minRating debe usar el operador MoreThanOrEqual", async () => {
      const filters: SearchMoviesDto = { minRating: 8.0 };

      mockRepository.find!.mockResolvedValue([]);

      await service.search(filters);

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { rating: MoreThanOrEqual(8.0) },
      });
    });

    it("B5 - debe combinar los tres filtros en el where (operador AND)", async () => {
      const filters: SearchMoviesDto = {
        genre: "drama",
        year: 1994,
        minRating: 9.0,
      };

      mockRepository.find!.mockResolvedValue([]);

      await service.search(filters);

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: {
          genre: "drama",
          year: 1994,
          rating: MoreThanOrEqual(9.0),
        },
      });
    });

    it("B6 - debe retornar un array vacío si el repositorio no encuentra coincidencias", async () => {
      const filters: SearchMoviesDto = { genre: "nonexistent" };

      mockRepository.find!.mockResolvedValue([]);

      const result = await service.search(filters);

      expect(result).toEqual([]);
      expect(mockRepository.find).toHaveBeenCalled();
    });
  });
});
