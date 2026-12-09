import type { EntityManager } from "typeorm";

import { AppDataSource } from "../../database/data-source.js";
import { Customer } from "../../database/entities/customer.entity.js";

export class CustomerComplexQueryRepository {
  findByEmail(email: string, manager?: EntityManager): Promise<Customer | null> {
    const repository = (manager ?? AppDataSource.manager).getRepository(Customer);

    return repository
      .createQueryBuilder("customer")
      .where("lower(customer.email) = lower(:email)", { email })
      .getOne();
  }
}

export const customerComplexQueryRepository = new CustomerComplexQueryRepository();
