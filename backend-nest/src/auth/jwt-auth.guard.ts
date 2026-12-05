// src/auth/jwt-auth.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as jwt from "jsonwebtoken";
import { Request } from "express";

export interface JwtUserPayload {
  sub: number;
  email: string;
  role: string;
  fullName?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtUserPayload;
}

function isJwtUserPayload(value: unknown): value is JwtUserPayload {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.sub === "number" &&
    typeof candidate.email === "string" &&
    typeof candidate.role === "string"
  );
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(@Inject(ConfigService) private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new UnauthorizedException("Missing or invalid Authorization header.");
    }

    const token = authHeader.slice("Bearer ".length).trim();
    const secret = this.configService.get<string>("JWT_SECRETKEY");

    if (!secret) {
      throw new UnauthorizedException("JWT_SECRETKEY is not configured.");
    }

    try {
      const decoded: unknown = jwt.verify(token, secret);
      if (!isJwtUserPayload(decoded)) {
        throw new UnauthorizedException("Invalid token payload.");
      }
      request.user = decoded;
      return true;
    } catch (err) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      throw new UnauthorizedException("Invalid or expired token.");
    }
  }
}