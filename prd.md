# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# Digital Inventory and Sales Management System

**Project Type:** Responsive Web Application  
**Academic Year:** 2026–27  
**Department:** Computer Science and Engineering  
**Development Tools:** Google Stitch + Antigravity  
**Project Name:** Digital Inventory and Sales Management System

---

# 1. PROJECT OVERVIEW

Build a complete, professional, responsive web application called **Digital Inventory and Sales Management System**.

The application is designed for small and medium-sized retail shops, grocery stores, stationery shops, pharmacies, electronics shops and other local businesses.

The main purpose is to manage:
- Products and categories.
- Inventory and stock quantities.
- Sales and billing.
- Suppliers and purchases.
- Expiry tracking.
- Low-stock notifications.
- Automatic reorder suggestions.
- Business reports and analytics.
- Admin and Staff accounts.

The application must provide a centralized platform where all business operations can be managed efficiently.

This must be a real working application, not just a static UI demonstration.

# 2. TECHNOLOGY STACK

Use the following recommended technologies:

**Frontend**
- React.js
- TypeScript
- Tailwind CSS
- Lucide React icons
- Recharts for analytics and charts

**Backend and Database**
- Supabase
- Supabase PostgreSQL database
- Supabase Authentication
- Row Level Security (RLS)

**Development**
- Antigravity for implementation and debugging.
- Google Stitch for UI/UX design.

Keep frontend, backend, database operations and reusable components properly organized.

# 3. UI/UX DESIGN REQUIREMENTS

Follow the Google Stitch designs provided with this project.

Do not replace the supplied designs with a generic dashboard.

**Design direction:**
- Professional SaaS dashboard.
- Modern and minimal interface.
- White and light-grey backgrounds.
- Dark navy sidebar.
- Blue primary buttons.
- Clean typography using Inter.
- Rounded cards with subtle shadows.
- Consistent spacing and alignment.
- Professional tables and charts.
- Responsive layouts.

**Color palette:**
- Primary blue: #2563EB
- Dark navy: #0F172A
- Background: #F8FAFC
- White: #FFFFFF
- Success: #16A34A
- Warning: #F59E0B
- Danger: #DC2626

The application must work on:
- Desktop computers.
- Laptops.
- Tablets.
- Mobile phones.

# 4. USER ROLES AND AUTHENTICATION

Create two user roles.

## Admin

Admin is the shop owner or manager.

Admin permissions:
- View dashboard.
- Manage products.
- Manage categories.
- Manage inventory.
- Manage sales.
- Manage billing.
- Manage suppliers.
- Record purchases.
- View alerts.
- Manage users.
- View reports.
- Configure stock and reorder levels.

## Staff

Staff is the shop employee.

Staff permissions:
- Login.
- View permitted dashboard information.
- Search products.
- View available stock.
- Create sales.
- Generate bills.
- View permitted transaction records.

Staff must not access restricted administrator functions.

Implement secure authentication and role-based access control.

# 5. APPLICATION MODULES

## MODULE 1: LOGIN AND AUTHENTICATION

Create a professional login page.

Features:
- Username/email field.
- Password field.
- Show/hide password.
- Login button.
- Form validation.
- Error messages.
- Role-based redirection.

After successful login:
- Admin goes to Admin Dashboard.
- Staff goes to Staff Dashboard.

## MODULE 2: ADMIN DASHBOARD

Create a professional dashboard.

Display summary cards:

1. Total Products.
2. Today's Sales.
3. Total Revenue.
4. Low Stock Products.
5. Out-of-Stock Products.
6. Expiring Products.

Add the following sections:

**Sales Analytics**
- Daily sales chart.
- Weekly sales chart.
- Monthly sales chart.

**Recent Transactions**
- Invoice number.
- Date.
- Customer information if collected.
- Total amount.
- Staff member.
- Payment status if tracked.

**Stock Alerts**
- Low-stock products.
- Out-of-stock products.
- Near-expiry products.
- Expired products.

**Top Selling Products**
- Product name.
- Units sold.
- Sales amount.

All dashboard information must come from the database.

## MODULE 3: PRODUCT MANAGEMENT

Create a product management page.

Features:
- Add product.
- Edit product.
- Delete product.
- View product details.
- Search products.
- Filter by category.
- Sort products.

Product information:
- Product ID.
- Product name.
- Category.
- Selling price.
- Cost price where available.
- Stock quantity.
- Minimum stock level.
- Reorder quantity.
- Expiry date where applicable.

Display products in a professional table.

Add a modal or separate form for adding and editing products.

Validate all required fields.

## MODULE 4: INVENTORY MANAGEMENT

Create an inventory management page.

Display:
- Product name.
- Category.
- Available quantity.
- Selling price.
- Minimum stock level.
- Reorder quantity.
- Expiry date.
- Stock status.

Stock status:
- In Stock.
- Low Stock.
- Out of Stock.
- Near Expiry.
- Expired.

Features:
- Search inventory.
- Filter by stock status.
- Filter by category.
- View stock history where implemented.
- Track stock changes after sales and purchases.

Stock quantities must update automatically.

## MODULE 5: SALES AND BILLING

Create a professional Point of Sale (POS) interface.

The interface should contain:

**Product Selection**
- Search products.
- Browse categories.
- Display product name.
- Display price.
- Display available quantity.
- Add products to cart.

**Shopping Cart**
- Product name.
- Quantity.
- Unit price.
- Subtotal.
- Remove product.
- Update quantity.

**Billing Calculation**
- Subtotal.
- Discount.
- Tax.
- Final total.

**Invoice Generation**

Generate a unique invoice number for every successful sale.

Invoice should contain:
- Shop name.
- Invoice number.
- Date and time.
- Product details.
- Quantity.
- Unit price.
- Subtotal.
- Discount.
- Tax.
- Grand total.

Provide:
- Save sale.
- Generate invoice.
- Print invoice.

Important business logic:

When a sale is completed successfully:
1. Save the sale record.
2. Save all sale-item records.
3. Reduce the corresponding product stock.
4. Refresh dashboard statistics.
5. Update stock alerts.

Use a database transaction or equivalent safe operation so a failed sale cannot partially update inventory.

Prevent sales exceeding available stock.

## MODULE 6: SUPPLIER MANAGEMENT

Create a supplier management page.

Features:
- Add supplier.
- Edit supplier.
- Delete supplier where permitted.
- Search suppliers.
- View supplier details.

Supplier fields:
- Supplier ID.
- Supplier name.
- Phone number.
- Address.

Display supplier information in a clean table.

## MODULE 7: PURCHASE MANAGEMENT

Create a purchase management page.

Features:
- Select supplier.
- Select products.
- Enter purchase quantity.
- Enter cost price.
- Enter purchase date.
- Enter applicable expiry date.
- Calculate total purchase cost.
- Save purchase.

Purchase records must contain:
- Purchase ID.
- Supplier.
- Purchase date.
- Purchased products.
- Quantity.
- Cost price.
- Total cost.

Important business logic:

After a successful purchase:
1. Save purchase information.
2. Save purchase-item records.
3. Increase the corresponding inventory quantity.
4. Update dashboard statistics.
5. Refresh stock alerts.

## MODULE 8: ALERTS AND NOTIFICATIONS

Create a dedicated alerts page.

Alert types:

**Low Stock Alert**
Show products whose stock is at or below their minimum stock level.

**Out of Stock Alert**
Show products with zero available stock.

**Near Expiry Alert**
Show products approaching their expiry date.

**Expired Product Alert**
Show products whose expiry date has passed.

Provide:
- Alert type.
- Product name.
- Current quantity.
- Expiry date where applicable.
- Recommended action.

## MODULE 9: AUTOMATIC REORDER SUGGESTIONS

Create a reorder suggestion feature.

When product stock reaches its configured minimum stock level:

- Identify the product.
- Display current stock.
- Display minimum stock level.
- Display configured reorder quantity.
- Show recent sales information where available.
- Suggest a reorder quantity.

The administrator should be able to review suggestions and proceed to purchase entry.

Do not automatically place supplier orders.

## MODULE 10: REPORTS AND ANALYTICS

Create a professional reports page.

Include:

**Sales Reports**
- Daily sales.
- Weekly sales.
- Monthly sales.
- Total revenue.
- Number of transactions.

**Inventory Reports**
- Current stock.
- Low-stock products.
- Out-of-stock products.
- Stock value where cost data is available.

**Product Performance**
- Fast-moving products.
- Slow-moving products.
- Best-selling products.

**Expiry Reports**
- Near-expiry products.
- Expired products.

**Profit Estimates**
- Sales amount.
- Available purchase cost information.
- Estimated gross profit.

Provide date filters and suitable charts.

Only display information permitted by the user's role.

## MODULE 11: USER MANAGEMENT

Admin can:
- Add staff accounts.
- View registered users.
- Edit permitted user information.
- Assign roles.
- Disable accounts where supported.

Roles:
- Admin.
- Staff.

Protect administrator functions from unauthorized access.

# 6. DATABASE DESIGN

Create the database according to the project's ER diagram.

Use these main tables:

## USER
- user_id (Primary Key)
- name
- username
- password_hash
- role

## CATEGORY
- category_id (Primary Key)
- category_name

## PRODUCT
- product_id (Primary Key)
- category_id (Foreign Key)
- product_name
- price
- stock_qty
- min_stock_level
- expiry_date
- reorder_qty

Additional cost information may be included where required for profit estimates.

## SALE
- sale_id (Primary Key)
- user_id (Foreign Key)
- bill_number
- sale_date
- discount
- tax
- total_amount

## SALE_ITEM
- sale_item_id (Primary Key)
- sale_id (Foreign Key)
- product_id (Foreign Key)
- quantity
- unit_price

## SUPPLIER
- supplier_id (Primary Key)
- supplier_name
- phone
- address

## PURCHASE
- purchase_id (Primary Key)
- supplier_id (Foreign Key)
- purchase_date
- total_cost

## PURCHASE_ITEM
- purchase_item_id (Primary Key)
- purchase_id (Foreign Key)
- product_id (Foreign Key)
- quantity
- cost_price
- expiry_date

Maintain all primary key and foreign key relationships.

Use secure password hashing through Supabase Authentication. Never store plain-text passwords.

Use database constraints and safe operations to maintain stock accuracy.

Important: Design the expiry tracking so that different purchase batches can retain their own expiry dates if necessary. Preserve the product-level expiry information described in the project synopsis.

# 7. MAIN DATABASE RELATIONSHIPS

Implement the following relationships:

1. USER to SALE: One-to-Many.
2. SALE to SALE_ITEM: One-to-Many.
3. PRODUCT to SALE_ITEM: One-to-Many.
4. CATEGORY to PRODUCT: One-to-Many.
5. SUPPLIER to PURCHASE: One-to-Many.
6. PURCHASE to PURCHASE_ITEM: One-to-Many.
7. PRODUCT to PURCHASE_ITEM: One-to-Many.

Follow the project's ER diagram.

# 8. APPLICATION NAVIGATION

Create a sidebar with the following navigation:

1. Dashboard
2. Products
3. Inventory
4. Sales & Billing
5. Purchases
6. Suppliers
7. Alerts
8. Reports
9. User Management
10. Settings
11. Logout

Display navigation items according to the user's role.

Use appropriate Lucide icons.

# 9. IMPORTANT BUSINESS RULES

Implement these rules carefully:

1. Every sale must generate a unique invoice number.
2. Stock must decrease after a successful sale.
3. Stock must increase after a successful purchase.
4. Prevent selling more products than available stock.
5. Prevent invalid quantities and negative prices.
6. Validate all required fields.
7. Generate accurate billing calculations.
8. Show low-stock notifications.
9. Show expiry notifications.
10. Provide reorder suggestions.
11. Restrict unauthorized access.
12. Maintain accurate sales and purchase records.
13. Do not show fake success messages.
14. Do not partially update stock if a transaction fails.

# 10. NON-FUNCTIONAL REQUIREMENTS

**Usability:** Simple and easy-to-use interface.

**Security:** Secure authentication and role-based permissions.

**Reliability:** Correct data storage and clear error messages.

**Performance:** Fast product searching, billing and stock updates.

**Accuracy:** Inventory must match recorded transactions.

**Maintainability:** Organized, reusable code.

**Responsiveness:** Support desktop, laptop, tablet and mobile devices.

# 11. DEVELOPMENT PHASES

Build the project in the following order.

PHASE 1: UI DESIGN
- Review all Google Stitch designs.
- Create a consistent design system.
- Implement login page.
- Implement Admin dashboard.
- Implement Staff dashboard.
- Implement all module screens.

PHASE 2: FRONTEND DEVELOPMENT
- Create React project.
- Configure TypeScript.
- Configure Tailwind CSS.
- Create reusable components.
- Implement sidebar and navigation.
- Implement responsive layouts.
- Connect all page navigation.

PHASE 3: DATABASE AND AUTHENTICATION
- Configure Supabase.
- Create database tables.
- Implement relationships.
- Configure authentication.
- Configure Row Level Security.
- Implement Admin and Staff permissions.

PHASE 4: FUNCTIONALITY
- Product CRUD.
- Category management.
- Inventory management.
- Sales and billing.
- Invoice generation.
- Supplier management.
- Purchase management.
- Automatic stock updates.
- Alerts and reorder suggestions.
- Reports and analytics.

PHASE 5: TESTING
Test:
- Admin login.
- Staff login.
- Product creation.
- Product editing and deletion.
- Sales and billing.
- Stock reduction.
- Purchase entry.
- Stock increase.
- Low-stock alerts.
- Expiry alerts.
- Report calculations.
- Role permissions.
- Mobile responsiveness.

PHASE 6: DEPLOYMENT
- Fix all major bugs.
- Configure production environment variables.
- Deploy the application.
- Verify database connectivity.
- Prepare demonstration accounts and sample records.

# 12. IMPORTANT DEVELOPMENT INSTRUCTIONS FOR ANTIGRAVITY

Follow these instructions throughout development:

1. First inspect the supplied Google Stitch designs and project files.
2. Understand the complete project requirements before implementing.
3. Do not build everything in one giant component.
4. Use reusable React components.
5. Keep code organized into pages, components, services, hooks and types.
6. Keep database operations separate from UI components.
7. Follow the supplied UI designs closely.
8. Do not remove or ignore any required module.
9. Do not use fake data as the final database implementation.
10. Use sample data only for development and demonstration.
11. Do not leave buttons or forms non-functional.
12. Implement proper loading, empty, success and error states.
13. Validate all user inputs.
14. Protect all administrator-only functions.
15. Test the complete sales and purchase workflows.
16. Do not expose database secrets or service-role keys in frontend code.
17. Use secure database operations for stock changes.
18. Keep the application responsive.
19. Fix errors before moving to the next development phase.
20. Maintain a clear README with setup and execution instructions.

# 13. EXPECTED FINAL OUTPUT

The final result must be a complete working Digital Inventory and Sales Management System.

It must include:

- Professional login page.
- Admin dashboard.
- Staff dashboard.
- Product management.
- Inventory management.
- Sales and billing.
- Invoice generation.
- Supplier management.
- Purchase management.
- Automatic stock updates.
- Low-stock alerts.
- Expiry tracking.
- Reorder suggestions.
- Reports and analytics.
- User management.
- Responsive design.
- Working database integration.
- Secure authentication.

The application should look and behave like a professional commercial inventory management platform.

**FINAL INSTRUCTION:**

Start by examining the Google Stitch designs and setting up the project architecture. Then implement the application phase by phase.

Do not skip requirements or rush into generating the entire application at once.

After completing each phase, verify the implementation, report what has been completed, identify any remaining tasks, and proceed to the next phase.

The goal is a fully functional, secure, professional and demonstrable college project.
