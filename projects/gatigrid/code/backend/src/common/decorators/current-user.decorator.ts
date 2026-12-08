import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return null;
    }

    // If a specific property is requested, return that property
    if (data) {
      // Handle 'sub' as an alias for 'userId' for JWT compatibility
      if (data === 'sub') {
        return user.userId;
      }
      return user[data];
    }

    // Return the entire user object
    return user;
  },
);