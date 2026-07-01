import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RiskAssessment } from './entities/risk-assessment.entity';
import { RiskAssessmentsService } from './risk-assessments.service';
import { RiskAssessmentsController } from './risk-assessments.controller';

@Module({
  imports: [TypeOrmModule.forFeature([RiskAssessment])],
  providers: [RiskAssessmentsService],
  controllers: [RiskAssessmentsController],
  exports: [RiskAssessmentsService],
})
export class RiskAssessmentsModule {}
