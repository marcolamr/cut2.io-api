import { Controller, Get } from '@nestjs/common';

import { CurrentUser } from '~/auth/decorators/current-user.decorator';
import { Roles } from '~/auth/decorators/roles.decorator';

@Controller('users')
export class UsersController {
  @Get('me')
  getMe(@CurrentUser() user: unknown) {
    return user;
  }

  @Roles('admin')
  @Get('all')
  getAllUsers() {
    return { message: 'Only admins can see this' };
  }
}
