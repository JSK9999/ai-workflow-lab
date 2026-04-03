export interface Employee {
  id: string;
  email: string;
  name: string;
  department: string;
  employeeNumber: string;
  isActive: boolean;
  isAdmin: boolean;
}

export interface Resort {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  location: string | null;
  locationUrl: string | null;
  attractions: string | null;
  attractionImage: string | null;
  cancellationDays: number;
}

export interface RoomAllocation {
  id: string;
  resortId: string;
  checkInDate: string;
  checkOutDate: string;
  roomType: string;
  pricePerNight: number;
  status: "AVAILABLE" | "RESERVED" | "CANCELLED" | "COMPLETED";
  resort?: Resort;
}

export interface Reservation {
  id: string;
  employeeId: string;
  allocationId: string;
  secondChoiceId: string | null;
  status: "PENDING" | "WON" | "LOST" | "CANCELLED";
  appliedAt: string;
  allocation?: RoomAllocation;
}

export interface LotteryResult {
  id: string;
  allocationId: string;
  winnerId: string;
  priorityReason: string;
  decidedAt: string;
  winner?: Pick<Employee, "id" | "name" | "email">;
  allocation?: RoomAllocation;
}

export interface Settlement {
  usageId: string;
  employeeName: string;
  employeeNumber: string;
  department: string;
  resortName: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  subsidyAmount: number;
}
