

export type RequestStatus = "PENDING" | "PAID" | "DECLINED" | "EXPIRED" | "CANCELLED";

export interface PaymentRequestWithUsers {
  id: string;
  senderId: string;
  recipientEmail: string;
  recipientId: string | null;
  amount: number | string;
  note: string | null;
  status: RequestStatus;
  shareableToken: string;
  createdAt: Date | string;
  expiresAt: Date | string;
  updatedAt: Date | string;
  sender: {
    id: string;
    email: string;
    name: string | null;
  };
  recipient: {
    id: string;
    email: string;
    name: string | null;
  } | null;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface RequestListResponse {
  requests: PaymentRequestWithUsers[];
}

export interface RequestFilters {
  type: "outgoing" | "incoming";
  status?: RequestStatus | "ALL";
  search?: string;
}
