# General Order Flow

## Description

This document describes the general order flow from the beginning to the end.

For each business requirement point (7.1-7.5), there are separate notes which describe different assumptions and limitations. This document will not list them and will only include general information about the order flow.

## Flow

### 1. User enters to the main Products page

- users can browse all products;
- users can filter products by category;
- users can add a product to the shopping cart.

### 2. Shopping cart

- after adding a product to the shopping cart, users can go from the Products page to the Shopping Cart page, where they can manage quantity, apply a coupon, and check the price;
- a coupon is attached to a customer, so it can be valid only for certain users;
- a coupon is also attached to a category, so it can be valid only for certain types of categories;
- users can click on "Go to Checkout";
- in order to go to the Checkout page, the user must register with an email;
- if users do not belong to the supported countries, they won't be able to proceed further.

### 3. Checkout page

- users can see full price list;
- users can place an order;
- after placing an order, it is automatically created with a pending state.
- after placing the order, the user is redirected to the Orders -> Order details page

### 4. Order details

- users can simulate payment for each order separately;
- if payment is successful, the backend just simulates sending a confirmation email;
- if payment fails, users can retry the payment;
- when payment is successful, users can request a refund for each order separately. The refund happens immediately. When the refund is successful, the backend just simulates sending a refund email;
- when the refund is done, users cannot perform any actions with the order;

### 5. Users can review their orders in Orders page
