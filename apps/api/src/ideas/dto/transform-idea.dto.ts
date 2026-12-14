import { PartialType } from '@nestjs/swagger';
import { CreateProjectDto } from '../../projects/dto/project.dto.js';

export class TransformIdeaDto extends PartialType(CreateProjectDto) {}
