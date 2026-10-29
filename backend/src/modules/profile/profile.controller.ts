import { Controller, Get, Patch, Post, Body, UseGuards } from '@nestjs/common';
import { ProfileService } from './profile.service';
import { CareerParserService } from './career-parser.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('profile')
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly careerParser: CareerParserService,
  ) {}

  @Get()
  findOne(@CurrentUser() user: any) {
    return this.profileService.findOne(user.id);
  }

  @Patch()
  update(@CurrentUser() user: any, @Body() updateDto: UpdateProfileDto) {
    return this.profileService.update(user.id, updateDto);
  }

  @Post('analyze-career')
  analyzeCareer(@CurrentUser() user: any) {
    return this.careerParser.parseAndFillProfile(user.id);
  }

  @Get('full')
  getFullProfile(@CurrentUser() user: any) {
    return this.profileService.findOneFull(user.id);
  }
}
