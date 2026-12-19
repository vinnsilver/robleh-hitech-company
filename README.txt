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
- Orders are sent to WhatsApp for confirmation; this website does not automatically collect M-PESA payments.
- Replace sample product details and WhatsApp number before publishing.
