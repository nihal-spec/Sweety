declare global {
  namespace Express {
    interface AuthenticatedUser {
      id: number;
      name: string;
      email: string;
      createdAt: Date;
    }

    interface Request {
      user?: AuthenticatedUser;
      validatedQuery?: unknown;
      validatedParams?: unknown;
    }
  }
}

export {};
