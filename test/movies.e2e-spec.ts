import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { DataSource } from "typeorm";

const movieData = {
  title: "Inception",
  director: "Christopher Nolan",
  genre: "sci-fi",
  year: 2010,
  rating: 8.8,
  synopsis:
    "A thief who steals corporate secrets through the use of dream-sharing technology.",
};

const updateData = {
  rating: 9.0,
  synopsis: "Updated synopsis for testing purposes.",
};

const invalidUuid = "not-a-valid-uuid";
const nonExistentUuid = "00000000-0000-4000-a000-000000000000";

const seedMovies = [
  {
    title: "Inception",
    director: "C. Nolan",
    genre: "sci-fi",
    year: 2010,
    rating: 8.8,
  },
  {
    title: "Interstellar",
    director: "C. Nolan",
    genre: "sci-fi",
    year: 2014,
    rating: 8.6,
  },
  {
    title: "The Godfather",
    director: "F. Coppola",
    genre: "drama",
    year: 1972,
    rating: 9.2,
  },
  {
    title: "Pulp Fiction",
    director: "Q. Tarantino",
    genre: "drama",
    year: 1994,
    rating: 8.9,
  },
  {
    title: "The Dark Knight",
    director: "C. Nolan",
    genre: "action",
    year: 2008,
    rating: 9.0,
  },
  {
    title: "Toy Story",
    director: "J. Lasseter",
    genre: "animation",
    year: 1995,
    rating: 8.3,
  },
];

describe("Movies E2E", () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let createdMovieId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        errorHttpStatusCode: 422,
      }),
    );
    await app.init();

    dataSource = moduleFixture.get<DataSource>(DataSource);
    await dataSource.query("DELETE FROM movies");

    for (const movie of seedMovies) {
      await dataSource.query(
        "INSERT INTO movies (id, title, director, genre, year, rating) VALUES (gen_random_uuid(), $1, $2, $3, $4, $5)",
        [movie.title, movie.director, movie.genre, movie.year, movie.rating],
      );
    }
  });

  afterAll(async () => {
    await dataSource.query("DELETE FROM movies");
    await app.close();
  });

  describe("GET /movies/search", () => {
    it("D1 - GET /movies/search debe retornar 6 películas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search")
        .expect(200);

      expect(response.body).toHaveLength(6);
      const titles = response.body.map((m: any) => m.title);
      expect(titles).toContain("Inception");
      expect(titles).toContain("Interstellar");
      expect(titles).toContain("The Godfather");
      expect(titles).toContain("Pulp Fiction");
      expect(titles).toContain("The Dark Knight");
      expect(titles).toContain("Toy Story");
    });

    it("D2 - GET /movies/search?genre=sci-fi debe retornar 2 películas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?genre=sci-fi")
        .expect(200);

      expect(response.body).toHaveLength(2);
      const titles = response.body.map((m: any) => m.title);
      expect(titles).toContain("Inception");
      expect(titles).toContain("Interstellar");
    });

    it("D3 - GET /movies/search?year=1994 debe retornar 1 película", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?year=1994")
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].title).toBe("Pulp Fiction");
      expect(response.body[0].year).toBe(1994);
    });

    it("D4 - GET /movies/search?minRating=9.0 debe retornar 2 películas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?minRating=9.0")
        .expect(200);

      expect(response.body).toHaveLength(2);
      const titles = response.body.map((m: any) => m.title);
      expect(titles).toContain("The Godfather");
      expect(titles).toContain("The Dark Knight");

      response.body.forEach((movie: any) => {
        const rating =
          typeof movie.rating === "string"
            ? parseFloat(movie.rating)
            : movie.rating;
        expect(rating).toBeGreaterThanOrEqual(9.0);
      });
    });

    it("D5 - GET /movies/search?genre=drama&minRating=9.0 debe retornar 1 película", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?genre=drama&minRating=9.0")
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].title).toBe("The Godfather");
      expect(response.body[0].genre).toBe("drama");
      const rating =
        typeof response.body[0].rating === "string"
          ? parseFloat(response.body[0].rating)
          : response.body[0].rating;
      expect(rating).toBeGreaterThanOrEqual(9.0);
    });

    it("D6 - GET /movies/search?genre=horror debe retornar 0 películas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?genre=horror")
        .expect(200);

      expect(response.body).toHaveLength(0);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it("D7 - GET /movies/search?year=2030 debe retornar 0 películas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?year=2030")
        .expect(200);

      expect(response.body).toHaveLength(0);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it("D8 - GET /movies/search?year=invalid debe retornar HTTP 422", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?year=invalid")
        .expect(422);

      expect(response.body.message).toBeDefined();
      expect(response.body.statusCode).toBe(422);
      expect(response.body.error).toBe("Unprocessable Entity");
    });
  });
});
