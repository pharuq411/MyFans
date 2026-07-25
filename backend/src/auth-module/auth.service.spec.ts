import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let service: AuthService;

  const mockUsersService = {
    findOne: jest.fn(),
    createUser: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('returns the user when found', async () => {
      const user = { id: 'u1', email: 'a@b.com', role: 'USER' };
      mockUsersService.findOne.mockResolvedValue(user);

      const result = await service.validateUser('u1');

      expect(result).toEqual(user);
      expect(mockUsersService.findOne).toHaveBeenCalledWith('u1');
    });

    it('returns null when user is not found', async () => {
      mockUsersService.findOne.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      const result = await service.validateUser('missing');

      expect(result).toBeNull();
    });

    it('re-throws non-NotFoundException errors', async () => {
      mockUsersService.findOne.mockRejectedValue(new Error('DB down'));

      await expect(service.validateUser('u1')).rejects.toThrow('DB down');
    });
  });

  describe('findById', () => {
    it('returns the user by id', async () => {
      const user = { id: 'u2', email: 'b@c.com', role: 'CREATOR' };
      mockUsersService.findOne.mockResolvedValue(user);

      const result = await service.findById('u2');

      expect(result).toEqual(user);
      expect(mockUsersService.findOne).toHaveBeenCalledWith('u2');
    });

    it('propagates NotFoundException from UsersService', async () => {
      mockUsersService.findOne.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      await expect(service.findById('missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('register', () => {
    const dto = {
      email: 'new@user.com',
      password: 'securePass1',
      firstName: 'Test',
      lastName: 'User',
    };

    it('creates a user and returns safe DTO without password', async () => {
      const safeUser = { id: 'u3', email: dto.email, username: 'new_user_abc', display_name: 'Test User' };
      mockUsersService.createUser.mockResolvedValue(safeUser);

      const result = await service.register(dto);

      expect(mockUsersService.createUser).toHaveBeenCalledWith(dto);
      expect(result).toEqual(safeUser);
      expect(result).not.toHaveProperty('password');
      expect(result).not.toHaveProperty('password_hash');
    });

    it('throws ConflictException (409) on duplicate email', async () => {
      mockUsersService.createUser.mockRejectedValue(
        new ConflictException('Email is already in use'),
      );

      await expect(service.register(dto)).rejects.toThrow(ConflictException);
    });
  });
});
