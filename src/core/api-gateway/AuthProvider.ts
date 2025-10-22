/**
 * Authentication Provider
 * 
 * Handles authentication for the API Gateway including JWT, session-based,
 * and API key authentication.
 */

import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export interface AuthConfig {
  enabled: boolean;
  jwtSecret?: string;
  sessionSecret?: string;
  providers: string[];
  jwtExpiry?: string;
  sessionExpiry?: number;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  message?: string;
  token?: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
  metadata?: Record<string, any>;
}

export interface AuthProvider {
  authenticate(req: Request): Promise<AuthResult>;
  generateToken(user: User): string;
  verifyToken(token: string): User | null;
  hashPassword(password: string): Promise<string>;
  comparePassword(password: string, hash: string): Promise<boolean>;
}

export class AuthProvider implements AuthProvider {
  private config: AuthConfig;
  private users: Map<string, User> = new Map();
  private sessions: Map<string, { user: User; expires: number }> = new Map();

  constructor(config: AuthConfig) {
    this.config = config;
    this.initializeDefaultUsers();
  }

  /**
   * Authenticate a request
   */
  async authenticate(req: Request): Promise<AuthResult> {
    try {
      // Try JWT authentication first
      const jwtResult = await this.authenticateJWT(req);
      if (jwtResult.success) {
        return jwtResult;
      }

      // Try API key authentication
      const apiKeyResult = await this.authenticateApiKey(req);
      if (apiKeyResult.success) {
        return apiKeyResult;
      }

      // Try session authentication
      const sessionResult = await this.authenticateSession(req);
      if (sessionResult.success) {
        return sessionResult;
      }

      return {
        success: false,
        message: 'No valid authentication found'
      };
    } catch (error) {
      console.error('Authentication error:', error);
      return {
        success: false,
        message: 'Authentication failed'
      };
    }
  }

  /**
   * Authenticate using JWT token
   */
  private async authenticateJWT(req: Request): Promise<AuthResult> {
    if (!this.config.jwtSecret) {
      return { success: false, message: 'JWT not configured' };
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { success: false, message: 'No Bearer token provided' };
    }

    const token = authHeader.substring(7);
    const user = this.verifyToken(token);
    
    if (!user) {
      return { success: false, message: 'Invalid token' };
    }

    return { success: true, user };
  }

  /**
   * Authenticate using API key
   */
  private async authenticateApiKey(req: Request): Promise<AuthResult> {
    const apiKey = req.headers['x-api-key'] as string;
    if (!apiKey) {
      return { success: false, message: 'No API key provided' };
    }

    // In a real implementation, you'd check against a database
    // For now, we'll use a simple in-memory check
    const user = this.findUserByApiKey(apiKey);
    if (!user) {
      return { success: false, message: 'Invalid API key' };
    }

    return { success: true, user };
  }

  /**
   * Authenticate using session
   */
  private async authenticateSession(req: Request): Promise<AuthResult> {
    const sessionId = req.headers['x-session-id'] as string;
    if (!sessionId) {
      return { success: false, message: 'No session ID provided' };
    }

    const session = this.sessions.get(sessionId);
    if (!session || session.expires < Date.now()) {
      this.sessions.delete(sessionId);
      return { success: false, message: 'Invalid or expired session' };
    }

    return { success: true, user: session.user };
  }

  /**
   * Generate JWT token for user
   */
  generateToken(user: User): string {
    if (!this.config.jwtSecret) {
      throw new Error('JWT secret not configured');
    }

    return jwt.sign(
      {
        id: user.id,
        username: user.username,
        email: user.email,
        roles: user.roles,
        permissions: user.permissions
      },
      this.config.jwtSecret,
      { expiresIn: this.config.jwtExpiry || '24h' }
    );
  }

  /**
   * Verify JWT token
   */
  verifyToken(token: string): User | null {
    if (!this.config.jwtSecret) {
      return null;
    }

    try {
      const decoded = jwt.verify(token, this.config.jwtSecret) as any;
      return {
        id: decoded.id,
        username: decoded.username,
        email: decoded.email,
        roles: decoded.roles || [],
        permissions: decoded.permissions || []
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Hash password
   */
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }

  /**
   * Compare password with hash
   */
  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Create session for user
   */
  createSession(user: User): string {
    const sessionId = this.generateSessionId();
    const expires = Date.now() + (this.config.sessionExpiry || 24 * 60 * 60 * 1000);
    
    this.sessions.set(sessionId, { user, expires });
    return sessionId;
  }

  /**
   * Destroy session
   */
  destroySession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  /**
   * Login user with username/password
   */
  async login(username: string, password: string): Promise<AuthResult> {
    const user = this.findUserByUsername(username);
    if (!user) {
      return { success: false, message: 'Invalid credentials' };
    }

    // In a real implementation, you'd check the password hash
    // For now, we'll use a simple check
    if (password !== 'password') { // Default password for demo
      return { success: false, message: 'Invalid credentials' };
    }

    const token = this.generateToken(user);
    const sessionId = this.createSession(user);

    return {
      success: true,
      user,
      token,
      message: 'Login successful'
    };
  }

  /**
   * Find user by username
   */
  private findUserByUsername(username: string): User | null {
    for (const user of this.users.values()) {
      if (user.username === username) {
        return user;
      }
    }
    return null;
  }

  /**
   * Find user by API key
   */
  private findUserByApiKey(apiKey: string): User | null {
    // In a real implementation, you'd check against a database
    // For now, we'll use a simple mapping
    const apiKeyMap: Record<string, string> = {
      'demo-api-key': 'demo-user',
      'admin-api-key': 'admin-user'
    };

    const username = apiKeyMap[apiKey];
    if (!username) {
      return null;
    }

    return this.findUserByUsername(username);
  }

  /**
   * Generate session ID
   */
  private generateSessionId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  /**
   * Initialize default users for demo
   */
  private initializeDefaultUsers(): void {
    const defaultUsers: User[] = [
      {
        id: 'demo-user',
        username: 'demo-user',
        email: 'demo@example.com',
        roles: ['user'],
        permissions: ['read', 'write']
      },
      {
        id: 'admin-user',
        username: 'admin-user',
        email: 'admin@example.com',
        roles: ['admin', 'user'],
        permissions: ['read', 'write', 'admin', 'delete']
      }
    ];

    for (const user of defaultUsers) {
      this.users.set(user.id, user);
    }
  }

  /**
   * Get user by ID
   */
  getUserById(id: string): User | null {
    return this.users.get(id) || null;
  }

  /**
   * Get all users
   */
  getAllUsers(): User[] {
    return Array.from(this.users.values());
  }

  /**
   * Create new user
   */
  async createUser(userData: Omit<User, 'id'>): Promise<User> {
    const id = this.generateUserId();
    const user: User = {
      id,
      ...userData
    };

    this.users.set(id, user);
    return user;
  }

  /**
   * Generate user ID
   */
  private generateUserId(): string {
    return 'user-' + Math.random().toString(36).substring(2) + Date.now().toString(36);
  }
}
