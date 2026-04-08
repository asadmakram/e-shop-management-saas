export type UserRole = 'admin' | 'pos_user' | 'user';
export type ProductUnitType = 'LITERS' | 'GRAMS' | 'QUANTITY';
export type ShiftStatus = 'OPEN' | 'CLOSED';
export interface AuthPayload {
    userId: string;
    tenantId: string;
    role: UserRole;
}
