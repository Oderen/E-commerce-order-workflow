import { AppDataSource } from "../../database/data-source.js";
import { EntityNotFoundError } from "../../common/errors/entity-not-found-error.js";
import { Product } from "../../database/entities/product.entity.js";
import { customerComplexQueryRepository } from "../customers/customers.repository.js";
import { formatToProductDto } from "./helpers/to-product-dto.helper.js";
import type { ListProductsInput } from "./types/list-products-input.type.js";
import type { ListProductsResult } from "./types/list-products-result.type.js";

export class ProductsService {
  async listProducts(input: ListProductsInput): Promise<ListProductsResult> {
    const customer = input.email
      ? await customerComplexQueryRepository.findByEmail(input.email)
      : null;

    if (input.email && !customer) {
      throw new EntityNotFoundError(`Customer with email ${input.email} not found`);
    }

    const [products, total] = await AppDataSource.manager.getRepository(Product).findAndCount({
      where: input.category ? { category: input.category } : {},
      order: { id: "ASC" },
      take: input.limit,
      skip: input.offset,
    });

    return {
      products: products.map((product) => formatToProductDto(product, customer)),
      total,
      limit: input.limit,
      offset: input.offset,
      customer: customer
        ? {
            email: customer.email,
            currency: customer.orderCurrency,
            deliveryCountry: customer.deliveryCountry,
          }
        : null,
    };
  }
}

export const productsService = new ProductsService();
