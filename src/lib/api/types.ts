import type { paths } from '@/types/api';

export type ApiPaths = paths;

export interface ApiSuccessResponse<TData> {
  success: true;
  message?: string;
  data: TData;
}

export interface ApiPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
