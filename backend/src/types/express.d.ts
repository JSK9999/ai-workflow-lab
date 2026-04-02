import { Employee } from "../../generated/prisma";

declare global {
  namespace Express {
    interface Request {
      employee?: Pick<
        Employee,
        "id" | "email" | "name" | "department" | "employeeNumber" | "isActive" | "isAdmin"
      >;
    }
  }
}
