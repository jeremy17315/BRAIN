import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let controller: AppController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    controller = module.get<AppController>(AppController);
  });

  it("expose les informations publiques de l'API", () => {
    expect(controller.getInfo()).toEqual({
      name: 'BRAIN API',
      version: expect.any(String),
      documentation: '/docs',
    });
  });
});
