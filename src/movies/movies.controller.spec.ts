import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { MoviesController } from "./movies.controller";
import { MoviesService } from "./movies.service";
import { Genre } from "./entities/movie.entity";
import { Movie } from "./entities/movie.entity";

const mockMoviesService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  search: jest.fn(),
};

const movieData = {
  title: "Inception",
  director: "Christopher Nolan",
  genre: "sci-fi",
  year: 2010,
  rating: 8.8,
  synopsis:
    "A thief who steals corporate secrets through the use of dream-sharing technology.",
};

const mockMovie: Movie = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  title: "Inception",
  director: "Christopher Nolan",
  genre: Genre.SCIFI,
  year: 2010,
  rating: 8.8,
  synopsis:
    "A thief who steals corporate secrets through the use of dream-sharing technology.",
  createdAt: new Date(),
  updatedAt: new Date(),
};

const validUuid = "550e8400-e29b-41d4-a716-446655440000";
const invalidUuid = "not-a-valid-uuid";
const nonExistentUuid = "00000000-0000-4000-a000-000000000000";

describe("MoviesController (Integration)", () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MoviesController],
      providers: [
        {
          provide: MoviesService,
          useValue: mockMoviesService,
        },
      ],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        errorHttpStatusCode: 422,
      }),
    );
    await app.init();

    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  describe("GET /movies/search", () => {
    // C1: Sin filtros debe retornar 200 y llamar con {}
    it("C1 - GET /movies/search debe retornar 200 y llamar a service.search con {}", async () => {
      mockMoviesService.search.mockResolvedValue([]);

      const response = await request(app.getHttpServer())
        .get("/movies/search")
        .expect(200);

      expect(response.body).toEqual([]);
      expect(mockMoviesService.search).toHaveBeenCalledWith({});
    });

    // C2: Filtro por género
    it('C2 - GET /movies/search?genre=drama debe llamar a service.search con { genre: "drama" }', async () => {
      mockMoviesService.search.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get("/movies/search?genre=drama")
        .expect(200);

      expect(mockMoviesService.search).toHaveBeenCalledWith({ genre: "drama" });
    });

    // C3: Filtros con números (validar conversión de tipo)
    it("C3 - GET /movies/search?year=2010&minRating=8.5 debe llamar con números (no strings)", async () => {
      mockMoviesService.search.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get("/movies/search?year=2010&minRating=8.5")
        .expect(200);

      expect(mockMoviesService.search).toHaveBeenCalledWith({
        year: 2010,
        minRating: 8.5,
      });
    });

    // C4: Género inválido debe retornar 422
    it("C4 - GET /movies/search?genre=invalid debe retornar 422 con mensaje de error", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?genre=invalid")
        .expect(422);

      expect(response.body.message).toBeDefined();
    });

    // C5: Año fuera de rango debe retornar 422
    it("C5 - GET /movies/search?year=1500 debe retornar 422 con mensaje de error", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?year=1500")
        .expect(422);

      expect(response.body.message).toBeDefined();
    });

    // C6: minRating fuera de rango debe retornar 422
    it("C6 - GET /movies/search?minRating=11 debe retornar 422 con mensaje de error", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?minRating=11")
        .expect(422);

      expect(response.body.message).toBeDefined();
    });
  });
});
