import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { validateEnvironment } from './config/environment.js';
import { IdempotencyModule } from './idempotency/idempotency.module.js';
import { HealthModule } from './health/health.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { TagsModule } from './tags/tags.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { IdeasModule } from './ideas/ideas.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { CalendarModule } from './calendar/calendar.module.js';
import { NotesModule } from './notes/notes.module.js';
import { ResourcesModule } from './resources/resources.module.js';
import { GoalsModule } from './goals/goals.module.js';
import { RemindersModule } from './reminders/reminders.module.js';
import { AttachmentsModule } from './attachments/attachments.module.js';
import { ArchivesModule } from './archives/archives.module.js';
import { ActivitiesModule } from './activities/activities.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { SearchModule } from './search/search.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: ['.env', '../../.env'],
      validate: validateEnvironment,
    }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    IdempotencyModule,
    HealthModule,
    CategoriesModule,
    TagsModule,
    ProjectsModule,
    IdeasModule,
    TasksModule,
    CalendarModule,
    NotesModule,
    ResourcesModule,
    GoalsModule,
    RemindersModule,
    AttachmentsModule,
    ArchivesModule,
    ActivitiesModule,
    DashboardModule,
    SearchModule,
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
