export interface BaseResponse {
  success: boolean;
  message?: string;
}

export interface ApiEnvelope<T> {
  status: number;
  message: string;
  data: T | null;
}
