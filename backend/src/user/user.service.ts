import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateUserDto } from './dto/create.user.dto';
import * as bcrypt from 'bcrypt';
import { UpdateUserDto } from './dto/update.user.dto';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async createUser(body: CreateUserDto) {
    try {
      const salt = await bcrypt.genSalt();
      const hashedPassword = await bcrypt.hash(body.password, salt);

      const newUser = await this.prisma.user.create({
        data: {
          username: body.username,
          email: body.email,
          password: hashedPassword,
        },
      });

      const { password, ...result } = newUser;
      return result;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new ConflictException('User already exists');
      }

      throw new InternalServerErrorException(
        error instanceof Error ? error.message : 'Error creating user',
      );
    }
  }

  async findOneUser(username: string) {
    try {
      const user = await this.prisma.user.findFirst({
        where: { username, isActive: true },
      });

      return user ?? null;
    } catch (error) {
      throw new InternalServerErrorException(
        error instanceof Error ? error.message : 'Error finding user',
      );
    }
  }

  async getUserById(id: number) {
    try {
      const user = await this.prisma.user.findFirst({
        where: { id, isActive: true },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const { password, ...result } = user;
      return result;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException(
        error instanceof Error ? error.message : 'Error retrieving user',
      );
    }
  }

  async softDeleteUser(id: number) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id },
      });

      if (!user || !user.isActive) {
        throw new NotFoundException('User not found');
      }

      await this.prisma.user.update({
        where: { id },
        data: { isActive: false },
      });

      return { message: 'User deleted successfully' };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException(
        error instanceof Error ? error.message : 'Error deleting user',
      );
    }
  }

  async restoreUser(id: number) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id },
      });

      if (!user || user.isActive) {
        throw new NotFoundException('User not found or already active');
      }

      await this.prisma.user.update({
        where: { id },
        data: { isActive: true },
      });

      return { message: 'User restored successfully' };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException(
        error instanceof Error ? error.message : 'Error restoring user',
      );
    }
  }

  async updateUser(id: number, body: UpdateUserDto) {
  try {
    const user = await this.prisma.user.findFirst({
      where: { id, isActive: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    let hashedPassword: string | undefined = undefined;

    if (body.password) {
      const salt = await bcrypt.genSalt();
      hashedPassword = await bcrypt.hash(body.password, salt);
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: {
        username: body.username,
        email: body.email,
        ...(hashedPassword && { password: hashedPassword }),
      },
    });

    const { password, ...result } = updatedUser;
    return result;
  } catch (error: any) {
    if (error.code === 'P2002') {
      throw new ConflictException('User already exists');
    }

    if (error instanceof NotFoundException) throw error;

    throw new InternalServerErrorException(
      error instanceof Error ? error.message : 'Error updating user',
    );
  }
}

}