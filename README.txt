ROBLEH HITECH COMPANY - WEBSITE

WHAT IS INCLUDED
- Responsive storefront based on your reference photo.
- Product search and category filters.
- Working image slider with next, previous and dot controls.
- Video ads in the slider, with an optional destination link and a video-ad manager.
- Add to cart, remove items, quantity controls and saved cart.
- Checkout and individual product orders open WhatsApp with a prepared message.
- Checkout and direct WhatsApp orders require the customer's full name, phone number and delivery location.
- My Account saves customer details and a local order-request history in the browser.
- Notifications popup and product sorting.
- Cart, customer details and order requests remain saved in the same browser using localStorage.

HOW TO RUN
OPTION A - XAMPP
1. Extract the folder named robleh-hitech-website.
2. Copy that folder into C:\xampp\htdocs\
3. Start Apache in XAMPP.
4. Open http://localhost/robleh-hitech-website/

OPTION B - VS CODE
1. Open the extracted folder in VS Code.
2. Install the "Live Server" extension if it is not installed.
3. Right-click index.html and choose "Open with Live Server".

OPTION C - M-PESA SANDBOX (Node.js 18 or newer)
1. Copy .env.example to a file named .env. Keep .env private and out of source control.
2. Add fresh Daraja sandbox consumer key, consumer secret and passkey values to .env.
   Use the sandbox shortcode (174379 by default), not the live Paybill, while in sandbox mode.
3. Set MPESA_CALLBACK_URL to a public HTTPS URL that forwards POST requests to
   /api/payments/callback on this Node server. Set MPESA_CALLBACK_TOKEN to a private,
   random value of at least 32 characters.
4. Run `node server.js` from this folder and open http://localhost:3000.
5. Complete a test order: WhatsApp opens with the prepared message and the site
   automatically sends the STK Push. Send the WhatsApp draft and enter the PIN on the
   phone when the M-PESA prompt arrives. The sandbox may require a Daraja test phone number.

For live payments, use approved production Daraja credentials, set MPESA_ENV=production,
and set MPESA_SHORTCODE=7437129 in the private .env file, as confirmed for this checkout.
Sandbox requests use Safaricom's sandbox shortcode. Live
deployment requires HTTPS, a publicly reachable callback, secure server hosting, and
operational testing. Payment state is held temporarily by the single Node process, so
use a persistent payment store and appropriate business monitoring before relying on
this small-server integration for live accounting.

IMPORTANT PAYMENT SECURITY
- The site never asks for or stores a customer's M-PESA PIN. Safaricom sends the PIN
  prompt to the customer's phone after the user selects the payment request.
- WhatsApp opens a draft; the customer must tap Send in WhatsApp before returning to pay.
- Keep all Daraja keys, passkeys and callback tokens only in .env on the server. Never
  place them in assets/app.js, HTML, browser storage, screenshots, or source control.
- If a key/passkey has been shared or exposed, revoke/rotate it in Daraja before use.

IMPORTANT - SET YOUR WHATSAPP NUMBER
1. Open assets/app.js in VS Code.
2. At the top, find: const WHATSAPP_NUMBER = "254700000000";
3. Replace 254700000000 with the shop WhatsApp number, including country code 254, without + or spaces.
   Example format: 2547XXXXXXXX
4. Save the file and refresh the website.

EDIT PRODUCTS IN THE CODE
Open assets/app.js and edit the products array near the top of the file.
For each product, you can change its name, category, price, old price, and image path/URL.
Use price: null for products whose price should show as "Contact for price".
Keep each product id unique. Save the file and refresh the website to see your changes.
Product images currently load from the internet, so an internet connection is needed for those images.

ADD OR CHANGE PRODUCT PHOTOS
1. Put image files in assets/images/product.
2. Open PowerShell in the assets folder and run:
   powershell -ExecutionPolicy Bypass -File .\generate-product-manifest.ps1
3. Refresh the website. Every supported image in the folder appears automatically.
   Supported formats: JPG, JPEG, PNG, GIF, WebP, JFIF, BMP, SVG and AVIF.
4. New photos automatically show "Contact for price" until you add their details in the
   products array near the top of assets/app.js.
5. Add or remove photos only by changing files in assets/images/product plus updating the
   manifest; broken files show a fallback image instead of crashing.

ADD A VIDEO AD TO THE SLIDER
1. Put an MP4 video in assets/videos, or use a direct HTTPS URL to a video file.
2. Open the website and choose "Manage video ads" in the footer.
3. Enter an ad title, video URL/path (for example assets/videos/promo.mp4), and optionally
   a destination link. The video is added to the slider and saved in this browser.
4. To publish the ad for all visitors, choose "DOWNLOAD ADS JSON TO PUBLISH". Replace
   assets/video-ads.json with the downloaded file, and upload the video file too if you used
   a local path. The browser-only saved version does not publish to other devices by itself.
5. Videos autoplay muted for browser compatibility, show playback controls, and remain on
   screen longer than image slides. Visitors can turn the sound on using the controls.

NOTES
- This is a working front-end storefront. It does not yet have a secure server/database or a private admin dashboard.
- Customer details, cart and order-request history are saved only in that browser/device; there is no server account or cross-device syncing.
- Orders open a prepared WhatsApp message, followed by an optional M-PESA STK Push when the secure Node server is configured.
- Replace sample product details and WhatsApp number before publishing.
