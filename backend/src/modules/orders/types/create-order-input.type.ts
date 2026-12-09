export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderInput {
  email: string;
  items: CreateOrderItemInput[];
  couponCode?: string;
}
