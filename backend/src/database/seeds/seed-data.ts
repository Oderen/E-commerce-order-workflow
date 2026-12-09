import { DeliveryCountry, OrderCurrency, ProductCategory } from "../../common/types/enums.js";

export interface CustomerFixture {
  id: string;
  name: string;
  email: string;
  deliveryCountry: DeliveryCountry;
  orderCurrency: OrderCurrency;
}

export interface ProductFixture {
  id: string;
  name: string;
  shortDescription: string;
  inStock: number;
  allowSellingWhenOutOfStock: boolean;
  category: ProductCategory | null;
  priceList: { gbpMinor: number | null; eurMinor: number | null };
}

export interface CouponFixture {
  customerId: string;
  code: string;
  expired: boolean;
  discountPercentage: number;
  category: ProductCategory | null;
}

export const customers: CustomerFixture[] = [
  {
    id: "cust-gb-1",
    name: "Alice GB",
    email: "alice@example.com",
    deliveryCountry: DeliveryCountry.GB,
    orderCurrency: OrderCurrency.GBP,
  },
  {
    id: "cust-ie-1",
    name: "Brendan IE",
    email: "brendan@example.com",
    deliveryCountry: DeliveryCountry.IE,
    orderCurrency: OrderCurrency.EUR,
  },
  {
    id: "cust-gb-2",
    name: "Chloe GB",
    email: "chloe@example.com",
    deliveryCountry: DeliveryCountry.GB,
    orderCurrency: OrderCurrency.GBP,
  },
  {
    id: "cust-gb-3",
    name: "Diego GB/EUR",
    email: "diego@example.com",
    deliveryCountry: DeliveryCountry.GB,
    orderCurrency: OrderCurrency.EUR,
  },
];

export const products: ProductFixture[] = [
  {
    id: "prod-sofa",
    name: "Sofa",
    shortDescription: "Three-seat sofa",
    inStock: 10,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.FURNITURE,
    priceList: { gbpMinor: 120000, eurMinor: 140000 },
  },
  {
    id: "prod-lamp",
    name: "Lamp",
    shortDescription: "Floor lamp",
    inStock: 3,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.FURNITURE,
    priceList: { gbpMinor: 4500, eurMinor: 5200 },
  },
  {
    id: "prod-headphones",
    name: "Headphones",
    shortDescription: "Wireless over-ear headphones",
    inStock: 25,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.ELECTRONICS,
    priceList: { gbpMinor: 8999, eurMinor: 10499 },
  },
  {
    id: "prod-tv",
    name: "Television",
    shortDescription: "55-inch smart TV",
    inStock: 0,
    allowSellingWhenOutOfStock: true,
    category: ProductCategory.ELECTRONICS,
    priceList: { gbpMinor: 79900, eurMinor: 92900 },
  },
  {
    id: "prod-console",
    name: "Games Console",
    shortDescription: "Latest-gen games console",
    inStock: 0,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.ELECTRONICS,
    priceList: { gbpMinor: 44900, eurMinor: 51900 },
  },
  {
    id: "prod-rug",
    name: "Rug",
    shortDescription: "Wool area rug",
    inStock: 5,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.FURNITURE,
    priceList: { gbpMinor: 7500, eurMinor: null },
  },
  {
    id: "prod-mug",
    name: "Mug",
    shortDescription: "Ceramic mug",
    inStock: 100,
    allowSellingWhenOutOfStock: false,
    category: null,
    priceList: { gbpMinor: 599, eurMinor: 699 },
  },
  {
    id: "prod-cable",
    name: "Cable",
    shortDescription: "USB-C cable",
    inStock: 50,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.ELECTRONICS,
    priceList: { gbpMinor: 333, eurMinor: 399 },
  },
];

export const coupons: CouponFixture[] = [
  {
    customerId: "cust-gb-1",
    code: "GB-WELCOME10",
    expired: false,
    discountPercentage: 10,
    category: null,
  },
  {
    customerId: "cust-gb-1",
    code: "GB-SOFA20",
    expired: false,
    discountPercentage: 20,
    category: ProductCategory.FURNITURE,
  },
  {
    customerId: "cust-gb-1",
    code: "GB-OLD50",
    expired: true,
    discountPercentage: 50,
    category: null,
  },
  {
    customerId: "cust-ie-1",
    code: "IE-TECH15",
    expired: false,
    discountPercentage: 15,
    category: ProductCategory.ELECTRONICS,
  },
];
