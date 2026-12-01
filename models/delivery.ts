/** delivery-service (delivery-service-rs) DTOs, `/delivery/v3/api-docs`. */
export type DeliveryStatus =
  | 'BOOKED'
  | 'PACKED'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'FAILED_ATTEMPT'
  | 'RETURNING'
  | 'DELIVERED'
  | 'RETURNED'
  | 'CANCELLED';

export type AttemptOutcome = 'DELIVER' | 'FAIL';

export interface DeliveryEventDto {
  status: DeliveryStatus;
  location: string;
  description: string;
  actor: 'courier' | 'shop' | 'tester';
  occurredAt: string;
}

export interface DeliveryDto {
  id: number;
  /** Absent in public tracking. */
  orderId?: number;
  /** Absent in public tracking. */
  username?: string;
  trackingCode: string;
  status: DeliveryStatus;
  attempts: number;
  maxAttempts: number;
  /** Absent in public tracking; null when the backend could not tell. */
  destination?: { city: string | null; zipCode: string | null; country: string | null } | null;
  paused: boolean;
  scripted: AttemptOutcome[];
  discrepancy: boolean;
  nextStepAt: string | null;
  estimatedDelivery: string | null;
  createdAt: string;
  updatedAt: string;
  events: DeliveryEventDto[];
}

/** delivery-service's page shape (not Spring's PageDto). */
export interface DeliveryPageDto {
  content: DeliveryDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
