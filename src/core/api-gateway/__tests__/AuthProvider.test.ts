/**
 * Unit tests for AuthProvider
 * 
 * Tests authentication operations including:
 * - JWT authentication
 * - API key authentication
 * - Session authentication
 * - Token generation and verification
 * - Password hashing and comparison
 * - User login
 * - User management
 * - Session management
 */

import { AuthProvider, AuthConfig, User } from '../AuthProvider';
import { Request } from 'express';

// Mock jsonwebtoken - use actual implementation but ensure it's available
jest.mock('jsonwebtoken', () => {
  const actualJwt = jest.requireActual('jsonwebtoken');
  return {
    ...actualJwt,
    default: actualJwt
  };
});

// Mock bcryptjs - use actual implementation but ensure it's available
jest.mock('bcryptjs', () => {
  const actualBcrypt = jest.requireActual('bcryptjs');
  return {
    ...actualBcrypt,
    default: actualBcrypt
  };
});

describe('AuthProvider', () => {
  let authProvider: AuthProvider;
  let config: AuthConfig;

  beforeEach(() => {
    config = {
      enabled: true,
      jwtSecret: 'test-secret-key-for-jwt',
      sessionSecret: 'test-session-secret',
      providers: ['jwt', 'api-key', 'session'],
      jwtExpiry: '24h',
      sessionExpiry: 24 * 60 * 60 * 1000 // 24 hours
    };
    authProvider = new AuthProvider(config);
  });

  describe('Initialization', () => {
    it('should initialize with config', () => {
      expect(authProvider).toBeDefined();
    });

    it('should initialize default users', () => {
      const users = authProvider.getAllUsers();
      expect(users.length).toBeGreaterThanOrEqual(2);
      
      const demoUser = users.find(u => u.username === 'demo-user');
      const adminUser = users.find(u => u.username === 'admin-user');
      
      expect(demoUser).toBeDefined();
      expect(adminUser).toBeDefined();
      expect(demoUser?.roles).toContain('user');
      expect(adminUser?.roles).toContain('admin');
    });

    it('should throw error when generating token without JWT secret', () => {
      const noSecretConfig: AuthConfig = {
        enabled: true,
        jwtSecret: '',
        providers: ['jwt']
      };
      const provider = new AuthProvider(noSecretConfig);
      const user: User = {
        id: 'test',
        username: 'test',
        email: 'test@example.com',
        roles: [],
        permissions: []
      };

      expect(() => provider.generateToken(user)).toThrow('JWT secret not configured');
    });
  });

  describe('JWT Authentication', () => {
    it('should authenticate with valid JWT token', async () => {
      const user: User = {
        id: 'test-user',
        username: 'test-user',
        email: 'test@example.com',
        roles: ['user'],
        permissions: ['read']
      };

      const token = authProvider.generateToken(user);
      
      const mockRequest = {
        headers: {
          authorization: `Bearer ${token}`
        }
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user?.id).toBe(user.id);
      expect(result.user?.username).toBe(user.username);
    });

    it('should fail authentication without Bearer token', async () => {
      const mockRequest = {
        headers: {}
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(false);
      expect(result.message).toContain('No valid authentication found');
    });

    it('should fail authentication with invalid token', async () => {
      const mockRequest = {
        headers: {
          authorization: 'Bearer invalid-token'
        }
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(false);
    });

    it('should fail authentication when JWT secret is not configured', async () => {
      const noSecretConfig: AuthConfig = {
        enabled: true,
        jwtSecret: '',
        providers: ['jwt']
      };
      const provider = new AuthProvider(noSecretConfig);

      const mockRequest = {
        headers: {
          authorization: 'Bearer some-token'
        }
        } as unknown as Request;

      const result = await provider.authenticate(mockRequest);
      
      expect(result.success).toBe(false);
    });
  });

  describe('Token Generation and Verification', () => {
    it('should generate valid JWT token', () => {
      const user: User = {
        id: 'test-user',
        username: 'test-user',
        email: 'test@example.com',
        roles: ['user'],
        permissions: ['read']
      };

      const token = authProvider.generateToken(user);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    });

    it('should verify valid token', () => {
      const user: User = {
        id: 'test-user',
        username: 'test-user',
        email: 'test@example.com',
        roles: ['user', 'admin'],
        permissions: ['read', 'write']
      };

      const token = authProvider.generateToken(user);
      const verifiedUser = authProvider.verifyToken(token);
      
      expect(verifiedUser).toBeDefined();
      expect(verifiedUser?.id).toBe(user.id);
      expect(verifiedUser?.username).toBe(user.username);
      expect(verifiedUser?.email).toBe(user.email);
      expect(verifiedUser?.roles).toEqual(user.roles);
      expect(verifiedUser?.permissions).toEqual(user.permissions);
    });

    it('should return null for invalid token', () => {
      const verifiedUser = authProvider.verifyToken('invalid-token');
      
      expect(verifiedUser).toBeNull();
    });

    it('should return null when JWT secret is not configured', () => {
      const noSecretConfig: AuthConfig = {
        enabled: true,
        jwtSecret: '',
        providers: ['jwt']
      };
      const provider = new AuthProvider(noSecretConfig);

      const verifiedUser = provider.verifyToken('some-token');
      
      expect(verifiedUser).toBeNull();
    });

    it('should use custom JWT expiry', () => {
      const customConfig: AuthConfig = {
        enabled: true,
        jwtSecret: 'test-secret',
        providers: ['jwt'],
        jwtExpiry: '1h'
      };
      const provider = new AuthProvider(customConfig);

      const user: User = {
        id: 'test',
        username: 'test',
        email: 'test@example.com',
        roles: [],
        permissions: []
      };

      const token = provider.generateToken(user);
      expect(token).toBeDefined();
    });
  });

  describe('API Key Authentication', () => {
    it('should authenticate with valid API key', async () => {
      const mockRequest = {
        headers: {
          'x-api-key': 'demo-api-key'
        }
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user?.username).toBe('demo-user');
    });

    it('should authenticate with admin API key', async () => {
      const mockRequest = {
        headers: {
          'x-api-key': 'admin-api-key'
        }
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user?.username).toBe('admin-user');
      expect(result.user?.roles).toContain('admin');
    });

    it('should fail authentication with invalid API key', async () => {
      const mockRequest = {
        headers: {
          'x-api-key': 'invalid-api-key'
        }
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(false);
    });

    it('should fail authentication without API key', async () => {
      const mockRequest = {
        headers: {}
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(false);
    });
  });

  describe('Session Authentication', () => {
    it('should authenticate with valid session', async () => {
      const user: User = {
        id: 'test-user',
        username: 'test-user',
        email: 'test@example.com',
        roles: ['user'],
        permissions: ['read']
      };

      const sessionId = authProvider.createSession(user);
      
      const mockRequest = {
        headers: {
          'x-session-id': sessionId
        }
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user?.id).toBe(user.id);
    });

    it('should fail authentication with invalid session', async () => {
      const mockRequest = {
        headers: {
          'x-session-id': 'invalid-session-id'
        }
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(false);
    });

    it('should fail authentication without session ID', async () => {
      const mockRequest = {
        headers: {}
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(false);
    });

    it('should handle expired session', async () => {
      const shortExpiryConfig: AuthConfig = {
        enabled: true,
        jwtSecret: 'test-secret',
        providers: ['session'],
        sessionExpiry: 1 // 1ms - very short expiry
      };
      const provider = new AuthProvider(shortExpiryConfig);

      const user: User = {
        id: 'test',
        username: 'test',
        email: 'test@example.com',
        roles: [],
        permissions: []
      };

      const sessionId = provider.createSession(user);
      
      // Wait for session to expire
      await new Promise(resolve => setTimeout(resolve, 10));

      const mockRequest = {
        headers: {
          'x-session-id': sessionId
        }
        } as unknown as Request;

      const result = await provider.authenticate(mockRequest);
      
      // When session expires, authenticate tries all methods and returns generic failure
      expect(result.success).toBe(false);
      // The message will be "No valid authentication found" since all auth methods failed
      expect(result.message).toBeDefined();
    });
  });

  describe('Password Hashing', () => {
    it('should hash password', async () => {
      const password = 'test-password';
      const hash = await authProvider.hashPassword(password);
      
      expect(hash).toBeDefined();
      expect(typeof hash).toBe('string');
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);
    });

    it('should compare password correctly', async () => {
      const password = 'test-password';
      const hash = await authProvider.hashPassword(password);
      
      const isValid = await authProvider.comparePassword(password, hash);
      
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const password = 'test-password';
      const hash = await authProvider.hashPassword(password);
      
      const isValid = await authProvider.comparePassword('wrong-password', hash);
      
      expect(isValid).toBe(false);
    });

    it('should generate different hashes for same password', async () => {
      const password = 'test-password';
      const hash1 = await authProvider.hashPassword(password);
      const hash2 = await authProvider.hashPassword(password);
      
      // bcrypt generates different hashes each time (salt)
      expect(hash1).not.toBe(hash2);
      
      // But both should verify correctly
      const isValid1 = await authProvider.comparePassword(password, hash1);
      const isValid2 = await authProvider.comparePassword(password, hash2);
      
      expect(isValid1).toBe(true);
      expect(isValid2).toBe(true);
    });
  });

  describe('User Login', () => {
    it('should login with correct credentials', async () => {
      const result = await authProvider.login('demo-user', 'password');
      
      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.token).toBeDefined();
      expect(result.user?.username).toBe('demo-user');
      expect(result.message).toBe('Login successful');
    });

    it('should login admin user with correct credentials', async () => {
      const result = await authProvider.login('admin-user', 'password');
      
      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user?.username).toBe('admin-user');
      expect(result.user?.roles).toContain('admin');
    });

    it('should fail login with incorrect password', async () => {
      const result = await authProvider.login('demo-user', 'wrong-password');
      
      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid credentials');
      expect(result.user).toBeUndefined();
      expect(result.token).toBeUndefined();
    });

    it('should fail login with non-existent user', async () => {
      const result = await authProvider.login('non-existent-user', 'password');
      
      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid credentials');
    });
  });

  describe('User Management', () => {
    it('should get user by ID', () => {
      const user = authProvider.getUserById('demo-user');
      
      expect(user).toBeDefined();
      expect(user?.id).toBe('demo-user');
      expect(user?.username).toBe('demo-user');
    });

    it('should return null for non-existent user ID', () => {
      const user = authProvider.getUserById('non-existent-id');
      
      expect(user).toBeNull();
    });

    it('should get all users', () => {
      const users = authProvider.getAllUsers();
      
      expect(users).toBeDefined();
      expect(Array.isArray(users)).toBe(true);
      expect(users.length).toBeGreaterThanOrEqual(2);
    });

    it('should create new user', async () => {
      const userData = {
        username: 'new-user',
        email: 'new@example.com',
        roles: ['user'],
        permissions: ['read']
      };

      const user = await authProvider.createUser(userData);
      
      expect(user).toBeDefined();
      expect(user.id).toBeDefined();
      expect(user.username).toBe(userData.username);
      expect(user.email).toBe(userData.email);
      expect(user.roles).toEqual(userData.roles);
      expect(user.permissions).toEqual(userData.permissions);
    });

    it('should create user with unique ID', async () => {
      const userData = {
        username: 'unique-user',
        email: 'unique@example.com',
        roles: [],
        permissions: []
      };

      const user1 = await authProvider.createUser(userData);
      const user2 = await authProvider.createUser(userData);
      
      expect(user1.id).not.toBe(user2.id);
    });
  });

  describe('Session Management', () => {
    it('should create session', () => {
      const user: User = {
        id: 'test-user',
        username: 'test-user',
        email: 'test@example.com',
        roles: ['user'],
        permissions: ['read']
      };

      const sessionId = authProvider.createSession(user);
      
      expect(sessionId).toBeDefined();
      expect(typeof sessionId).toBe('string');
      expect(sessionId.length).toBeGreaterThan(0);
    });

    it('should create unique session IDs', () => {
      const user: User = {
        id: 'test',
        username: 'test',
        email: 'test@example.com',
        roles: [],
        permissions: []
      };

      const sessionId1 = authProvider.createSession(user);
      const sessionId2 = authProvider.createSession(user);
      
      expect(sessionId1).not.toBe(sessionId2);
    });

    it('should destroy session', async () => {
      const user: User = {
        id: 'test',
        username: 'test',
        email: 'test@example.com',
        roles: [],
        permissions: []
      };

      const sessionId = authProvider.createSession(user);
      
      // Verify session exists
      const mockRequest = {
        headers: {
          'x-session-id': sessionId
        }
        } as unknown as Request;

      const resultBefore = await authProvider.authenticate(mockRequest);
      expect(resultBefore.success).toBe(true);

      // Destroy session
      authProvider.destroySession(sessionId);

      // Verify session no longer works
      const resultAfter = await authProvider.authenticate(mockRequest);
      expect(resultAfter.success).toBe(false);
    });

    it('should use custom session expiry', () => {
      const customConfig: AuthConfig = {
        enabled: true,
        jwtSecret: 'test-secret',
        providers: ['session'],
        sessionExpiry: 60 * 60 * 1000 // 1 hour
      };
      const provider = new AuthProvider(customConfig);

      const user: User = {
        id: 'test',
        username: 'test',
        email: 'test@example.com',
        roles: [],
        permissions: []
      };

      const sessionId = provider.createSession(user);
      expect(sessionId).toBeDefined();
    });
  });

  describe('Authentication Priority', () => {
    it('should try JWT first, then API key, then session', async () => {
      const user: User = {
        id: 'test-user',
        username: 'test-user',
        email: 'test@example.com',
        roles: ['user'],
        permissions: ['read']
      };

      const token = authProvider.generateToken(user);
      const sessionId = authProvider.createSession(user);

      // Request with all three auth methods - JWT should win
      const mockRequest = {
        headers: {
          authorization: `Bearer ${token}`,
          'x-api-key': 'demo-api-key',
          'x-session-id': sessionId
        }
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(true);
      expect(result.user?.id).toBe(user.id);
    });

    it('should fall back to API key if JWT fails', async () => {
      const mockRequest = {
        headers: {
          authorization: 'Bearer invalid-token',
          'x-api-key': 'demo-api-key'
        }
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(true);
      expect(result.user?.username).toBe('demo-user');
    });

    it('should fall back to session if JWT and API key fail', async () => {
      const user: User = {
        id: 'test',
        username: 'test',
        email: 'test@example.com',
        roles: [],
        permissions: []
      };

      const sessionId = authProvider.createSession(user);

      const mockRequest = {
        headers: {
          authorization: 'Bearer invalid-token',
          'x-api-key': 'invalid-key',
          'x-session-id': sessionId
        }
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      expect(result.success).toBe(true);
      expect(result.user?.id).toBe(user.id);
    });
  });

  describe('Error Handling', () => {
    it('should handle authentication errors gracefully', async () => {
      // Create a provider that might throw errors
      const mockRequest = {
        headers: {}
        } as unknown as Request;

      const result = await authProvider.authenticate(mockRequest);
      
      // Should return error result, not throw
      expect(result.success).toBe(false);
      expect(result.message).toBeDefined();
    });

    it('should return null for verifyToken on error', () => {
      // Invalid token format
      const result = authProvider.verifyToken('not.a.valid.jwt.token');
      
      expect(result).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty user roles and permissions', () => {
      const user: User = {
        id: 'test',
        username: 'test',
        email: 'test@example.com',
        roles: [],
        permissions: []
      };

      const token = authProvider.generateToken(user);
      const verifiedUser = authProvider.verifyToken(token);
      
      expect(verifiedUser).toBeDefined();
      expect(verifiedUser?.roles).toEqual([]);
      expect(verifiedUser?.permissions).toEqual([]);
    });

    it('should handle user with metadata', async () => {
      const userData = {
        username: 'meta-user',
        email: 'meta@example.com',
        roles: ['user'],
        permissions: ['read'],
        metadata: {
          department: 'IT',
          location: 'HQ'
        }
      };

      const user = await authProvider.createUser(userData);
      
      expect(user.metadata).toBeDefined();
      expect(user.metadata?.department).toBe('IT');
      expect(user.metadata?.location).toBe('HQ');
    });

    it('should handle multiple sessions for same user', async () => {
      const user: User = {
        id: 'test',
        username: 'test',
        email: 'test@example.com',
        roles: [],
        permissions: []
      };

      const sessionId1 = authProvider.createSession(user);
      const sessionId2 = authProvider.createSession(user);
      
      expect(sessionId1).not.toBe(sessionId2);
      
      // Both sessions should work
      const mockRequest1 = {
        headers: {
          'x-session-id': sessionId1
        }
        } as unknown as Request;

      const mockRequest2 = {
        headers: {
          'x-session-id': sessionId2
        }
        } as unknown as Request;

      const [result1, result2] = await Promise.all([
        authProvider.authenticate(mockRequest1),
        authProvider.authenticate(mockRequest2)
      ]);
      
      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
    });
  });
});

