# User Service

**Port:** 4001
**Database:** MongoDB (`userdb`)
**Key Technologies:** Express, Mongoose, JSON Web Tokens (JWT), Bcrypt.js

## Core Responsibilities
The User Service is the source of truth for identity. It handles user registration, login, profile management, and role-based access control (RBAC). 

## 1. Database Model (`User.js`)
The MongoDB schema defines fields like `name`, `email`, `password`, and `role`. 
- **Roles:** Users can be a `customer`, `agent`, or `admin`.
- **Security Middleware (`pre('save')`):** Before a user is saved to the database, Mongoose intercepts the save operation and uses `bcrypt.hash()` to encrypt the password. Passwords are *never* stored in plain text.
- **Serialization:** The schema includes a `toJSON` method that strips the password out before the user object is returned in an API response.

## 2. Authentication Route (`auth.routes.js`)
- **Registration**: Accepts user details, hashes the password, and saves the user.
- **Login**: 
  - Finds the user by email.
  - Uses `bcrypt.compare()` to check if the provided password matches the hashed password in the DB.
  - If successful, it calls `jwt.sign()` to generate a token containing the user's `id`, `role`, `name`, and `email`.

## 3. Authorization Middleware (`auth.middleware.js`)
Even though the API Gateway handles initial token validation, individual microservices also have their own auth middleware.
- **`authenticate`**: Looks for the `x-user-id` headers passed down by the API Gateway. If the request bypassed the gateway (like during local dev testing), it acts as a fallback and decodes the JWT directly.
- **`authorize(...roles)`**: This is a higher-order function used to protect specific routes. For example, `authorize('admin')` ensures that only users with the admin role can access the `/api/users` (list all users) route.
