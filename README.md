# SAFORA — Mobile-first multi-category store

This is a React + Vite e-commerce starter with:
- Mobile-first customer storefront
- Product categories, search, cart and checkout
- Sale discounts and original/discounted prices
- Firebase Authentication for the private admin area
- Firestore products and orders
- Firebase Storage product image uploads
- Admin product management and order status management
- WhatsApp click-to-chat order handoff
- Cash on Delivery checkout

## Important before launch

The included sample products and local browser storage are for preview only. For real customers and secure multi-device operation, connect Firebase and publish the Firestore/Storage rules. Do not launch with demo data as if it were your real store.

## 1. Install and run

Install Node.js LTS, extract this ZIP, open a terminal in the `SAFORA` folder, then run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## 2. Connect Firebase

1. Open https://console.firebase.google.com/ and create a project.
2. Add a Web App in Project settings and copy its Firebase config.
3. Paste the values into `src/firebase.js`, replacing each `YOUR_...` value.
4. Enable **Authentication → Email/Password**.
5. Create your admin user in Authentication.
6. Create a **Cloud Firestore** database.
7. In Firestore, create a collection named `admins`. Add a document whose document ID is exactly your admin user's Firebase Authentication UID. The document can contain `{ "role": "owner" }`.
8. Enable **Storage**.
9. Publish `firestore.rules` in Firestore Rules and `storage.rules` in Storage Rules.

Only a UID present in the `admins` collection is treated as an admin. Never allow customers to create documents in `admins`. Keep the admin UID private. The admin sign-in screen is not linked from the customer storefront; open your store URL with `?admin=1` (for example `https://your-store.netlify.app/?admin=1`) to reach it. The login and Firestore rules provide the actual protection; hiding the link is not security by itself.

## 3. Configure WhatsApp and delivery fee

After signing in to Admin → Settings:
- Enter your WhatsApp number with Pakistan country code, e.g. `923001234567` (replace with your own number).
- Set delivery charges.
- Save settings.

At checkout, the customer order is first saved to Firestore, then a WhatsApp chat opens with the order details prefilled. The customer must press **Send** in WhatsApp. This is not silent/automatic WhatsApp API delivery. Fully automatic messages require the official WhatsApp Business Platform/API and its setup/possible charges.

## 4. Deploy

### Netlify
1. Push the project to a private GitHub repository.
2. Import it in Netlify.
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Deploy. Netlify provides a `*.netlify.app` address.

### Vercel
1. Import the repository in Vercel.
2. Framework preset: Vite
3. Build command: `npm run build`
4. Output directory: `dist`
5. Deploy. Vercel provides a `*.vercel.app` address.

A free hosting subdomain is fine to start. A custom domain is optional.

## 5. Before accepting real orders

- Replace sample products and images with your own products.
- Add your real WhatsApp number and delivery fee.
- Test checkout and admin order visibility with a separate customer browser/device.
- Add your privacy policy, returns/refunds policy, delivery information and contact details.
- Consider rate limiting / CAPTCHA and server-side validation to reduce fake orders.
- Review applicable local business, tax and consumer requirements.

## Current scope / honest limitations

- Checkout currently supports Cash on Delivery.
- WhatsApp handoff opens a prefilled chat; it does not send messages without the customer's action.
- Admin settings currently save WhatsApp number and delivery fee in that browser's local storage. For shared settings across devices, move them into a Firestore `settings/store` document and restrict writes to admins.
- Product images can be uploaded to Firebase Storage once Firebase is configured.
- The public product listing uses Firestore when configured; demo products are shown if the cloud collection is empty.
- This is a starter implementation, not yet a fully audited production marketplace. Review rules and test on real devices before launch.
