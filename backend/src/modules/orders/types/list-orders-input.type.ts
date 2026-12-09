export interface ListOrdersInput {
  email: string;
  status?: string;
  paymentStatus?: string;
  limit: number;
  offset: number;
}
