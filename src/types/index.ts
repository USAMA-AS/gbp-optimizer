export interface ApiResponse<T> {
  data: T;
  meta?: { total: number; page: number; limit: number; totalPages: number };
}

export interface ApiError {
  error: { code: string; message: string };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}
