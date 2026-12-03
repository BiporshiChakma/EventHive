
import type { Role } from "./index.js";
import type { JwtPayload } from "jsonwebtoken";

declare global {
  namespace Express {
    interface Request {
      User?: JwtPayload & {
        id: number;
        email: string;
        role: Role;
      };
    }
  }
}

export {};
