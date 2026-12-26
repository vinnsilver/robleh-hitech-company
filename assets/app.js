// ROBLEH HITECH COMPANY storefront interactions
// Replace this number with the shop's WhatsApp number, including country code, without +.
const WHATSAPP_NUMBER = "254700817147";
const KNOWN_PRODUCTS_KEY="roblehKnownProducts";
const NEW_PRODUCTS_KEY="roblehNewProductNotifications";
const SEEN_NEW_PRODUCTS_KEY="roblehSeenNewProductNotifications";
const DELETED_PRODUCTS_KEY="roblehDeletedProducts";
const VIDEO_ADS_KEY="roblehVideoAds";

// Products are loaded from assets/products.json. Saved edits are stored in this browser.
let products = [];
const slides=[];
let videoAds=[];

async function loadProductCatalog(){
  try{
    const response=await fetch("assets/products.json");
    if(!response.ok)throw new Error("Could not load products.json");
    const published=normalizeCatalog(await response.json())||[];
    const saved=savedCatalog();
    const deleted=storedStringSet(DELETED_PRODUCTS_KEY);
    const publishedIds=new Set(published.map(product=>String(product.id)));

    // Published products.json is the source of truth on every device.
    // Only keep local additions not present in the published catalog.
    const localAdditions=saved.filter(product=>!publishedIds.has(String(product.id))&&!deleted.has(String(product.id)));
    products=normalizeCatalog([
      ...published.filter(product=>!deleted.has(String(product.id))),
      ...localAdditions
    ]);
  }catch(error){
    products=savedCatalog()||[];
    console.warn("Product catalog is unavailable.",error);
  }
  videoAds=await loadVideoAds();
  const detectedProducts=trackNewProducts();
  rebuildSlides();
  populateProductEditor();
  renderCategories();
  renderProducts();renderCart();renderNotifications();renderVideoAds();setSlide(0);scheduleNextSlide();
  if(detectedProducts.length)toast(`${detectedProducts.length} new product${detectedProducts.length===1?"":"s"} added`);
}

// EDIT PRODUCTS HERE: update each product's name, category, price, old price, and image.
// const products = [
//  {id:1,name:"Extra Bass Wireless Headphones",category:"Headphones",price:300,old:400,tag:"BEST SELLER",image:"assets/images/product/p47.jpg"},
//  {id:2,name:"Wireless Bluetooth Speaker",category:"Speaker",price:1499,old:1900,tag:"POPULAR",image:"https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=700&q=80"},
//  {id:3,name:"Wireless AirPods",category:"Earbuds",price:1299,old:1700,tag:"NEW ARRIVAL",image:"https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=700&q=80"},
//  {id:4,name:"Fast Charger 25W",category:"Charger",price:850,old:1100,tag:"",image:"assets/images/product/iphon.jpg"},
//  {id:5,name:"USB-C Fast Charging Cable",category:"Cable",price:350,old:500,tag:"",image:"assets/images/product/ctiphone.jpg"},
//  {id:6,name:"Smart Watch",category:"Smartwatches",price:1850,old:2300,tag:"TRENDING",image:"https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80"},
//  {id:7,name:"Phone Protective Case",category:"Protecters&cases",price:450,old:600,tag:"",image:"https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&w=700&q=80"},
//  {id:8,name:"Power Bank 10000mAh",category:"Charger",price:1650,old:2100,tag:"TOP SELLER",image:"https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=700&q=80"}
//  ,{id:9,name:"Wireless Speaker 857",category:"Speaker",price:700,old:0,tag:"PORTABLE SPEAKER",image:"assets/images/product/IMG-20260921-WA0009.jpg"}
//  ,{id:10,name:"Charge10 Bluetooth Speaker",category:"Speaker",price:2000,old:0,tag:"WIRELESS SPEAKER",image:"assets/images/product/IMG-20260921-WA0010.jpg"}
//  ,{id:11,name:"BTS-2313 Karaoke Speaker",category:"Speaker",price:7500,old:0,tag:"KARAOKE SPEAKER",image:"assets/images/product/IMG-20260921-WA0011.jpg"}
//  ,{id:12,name:"LP Y100 Portable Speaker",category:"Speaker",price:5000,old:0,tag:"PORTABLE SPEAKER",image:"assets/images/product/IMG-20260921-WA0012.jpg"}
//  ,{id:13,name:"Studio 9 Pro RGB Speaker",category:"Speaker",price:7000,old:0,tag:"RGB SPEAKER",image:"assets/images/product/IMG-20260921-WA0013.jpg"}
//  ,{id:14,name:"A-768 Bass Speaker",category:"Speaker",price:700,old:0,tag:"RGB SPEAKER",image:"assets/images/product/IMG-20260921-WA0014.jpg"}
//  ,{id:15,name:"X-2651 Mini Portable Speaker",category:"Speaker",price:500,old:0,tag:"MINI SPEAKER",image:"assets/images/product/IMG-20260921-WA0015.jpg"}
//  ,{id:16,name:"SH-326 RGB Speaker",category:"Speaker",price:750,old:1000,tag:"RGB SPEAKER",image:"assets/images/product/IMG-20260921-WA0016.jpg"}
//  ,{id:17,name:"KBroad LTS-16-42 Bluetooth Speaker",category:"Speaker",price:2000,old:0,tag:"WIRELESS SPEAKER",image:"assets/images/product/IMG-20260921-WA0018.jpg"}
//  ,{id:18,name:"SY-777 Portable Speaker",category:"Speaker",price:1000,old:0,tag:"RGB SPEAKER",image:"assets/images/product/IMG-20260921-WA0019.jpg"}
//  ,{id:19,name:"Boomsbox 4 Portable Speaker",category:"Speaker",price:5000,old:0,tag:"BLUETOOTH SPEAKER",image:"assets/images/product/IMG-20260921-WA0020.jpg"}
//  ,{id:20,name:"SoundBros RGB Soundbar",category:"Speaker",price:1500,old:0,tag:"RGB SOUNDBAR",image:"assets/images/product/IMG-20260921-WA0021.jpg"}
//  ,{id:21,name:"Qako QK-106S Speaker",category:"Speaker",price:600,old:0,tag:"PORTABLE SPEAKER",image:"assets/images/product/IMG-20260921-WA0022.jpg"}
//  ,{id:22,name:"X-2652 Portable Speaker",category:"Speaker",price:550,old:1000,tag:"RGB SPEAKER",image:"assets/images/product/IMG-20260921-WA0023.jpg"}
//  ,{id:23,name:"X-311 Wireless Speaker",category:"Speaker",price:350,old:0,tag:"PORTABLE SPEAKER",image:"assets/images/product/IMG-20260921-WA0024.jpg"}
//  ,{id:24,name:"X-312 Wireless Speaker",category:"Speaker",price:350,old:0,tag:"PORTABLE SPEAKER",image:"assets/images/product/IMG-20260921-WA0025.jpg"}
//  ,{id:25,name:"XERTMT LED Bluetooth Speaker",category:"Speaker",price:900,old:0,tag:"RGB SPEAKER",image:"assets/images/product/IMG-20260921-WA0026.jpg"}
//  ,{id:26,name:"Nokia 310",category:"Nokia 3310",price:null,old:0,tag:"RING LIGHT",image:"assets/images/product/shopping.webp"}
//  ,{id:27,name:"LED Fill Light",category:"Ringhlight",price:null,old:0,tag:"LED LIGHT",image:"assets/images/product/self led.jpg"}
//  ,{id:28,name:"SanDisk Ultra 512GB Memory Card",category:"Memory",price:400,old:2000,tag:"512GB",image:"assets/images/product/0t.jfif"}
//  ,{id:29,name:"SanDisk Ultra 16GB Memory Card",category:"Memory",price:null,old:0,tag:"16GB",image:"assets/images/product/images (1).jfif"}
//  ,{id:30,name:"SanDisk Ultra 4GB Memory Card",category:"Memory",price:null,old:0,tag:"4GB",image:"assets/images/product/images (12).jfif"}
//  ,{id:31,name:"SanDisk Ultra 2GB Memory Card",category:"Memory",price:null,old:0,tag:"2GB",image:"assets/images/product/images (3).jfif"}
//  ,{id:32,name:"SanDisk Ultra 256GB Memory Card",category:"Memory",price:null,old:0,tag:"256GB",image:"assets/images/product/images (4).jfif"}
//  ,{id:33,name:"SanDisk Ultra 128GB Memory Card",category:"Memory",price:null,old:0,tag:"128GB",image:"assets/images/product/images (5).jfif"}
//  ,{id:34,name:"SanDisk Ultra 64GB Memory Card",category:"Memory",price:null,old:0,tag:"64GB",image:"assets/images/product/images (6).jfif"}
//  ,{id:35,name:"SanDisk 4GB MicroSD Card",category:"Memory",price:500,old:400,tag:"4GB",image:"assets/images/product/images (7).jfif"}
//  ,{id:36,name:"Anker Multi-Port Car Charger",category:"Charger",price:null,old:0,tag:"CAR CHARGER",image:"assets/images/product/images (11).jfif"}
//  ,{id:37,name:"Headphone",category:"headphones",price:null,old:0,tag:"2 METRES",image:"assets/images/product/images (13).jfif"}
//  ,{id:38,name:"Earbuds",category:"Earbuds",price:null,old:0,tag:"45W FAST CHARGER",image:"assets/images/product/images (14).jfif"}
//  ,{id:39,name:"18-inch Ring Light for Content Creators",category:"Ringlight",price:null,old:0,tag:"RING LIGHT",image:"assets/images/product/images.jpeg"}
//  ,{id:40,name:"P9 Wireless Headphones",category:"Headphones",price:null,old:0,tag:"WIRELESS HEADPHONES",image:"assets/images/product/promax.jpg"}
//  ,{id:41,name:"Nokia 235 4G Dual SIM Phone",category:"Phones",price:null,old:0,tag:"4G PHONE",image:"assets/images/product/Nokia-235-4G-Dual-Sim-Keypad-2024-Meteor-Grey-600x600-1.jpg"}
//  ,{id:42,name:"Nokia 360",category:"Phones",price:null,old:0,tag:"CHARGING CABLE",image:"assets/images/product/shopping (1).webp"}
//  ,{id:43,name:"USB-C Fast Charging Cable",category:"Cables",price:null,old:0,tag:"CHARGING CABLE",image:"assets/images/product/shopping (2).webp"}
//  ,{id:44,name:"head phone",category:"HEADPHONES",price:null,old:0,tag:"HEADPHONES",image:"assets/images/product/assets/images/product/1 (19).jpg"}
// ];
let activeCategory="All", searchTerm="", slideIndex=0, slideAnimationTimer, lastSlideEffect="", pendingOrder=null, currentPaymentOrder=null, paymentPollingTimer=null, cart=JSON.parse(localStorage.getItem("roblehCart")||"{}");
const $=s=>document.querySelector(s), money=n=>"KSh "+Number(n).toLocaleString("en-KE");
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),2400)}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]))}
function productImageSource(image){
 const source=String(image||"");
 if(!source.startsWith("assets/images/product/")||/\.webp(?:[?#]|$)/i.test(source))return source;
 return source.replace(/^(assets\/images\/product\/)(.+)$/i,"$1optimized/$2.webp");
}
function productImageAttributes(image){
 const source=String(image||""),optimized=productImageSource(source);
 return optimized===source?"":`data-fallback="${escapeHTML(source)}" onerror="this.onerror=null;this.src=this.dataset.fallback"`;
}
function setProductImage(element,image){
 const source=String(image||""),optimized=productImageSource(source);
 if(optimized!==source)element.onerror=()=>{element.onerror=null;element.src=source};
 element.src=optimized;
}
function upgradeProductImages(container){
 container.querySelectorAll('img[src^="assets/images/product/"]').forEach(image=>{
  const source=image.getAttribute("src");
  setProductImage(image,source);
 });
}
function productDescription(product){
 const description=String(product.description||"").trim();
 if(description)return description;
 const name=String(product.name||"This product").trim();
 const category=String(product.category||"accessories").trim();
 return `${name} is available in our ${category} collection. Contact ROBLEH HITECH to confirm its features, compatibility, and current availability.`;
}
function saveCart(){localStorage.setItem("roblehCart",JSON.stringify(cart));renderCart()}
function normalizeSearchText(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()}
function renderProducts(){
 const searchTerms=normalizeSearchText(searchTerm).split(/\s+/).filter(Boolean);
 let list=products.filter(p=>{
  const matchesCategory=activeCategory==="All"||categoryAliases(p.category)===categoryAliases(activeCategory);
  const searchableText=normalizeSearchText(`${p.name} ${p.category} ${productDescription(p)} ${p.tag||""}`);
  return matchesCategory&&searchTerms.every(term=>searchableText.includes(term));
 });
 const sort=$("#sortSelect").value;
 if(sort==="low")list.sort((a,b)=>(a.price??Infinity)-(b.price??Infinity));if(sort==="high")list.sort((a,b)=>(b.price??-Infinity)-(a.price??-Infinity));if(sort==="name")list.sort((a,b)=>a.name.localeCompare(b.name));
 $("#resultLabel").textContent=searchTerm?`${list.length} result(s) for "${searchTerm}"`:"Explore our latest electronic accessories";
 $("#emptyState").hidden=list.length!==0;
 renderProductCards(list);
}
function renderProductCards(list){
  const fragment=document.createDocumentFragment();
  const template=document.createElement("template");
  template.innerHTML=list.map(p=>`<article class="product-card"><div class="product-image"><button class="product-photo-btn" data-view="${p.id}" type="button" aria-label="View ${escapeHTML(p.name)} details"><img src="${escapeHTML(productImageSource(p.image))}" ${productImageAttributes(p.image)} alt="${escapeHTML(p.name)}" loading="lazy" decoding="async" width="300" height="300"></button></div><div class="product-info"><span class="product-category">${escapeHTML(p.category)}</span><h3>${escapeHTML(p.name)}</h3><p class="product-description">${escapeHTML(productDescription(p))}</p><div class="price-row"><span class="price">${p.price==null?"Contact for price":money(p.price)}</span>${p.old?`<span class="old-price">${money(p.old)}</span>`:""}</div><div class="product-actions">${p.price==null?`<button class="wa-btn" data-order="${p.id}">ASK PRICE ON WHATSAPP</button>`:`<button class="add-btn" data-add="${p.id}">ADD TO CART</button><button class="wa-btn" data-order="${p.id}">WHATSAPP</button>`}</div></div></article>`).join("");
  fragment.append(template.content);
  $("#productGrid").replaceChildren(fragment);
 }
function renderCategories(){
 const names=["All","Speakers","Headphones","Phones","Charger","Cables","Smartwatches","Earbuds","Adapters","Memory","Ringlight & Selfie Ringlight","Protecters & Cases","Gadgets"];
 const icons={All:"▦",Speakers:"▣",Headphones:"◉",Phones:"▯",Charger:"ϟ",Cables:"⌁",Smartwatches:"◷",Earbuds:"◌",Adapters:"⊕",Memory:"▤","Ringlight & Selfie Ringlight":"☀","Protecters & Cases":"◇",Gadgets:"⌘"};
 const container=$("#categoryList");
 if(!container)return;
 container.innerHTML=names.map(name=>`<button type="button" class="category${activeCategory===name?" active":""}" data-category="${name}"><span>${icons[name]||"▦"}</span>${name}</button>`).join("");
}
function renderCart(){
 const entries=Object.entries(cart).filter(([id,q])=>q>0),count=entries.reduce((s,[id,q])=>s+q,0),total=entries.reduce((s,[id,q])=>s+(products.find(p=>p.id===+id)?.price||0)*q,0);
 const countBadge=$("#cartCount");countBadge.textContent=count;countBadge.hidden=count===0;$("#cartTotal").textContent=money(total);
 $("#cartItems").innerHTML=entries.length?entries.map(([id,q])=>{const p=products.find(x=>x.id===+id);return `<div class="cart-line"><img src="${p.image}" alt=""><div><b>${p.name}</b><small class="cart-item-price">${money(p.price)} each</small><strong class="cart-line-total">${money((p.price||0)*q)}</strong><div class="qty"><button data-qty="${id}" data-change="-1" aria-label="Decrease ${p.name} quantity">−</button><b>${q}</b><button data-qty="${id}" data-change="1" aria-label="Increase ${p.name} quantity">+</button></div></div><button class="remove" data-remove="${id}">Remove</button></div>`}).join(""):'<p class="muted cart-empty-message">Your cart is empty. Add a product to get started.</p>';
 upgradeProductImages($("#cartItems"));
}
function add(id){cart[id]=(cart[id]||0)+1;saveCart();toast("Added to your cart")}
function panelsOpen(){return $("#cartDrawer")?.classList.contains("open")||$("#mobileMenu")?.classList.contains("open")||[...document.querySelectorAll(".modal")].some(modal=>modal.classList.contains("show"))}
function pushPanelHistory(){
 if(history.state?.roblehPanel)return;
 const currentState=history.state&&typeof history.state=== "object"?history.state:{};
 history.pushState({...currentState,roblehPanel:true},"",location.href);
}
function openCart(){if(!panelsOpen())pushPanelHistory();$("#cartDrawer").classList.add("open");$("#overlay").classList.add("show")}
function closePanels(fromHistory=false){
 const accountWasOpen=$("#accountModal")?.classList.contains("show");
 $("#cartDrawer")?.classList.remove("open");$("#overlay")?.classList.remove("show");
 document.querySelectorAll(".modal").forEach(modal=>modal.classList.remove("show"));
 setMobileMenu(false,true);
 if(accountWasOpen)pendingOrder=null;
 if(!fromHistory&&history.state?.roblehPanel)history.back();
}
function showModal(id){
 const wasOpen=panelsOpen();
 closePanels(true);
 if(!wasOpen)pushPanelHistory();
 $("#"+id)?.classList.add("show");
 $("#overlay")?.classList.add("show");
}
window.addEventListener("popstate",()=>closePanels(true));
window.addEventListener("keydown",event=>{if(event.key=== "Escape"&&panelsOpen())closePanels()});
function showProduct(id){
 const product=products.find(item=>item.id===id);
 if(!product)return;
 const modalWasOpen=$("#productModal").classList.contains("show");
 const category=categoryAliases(product.category);
 const related=products.filter(item=>item.id!==id&&categoryAliases(item.category)===category).sort((a,b)=>{
  const target=product.price??0;
  const distance=item=>item.price==null?Number.MAX_SAFE_INTEGER:Math.abs(item.price-target);
  const priceDifference=distance(a)-distance(b);
  return priceDifference||a.name.localeCompare(b.name);
 });
 $("#productModalTitle").textContent=product.name;
 $("#productDetailContent").innerHTML=`<div class="product-detail-layout"><img class="product-detail-image" src="${product.image}" alt="${product.name}"><div class="product-detail-info"><span class="product-category">${product.category}</span><h3>${product.name}</h3><div class="price-row"><span class="price">${product.price==null?"Contact for price":money(product.price)}</span>${product.old?`<span class="old-price">${money(product.old)}</span>`:""}</div><p class="muted">${escapeHTML(productDescription(product))}</p><div class="product-actions">${product.price==null?`<button class="wa-btn" data-order="${product.id}">ASK PRICE ON WHATSAPP</button>`:`<button class="add-btn" data-add="${product.id}">ADD TO CART</button><button class="wa-btn" data-order="${product.id}">WHATSAPP</button>`}</div></div></div><section class="related-products"><div class="related-products-heading"><h3>Similar ${category} products (${related.length})</h3><div class="similar-controls"><button type="button" class="similar-arrow" data-similar-prev aria-label="Scroll similar products left">‹</button><button type="button" class="similar-arrow" data-similar-next aria-label="Scroll similar products right">›</button></div></div><div class="similar-grid">${related.map(item=>`<button class="similar-product" type="button" data-view="${item.id}" aria-label="View ${item.name}"><img src="${item.image}" alt="" loading="lazy" decoding="async"><span>${item.name}</span><b>${item.price==null?"Contact for price":money(item.price)}</b></button>`).join("")||`<p class="muted">No other products in this category yet.</p>`}</div></section>`;
 upgradeProductImages($("#productDetailContent"));
 const similarGrid=$("#productDetailContent .similar-grid");
 if(similarGrid){
  similarGrid.addEventListener("wheel",event=>{
   if(Math.abs(event.deltaY)>Math.abs(event.deltaX)&&similarGrid.scrollWidth>similarGrid.clientWidth){
    event.preventDefault();
    similarGrid.scrollBy({left:event.deltaY,behavior:"smooth"});
   }
  },{passive:false});
 }
 if(modalWasOpen){
  const modal=$("#productModal");
  modal.scrollTop=0;
  modal.scrollTo({top:0,behavior:"auto"});
  requestAnimationFrame(()=>{modal.scrollTop=0;modal.scrollTo({top:0,behavior:"auto"})});
 }else{
  showModal("productModal");
 }
}
function productNotificationKey(product){return JSON.stringify([String(product.id),product.name,product.image])}
function storedStringSet(key){
 try{const values=JSON.parse(localStorage.getItem(key)||"[]");return new Set(Array.isArray(values)?values.filter(value=>typeof value==="string"):[])}catch{return new Set()}
}
function trackNewProducts(){
 const current=products.map(productNotificationKey),known=storedStringSet(KNOWN_PRODUCTS_KEY);
 let hasBaseline=false;
 try{hasBaseline=localStorage.getItem(KNOWN_PRODUCTS_KEY)!==null}catch{return []}
 const added=hasBaseline?current.filter(key=>!known.has(key)):[];
 try{
  localStorage.setItem(KNOWN_PRODUCTS_KEY,JSON.stringify(current));
  if(added.length){const notified=storedStringSet(NEW_PRODUCTS_KEY);added.forEach(key=>notified.add(key));localStorage.setItem(NEW_PRODUCTS_KEY,JSON.stringify([...notified]))}
 }catch(error){console.warn("Product notifications could not be saved.",error)}
 return added;
}
function newArrivalProducts(){
 const notified=storedStringSet(NEW_PRODUCTS_KEY);
 return products.filter(product=>(product.tag||"").toLowerCase().includes("new arrival")||notified.has(productNotificationKey(product)));
}
function seenNewArrivalIds(){
 try{
  const ids=JSON.parse(localStorage.getItem("roblehSeenNewArrivals")||"[]");
  return new Set(Array.isArray(ids)?ids:[]);
 }catch{return new Set()}
}
function renderNotifications(){
 const arrivals=newArrivalProducts(),seen=seenNewArrivalIds(),notified=storedStringSet(NEW_PRODUCTS_KEY),seenNewProducts=storedStringSet(SEEN_NEW_PRODUCTS_KEY);
 const unreadCount=arrivals.filter(product=>(notified.has(productNotificationKey(product))&&!seenNewProducts.has(productNotificationKey(product)))||((product.tag||"").toLowerCase().includes("new arrival")&&!seen.has(product.id))).length;
 const badge=$("#noticeCount");
 badge.textContent=unreadCount;
 badge.hidden=unreadCount===0;
 $("#noticeBtn").setAttribute("aria-label",unreadCount?`Notifications, ${unreadCount} unread new arrival${unreadCount===1?"":"s"}`:"Notifications");
 $("#newArrivalList").innerHTML=arrivals.length?arrivals.map(product=>`<button class="arrival-item" type="button" data-view="${product.id}" aria-label="View new arrival: ${product.name}"><img src="${product.image}" alt="" loading="lazy" decoding="async"><span class="arrival-copy"><b>${product.name}</b><small>${product.category} Â· ${product.price==null?"Contact for price":money(product.price)}</small></span></button>`).join(""):'<p class="muted no-arrivals">No new arrivals right now.</p>';
 upgradeProductImages($("#newArrivalList"));
}
function openNotifications(){
 const seen=seenNewArrivalIds();
 newArrivalProducts().forEach(product=>seen.add(product.id));
 localStorage.setItem("roblehSeenNewArrivals",JSON.stringify([...seen]));
 const seenProducts=storedStringSet(SEEN_NEW_PRODUCTS_KEY);
 newArrivalProducts().forEach(product=>{const key=productNotificationKey(product);if(storedStringSet(NEW_PRODUCTS_KEY).has(key))seenProducts.add(key)});
 localStorage.setItem(SEEN_NEW_PRODUCTS_KEY,JSON.stringify([...seenProducts]));
 renderNotifications();
 showModal("noticeModal");
}
function normalizeKenyanPhone(value){
 let digits=String(value||"").replace(/\D/g,"");
 if(digits.startsWith("0"))digits=`254${digits.slice(1)}`;
 else if(digits.length===9&&/^[17]/.test(digits))digits=`254${digits}`;
 return /^254[17]\d{8}$/.test(digits)?`+${digits}`:"";
}
function customer(){return {name:$("#customerName").value.trim(),phone:$("#customerPhone").value.trim(),location:$("#customerLocation").value.trim(),deliveryArea:$("#customerDeliveryArea")?.value||""}}
const DELIVERY_AREA_FEES={
 pickup:{low:0,medium:0,high:0},
 nairobi:{low:150,medium:300,high:450},
 kenya:{low:500,medium:850,high:1200},
 international:{low:1800,medium:2500,high:3500}
};
function calculateDeliveryFee(area,items=null){
 const rates=DELIVERY_AREA_FEES[area];
 if(!rates)return 0;
 if(!Array.isArray(items)||!items.length)return rates.medium;
 const itemCount=items.reduce((sum,item)=>sum+Number(item.quantity||1),0);
 const hasKnownPrice=items.every(item=>item.price!=null);
 const subtotal=hasKnownPrice?items.reduce((sum,item)=>sum+Number(item.price||0)*Number(item.quantity||1),0):0;
 const hasExpensiveItem=items.some(item=>item.price!=null&&Number(item.price)>=5000);
 let tier="low";
 if(hasExpensiveItem||subtotal>=3000||itemCount>=5)tier="high";
 else if(subtotal>=1000||itemCount>=2)tier="medium";
 let fee=rates[tier];
 if(hasKnownPrice&&subtotal>0){
  const safeMaximum=Math.max(0,Math.floor(subtotal*0.30));
  fee=Math.min(fee,safeMaximum);
  if(fee>subtotal)fee=Math.max(0,subtotal-1);
 }
 return fee;
}
function updateDeliveryFeePreview(){
 const area=$("#customerDeliveryArea")?.value||"";
 const preview=$("#deliveryFeePreview");
 if(preview)preview.textContent=area?`Delivery fee: ${money(calculateDeliveryFee(area,pendingOrder?.items))}`:"Delivery fee: Choose delivery area";
}
function savedCustomer(){try{return JSON.parse(localStorage.getItem("roblehCustomer")||"{}")}catch{return {}}}
function sendWhatsApp(message){const url=`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;window.open(url,"_blank","noopener");return url;}
function openPaymentModal(order,whatsappUrl){
 currentPaymentOrder=order;
 $("#paymentAmount").textContent=order.amount==null?"Confirm the final price with the shop first":money(order.amount);
 $("#paymentPhone").textContent=order.phone;
 $("#paymentWhatsAppLink").href=whatsappUrl;
 $("#paymentStatus").className="small-note account-status";
 $("#paymentStatus").textContent=order.payable?"Sending the M-PESA prompt automatically. Check your phone; enter your PIN only on the M-PESA prompt.":"Some item prices need confirmation, or this order is outside Kenya. The shop will confirm the amount on WhatsApp before payment.";
 showModal("paymentModal");
 if(order.payable)void startMpesaPayment();
}
async function startMpesaPayment(){
 if(!currentPaymentOrder?.payable)return;
 const status=$("#paymentStatus");
 status.textContent="Contacting M-PESA securely. Keep your phone nearby; do not enter your PIN on this website.";
 try{
  const response=await fetch("/api/payments/stk-push",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items:currentPaymentOrder.items,phone:currentPaymentOrder.phone,deliveryArea:currentPaymentOrder.deliveryArea})});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||"Could not start the M-PESA request.");
  status.textContent=`M-PESA request sent for ${money(result.amount)}. Check ${currentPaymentOrder.phone} and enter your PIN on the M-PESA prompt on your phone.`;
  clearInterval(paymentPollingTimer);
  const startedAt=Date.now();
  paymentPollingTimer=setInterval(async()=>{
   if(Date.now()-startedAt>120000){clearInterval(paymentPollingTimer);return}
   try{
    const check=await fetch(`/api/payments/${encodeURIComponent(result.checkoutRequestId)}`);
    if(!check.ok)return;
    const state=await check.json();
    if(state.status==="completed"){
     clearInterval(paymentPollingTimer);status.className="small-note account-status account-status-success";
      status.textContent="Payment confirmed by M-PESA. Keep the confirmation message for your records.";
    }else if(state.status==="failed"||state.status==="cancelled"){
      clearInterval(paymentPollingTimer);status.textContent=state.message||"Payment was not completed. Contact the shop if you still want to pay.";
    }
   }catch(error){console.warn("M-PESA status check failed.",error)}
  },3000);
 }catch(error){
  status.textContent=error.message||"Could not contact the payment service. Please contact the shop on WhatsApp.";
 }
}
function renderAccountOrders(){
 let orders=[];
 try{orders=JSON.parse(localStorage.getItem("roblehOrders")||"[]");if(!Array.isArray(orders))orders=[]}catch{}
 const container=$("#accountOrders");
 if(!orders.length){container.innerHTML='<p class="muted">No orders yet.</p>';return}
 container.replaceChildren(...orders.slice().reverse().map(order=>{
  const card=document.createElement("article"),heading=document.createElement("div"),date=document.createElement("time"),items=document.createElement("div"),status=document.createElement("small");
  card.className="account-order";heading.className="account-order-heading";date.className="account-order-date";items.className="account-order-items";status.className="account-order-status";
  heading.textContent=order.total==null?"Order request":"Order request · "+money(order.total);
  const created=new Date(order.createdAt);
  if(Number.isNaN(created.getTime()))date.textContent="Date and time unavailable";
  else{date.dateTime=created.toISOString();date.textContent=created.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}
  (order.items||[]).forEach(item=>{const row=document.createElement("div"),image=document.createElement("img"),name=document.createElement("span"),product=products.find(product=>product.id===+item.id);row.className="account-order-item";image.className="account-order-image";setProductImage(image,item.image||product?.image||"https://placehold.co/100x100/f4f6f9/172033?text=Product");image.alt=item.name||product?.name||"Ordered product";name.textContent=`${item.name||product?.name||"Product"} Ã— ${item.quantity}`;row.append(image,name);items.append(row)});
  status.textContent="Sent for shop confirmation";
  const details=document.createElement("div");details.className="account-order-summary";
  details.innerHTML=`<div><b>Item number</b><strong>${order.itemCount||order.items?.reduce((sum,item)=>sum+item.quantity,0)||0}</strong></div><div><b>Amount</b><strong>${order.total==null?"Please confirm":money(order.total)}</strong></div>`;
  card.append(heading,date,items,status,details);return card;
 }));
}
function openAccountModal(forOrder=false){
 const c=savedCustomer();$("#customerName").value=c.name||"";$("#customerPhone").value=c.phone||"";$("#customerLocation").value=c.location||"";
 $("#customerDeliveryArea").value=c.deliveryArea||"";
 $("#accountIntro").textContent=forOrder?"Enter the phone number the shop can reach, then type your delivery address or share your current location. WhatsApp will include both so the shop can confirm the address with you.":"Type your delivery address or use your current location, and save a phone number for order confirmation.";
 $("#accountIntro").style.display="block";
 $("#accountSubmitBtn").textContent=forOrder?"CONTINUE TO WHATSAPP":"SAVE MY DETAILS";
 if($("#detectLocationBtn"))$("#detectLocationBtn").textContent="⌖ USE MY CURRENT LOCATION";
 $("#accountStatus").textContent=c.name&&c.phone&&c.location&&c.deliveryArea?`Details currently saved. Delivery fee: ${money(calculateDeliveryFee(c.deliveryArea,pendingOrder?.items))}.`:"Enter your address and delivery area, or use the location button.";
 $("#accountStatus").className="small-note account-status";
 updateDeliveryFromLocation(true);
 updateDeliveryFeePreview();updateCheckoutGuide();renderAccountOrders();showModal("accountModal");
}
function saveOrderAndContact(items,c,clearCartAfter=false){
 c={...c,phone:normalizeKenyanPhone(c.phone)};
 if(!c.phone){toast("Enter a valid Kenyan mobile number before ordering");openAccountModal(true);return}
 if(!c.location?.trim()||!c.deliveryArea){toast("Add your delivery location and delivery area");openAccountModal(true);return}
 localStorage.setItem("roblehCustomer",JSON.stringify(c));
 const itemsTotal=items.some(item=>item.price==null)?null:items.reduce((sum,item)=>sum+item.price*item.quantity,0);
 const deliveryFee=calculateDeliveryFee(c.deliveryArea,items);
 const total=itemsTotal==null?null:itemsTotal+deliveryFee;
 const itemCount=items.reduce((sum,item)=>sum+item.quantity,0);
 const order={id:`${Date.now()}-${Math.random().toString(36).slice(2,8)}`,createdAt:new Date().toISOString(),customer:{...c},items:items.map(item=>({...item})),itemCount,deliveryFee,subtotal:itemsTotal,total,status:"Awaiting shop confirmation"};
 let orders=[];try{orders=JSON.parse(localStorage.getItem("roblehOrders")||"[]");if(!Array.isArray(orders))orders=[]}catch{}
 orders.push(order);localStorage.setItem("roblehOrders",JSON.stringify(orders));renderAccountOrders();
 const lines=items.map(item=>
  `- ${item.name} x ${item.quantity} - ${item.price==null?"Please confirm current price":money(item.price*item.quantity)}`);
 if(clearCartAfter){cart={};saveCart()}
 const whatsappUrl=sendWhatsApp(`Hello ROBLEH HITECH COMPANY, I would like to place an order.\n\nCustomer name: ${c.name}\nPhone number: ${c.phone}\nDelivery location to confirm: ${c.location}\nDelivery area: ${c.deliveryArea}\n\nITEMS (${itemCount})\n${lines.join("\n")}\n\nItems subtotal: ${itemsTotal==null?"Please confirm price(s)":money(itemsTotal)}\nDelivery fee: ${money(deliveryFee)}\nTOTAL AMOUNT: ${total==null?"Please confirm price(s) and delivery":money(total)}\n\nPlease confirm that this is the correct delivery location and that delivery is available there. Call or WhatsApp me at ${c.phone} if you need directions or clarification. Please confirm my order and the final delivery fee.`);
 openPaymentModal({phone:c.phone,deliveryArea:c.deliveryArea,items:items.map(item=>({id:item.id,quantity:item.quantity})),amount:total,payable:total!=null&&total>0&&c.deliveryArea!=="international"},whatsappUrl);
}
function placeOrder(items,clearCartAfter=false){
 pendingOrder={items,clearCartAfter};
 openAccountModal(true);
}
function orderOne(id){const p=products.find(x=>x.id===id);if(!p)return;placeOrder([{id:p.id,name:p.name,quantity:1,price:p.price,image:p.image}])}
function checkout(){
 const entries=Object.entries(cart).filter(([id,q])=>q>0);if(!entries.length){toast("Your cart is empty");return}
 const items=entries.map(([id,q])=>{const p=products.find(x=>x.id===+id);return {id:p.id,name:p.name,quantity:q,price:p.price,image:p.image}});
 placeOrder(items,true);
}
$("#productGrid").addEventListener("click",e=>{const a=e.target.closest("[data-add]"),o=e.target.closest("[data-order]"),v=e.target.closest("[data-view]");if(a)add(+a.dataset.add);if(o)orderOne(+o.dataset.order);if(v)showProduct(+v.dataset.view)});
$("#productModal").addEventListener("click",e=>{const a=e.target.closest("[data-add]"),o=e.target.closest("[data-order]"),v=e.target.closest("[data-view]");if(a)add(+a.dataset.add);if(o)orderOne(+o.dataset.order);if(v)showProduct(+v.dataset.view)});
$("#noticeModal").addEventListener("click",e=>{const v=e.target.closest("[data-view]");if(v)showProduct(+v.dataset.view)});
$("#cartItems").addEventListener("click",e=>{const q=e.target.closest("[data-qty]"),r=e.target.closest("[data-remove]");if(q){const id=q.dataset.qty;cart[id]=Math.max(0,(cart[id]||0)+ +q.dataset.change);if(!cart[id])delete cart[id];saveCart()}if(r){delete cart[r.dataset.remove];saveCart()}});
$("#categoryList").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;activeCategory=b.dataset.category;renderCategories();renderProducts();$("#shop").scrollIntoView({behavior:"smooth"});});
$("#searchForm").addEventListener("submit",e=>{e.preventDefault();searchTerm=$("#searchInput").value.trim().toLowerCase();renderProducts();$("#shop").scrollIntoView({behavior:"smooth"})});
let searchRenderTimer;
$("#searchInput")?.addEventListener("input",e=>{
 clearTimeout(searchRenderTimer);
 searchRenderTimer=setTimeout(()=>{searchTerm=e.target.value.trim().toLowerCase();renderProducts()},120);
});
$("#sortSelect").addEventListener("change",renderProducts);
$("#cartBtn").onclick=openCart;$("#overlay").onclick=closePanels;document.querySelectorAll("[data-close]").forEach(b=>b.onclick=closePanels);
$("#continueBtn").onclick=closePanels;$("#checkoutBtn").onclick=checkout;
$("#accountBtn").onclick=()=>openAccountModal(false);
$("#footerAccount").onclick=e=>{e.preventDefault();$("#accountBtn").click()};
$("#customerPhone").addEventListener("input",e=>e.currentTarget.setCustomValidity(""));
$("#accountForm").onsubmit=e=>{
 e.preventDefault();
 const phoneInput=$("#customerPhone");
 if(!normalizeKenyanPhone($("#customerPhone")?.value)){
  phoneInput.setCustomValidity("Enter a valid Kenyan mobile number.");phoneInput.reportValidity();
  $("#accountStatus").textContent="Please enter your name and Kenyan phone number.";return
 }
 phoneInput.setCustomValidity("");
 const c=customer();c.phone=normalizeKenyanPhone(c.phone);
 if(pendingOrder){
  const order=pendingOrder;pendingOrder=null;closePanels(true);
  saveOrderAndContact(order.items,c,order.clearCartAfter);
  toast("Order details ready — opening WhatsApp");
  return;
 }
 localStorage.setItem("roblehCustomer",JSON.stringify(c));
 $("#accountStatus").className="small-note account-status account-status-success";
 $("#accountStatus").textContent="✓ Your phone number and delivery details have been saved.";
 closePanels();toast("Your delivery details have been saved");
};
$("#customerDeliveryArea")?.addEventListener("change",()=>{
 updateDeliveryFeePreview();updateCheckoutGuide();
 const area=$("#customerDeliveryArea").value;
 if(area)$("#locationStatus").textContent=`Delivery area selected: ${area==="nairobi"?"Within Nairobi":area==="kenya"?"Outside Nairobi, Kenya":area==="international"?"Outside Kenya":"Shop pickup"}.`;
});
$("#customerLocation")?.addEventListener("input",()=>{
 updateDeliveryFromLocation(false,true);
 const location=$("#customerLocation").value.trim(),area=$("#customerDeliveryArea")?.value||"";
 if(!location)$("#locationStatus").textContent="Type your delivery address or tap the button to detect it.";
 else if(area)$("#locationStatus").textContent=`Delivery area selected: ${area==="nairobi"?"Within Nairobi":area==="kenya"?"Outside Nairobi, Kenya":area==="international"?"Outside Kenya":"Shop pickup"}.`;
 else $("#locationStatus").textContent="Address entered. Choose your delivery area below to calculate the fee.";
 updateCheckoutGuide();
});
$("#detectLocationBtn")?.addEventListener("click",detectCurrentLocation);
function rebuildSlides(){
 const featured=products.slice(0,6);
 const localImageIndex=featured.findIndex(product=>product.image.startsWith("assets/images/product/"));
 if(localImageIndex>0)featured.unshift(featured.splice(localImageIndex,1)[0]);
 slides.splice(0,slides.length,...featured.map(product=>({type:"image",image:product.image,alt:product.name})),...videoAds.map(ad=>({type:"video",video:ad.video,title:ad.title,link:ad.link||""})));
 const track=$("#heroTrack");
 track.replaceChildren(...slides.map((slide,index)=>{
  const media=document.createElement(slide.type==="video"?"video":"img");
  media.className="hero-slide";
  if(slide.type==="video"){
   media.dataset.videoSrc=slide.video;media.controls=true;media.muted=true;media.loop=true;media.playsInline=true;media.preload="none";media.setAttribute("aria-label",slide.title);
  }else{
   media.alt=slide.alt;media.loading=index===0?"eager":"lazy";media.decoding="async";
   if(index===0){media.fetchPriority="high";setProductImage(media,slide.image)}else media.dataset.imageSrc=slide.image;
  }
  return media;
 }));
}
function safeMediaUrl(value){
 const source=String(value||"").trim();
 if(!source||source.startsWith("//"))return "";
 try{const parsed=new URL(source,location.href);return ["http:","https:"].includes(parsed.protocol)?source:""}catch{return ""}
}
function normalizeVideoAds(ads){
 if(!Array.isArray(ads))return [];
 return ads.filter(ad=>ad&&typeof ad.title==="string"&&safeMediaUrl(ad.video)).map((ad,index)=>({
  id:String(ad.id||`ad-${index+1}`),title:ad.title.trim().slice(0,100)||`Video ad ${index+1}`,
  video:safeMediaUrl(ad.video),link:ad.link?safeMediaUrl(ad.link):""
 }));
}
function savedCatalog(){
 try{const catalog=JSON.parse(localStorage.getItem(EDITOR_STORAGE_KEY)||"{}");return Array.isArray(catalog)?catalog.filter(product=>product&&typeof product.id==="number"):[]}catch{return []}
}
function normalizeCatalog(catalog){
 return catalog.filter(product=>product&&typeof product.id==="number").map(product=>{
  const id=Number(product.id);
  return {...product,id,isNew:isNaN(id)?undefined:id<1000};
 });
}
async function loadVideoAds(){
 let ads=[];
 try{ads=JSON.parse(localStorage.getItem(VIDEO_ADS_KEY)||"[]");if(!Array.isArray(ads))ads=[]}catch{}
 const now=Date.now();
 return ads.filter(ad=>{
  if(!ad||typeof ad!=="object")return false;
  return safeMediaUrl(ad.video)?normalizeVideoAds([ad]).length>0:false;
 });
}
function renderVideoAds(){
 const list=$("#videoAdList");
 if(!list)return;
 list.innerHTML=videoAds.length?videoAds.map(ad=>`<div class="video-ad-row"><span>${ad.title}</span><button type="button" class="outline-btn" data-remove-video="${ad.id}">REMOVE</button></div>`).join(""):"<p class=\"muted\">No custom video ads.</p>";
}
function categoryAliases(category){
 const value=String(category||"").toLowerCase().replace(/\s+/g," ").trim();
 if(value.includes("speaker"))return "Speakers";
 if(value.includes("headphone")||value.includes("earphone")||value.includes("airpod")||value.includes("earbud"))return "Headphones";
 if(value.includes("phone"))return "Phones";
 if(value.includes("charger")||value.includes("adapter"))return "Charger";
 if(value.includes("cable")||value.includes("cord"))return "Cables";
 if(value.includes("watch"))return "Smartwatches";
 if(value.includes("memory")||value.includes("storage")||value.includes("card"))return "Memory";
 if(value.includes("ringlight")||value.includes("selfie"))return "Ringlight & Selfie Ringlight";
 if(value.includes("case")||value.includes("protect"))return "Protecters & Cases";
 return String(category||"Gadgets");
}
function populateProductEditor(){}
function setMobileMenu(open,fromClose=false){
 const menu=$("#mobileMenu"),backdrop=$("#menuBackdrop"),toggle=$("#menuToggle");
 if(!menu||!backdrop||!toggle)return;
 if(open&&!menu.classList.contains("open")&&!panelsOpen())pushPanelHistory();
 menu.classList.toggle("open",open);backdrop.classList.toggle("show",open);toggle.setAttribute("aria-expanded",open?"true":"false");menu.setAttribute("aria-hidden",open?"false":"true");
 if(open)backdrop.classList.add("show");
}
function setSlide(index){
 if(!slides.length)return;
 slideIndex=(index+slides.length)%slides.length;
 const items=[...document.querySelectorAll("#heroTrack > *")];
 items.forEach((item,i)=>{
  const active=i===slideIndex;
  item.classList.toggle("is-active",active);
  if(item instanceof HTMLVideoElement){
   if(active){
    if(!item.hasAttribute("src")){item.src=item.dataset.videoSrc;item.load()}
    item.play().catch(()=>{});
   }else if(item.hasAttribute("src")){item.pause();item.removeAttribute("src");item.load()}
  }else if(active&&!item.hasAttribute("src"))setProductImage(item,item.dataset.imageSrc);
 });
 const dots=[...document.querySelectorAll(".dots button")];
 dots.forEach((dot,i)=>dot.classList.toggle("active",i===slideIndex));
}
function scheduleNextSlide(){
 clearTimeout(slideAnimationTimer);
 slideAnimationTimer=setTimeout(()=>setSlide(slideIndex+1),5000);
}
const EDITOR_STORAGE_KEY="roblehSavedProducts";
$("#menuToggle")?.addEventListener("click",()=>{
 const open=!$("#mobileMenu")?.classList.contains("open");
 if(open)setMobileMenu(true);else closePanels();
});
$("#menuBackdrop")?.addEventListener("click",()=>closePanels());
$("#menuClose")?.addEventListener("click",()=>closePanels());
$("#prevSlide")?.addEventListener("click",()=>{setSlide(slideIndex-1);scheduleNextSlide()});
$("#nextSlide")?.addEventListener("click",()=>{setSlide(slideIndex+1);scheduleNextSlide()});
const year=$("#year");if(year)year.textContent=new Date().getFullYear();
loadProductCatalog();
$("#productModal")?.addEventListener("click",e=>{
 const prev=e.target.closest("[data-similar-prev]"),next=e.target.closest("[data-similar-next]");
 if(!prev&&!next)return;
 const grid=$("#productDetailContent .similar-grid");
 if(grid)grid.scrollBy({left:(prev?-1:1)*Math.min(240,grid.clientWidth*.8),behavior:"smooth"});
});
$("#termsBtn")?.addEventListener("click",()=>showModal("termsModal"));
$("#footerTerms")?.addEventListener("click",e=>{e.preventDefault();showModal("termsModal")});
if("serviceWorker" in navigator){
 window.addEventListener("load",()=>{
  navigator.serviceWorker.register("sw.js").catch(error=>console.warn("Service worker registration failed.",error));
 });
}
$("#noticeBtn")?.addEventListener("click",openNotifications);
function inferDeliveryArea(location){
 const text=String(location||"").toLowerCase();
 if(!text.trim())return "";
 if(/nairobi|nairobi county|cbd|westlands|karen|kileleshwa|ruiru|kasarani|embakasi|langata|lang'ata/.test(text))return "nairobi";
 if(/kenya|mombasa|kisumu|nakuru|eldoret|kakamega|machakos|kiambu|thika|nyeri|malindi|kajiado/.test(text))return "kenya";
 if(/[0-9]+(?:\.[0-9]+)?\s*,\s*-?[0-9]+(?:\.[0-9]+)?/.test(text)){
  const [lat,lng]=text.match(/-?[0-9]+(?:\.[0-9]+)?/g).slice(0,2).map(Number);
  if(lat>=-1.45&&lat<=-1.20&&lng>=36.65&&lng<=37.10)return "nairobi";
  if(lat>=-4.70&&lat<=5.00&&lng>=33.80&&lng<=42.00)return "kenya";
 }
 return "";
}
function updateDeliveryFromLocation(force=false,resetUnknown=false){
 const location=$("#customerLocation")?.value||"";
 const areaSelect=$("#customerDeliveryArea");
 if(!areaSelect||!location.trim())return;
 const detected=inferDeliveryArea(location);
 if(detected&&(force||!areaSelect.value||detected!=="international"||areaSelect.value==="international")){
  areaSelect.value=detected;
 }else if(resetUnknown){
  areaSelect.value="";
 }
 updateDeliveryFeePreview();
}
async function detectCurrentLocation(){
 const locationButton=$("#detectLocationBtn");
 if(!navigator.geolocation){$("#locationStatus").textContent="Location detection is not supported by this device or browser.";if(locationButton)locationButton.textContent="⌖ LOCATION UNAVAILABLE";return}
 $("#locationStatus").textContent="Detecting your location…";
 if(locationButton)locationButton.textContent="⌖ DETECTING LOCATION…";
 navigator.geolocation.getCurrentPosition(async position=>{
  const coords={lat:position.coords.latitude,lng:position.coords.longitude};
  let location=`${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`;
  let area="international";
  if(coords.lat>=-1.45&&coords.lat<=-1.20&&coords.lng>=36.65&&coords.lng<=37.10)area="nairobi";
  else if(coords.lat>=-4.70&&coords.lat<=5.00&&coords.lng>=33.80&&coords.lng<=42.00)area="kenya";
  try{
   const response=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.lat}&lon=${coords.lng}`,{headers:{"Accept":"application/json","Accept-Language":"en"}});
   if(response.ok){
    const data=await response.json();
    if(data.address){
     const address=data.address;
     const city=address.city||address.town||address.village||address.county||address.state||"";
     const region=address.state||address.county||"";
     location=[address.suburb||address.neighbourhood||address.village||address.town||address.city,region,address.country].filter(Boolean).join(" , ");
     const country=String(address.country||"").toLowerCase();
     const county=String(address.county||address.state||"").toLowerCase();
     if(country.includes("kenya")&&(county.includes("nairobi")||String(city).toLowerCase().includes("nairobi")||area==="nairobi"))area="nairobi";
     else if(country.includes("kenya")&&area==="kenya")area="kenya";
     else if(!country.includes("kenya"))area="international";
    }
   }
  }catch(error){console.warn("Address lookup unavailable; using coordinates.",error)}
  setDetectedLocation(location,area,coords);
 },error=>{
  if(error.code===1){
   $("#locationStatus").textContent="Allow location access for this website in your browser settings, then try again.";
   if(locationButton)locationButton.textContent="⌖ ALLOW LOCATION & TRY AGAIN";
  }else if(error.code===2){
   $("#locationStatus").textContent="Turn on your device location services, then tap the button to try again.";
   if(locationButton)locationButton.textContent="⌖ TURN ON LOCATION & TRY AGAIN";
  }else{
   $("#locationStatus").textContent="Location request timed out. Check that device location is on, then try again.";
   if(locationButton)locationButton.textContent="⌖ TRY LOCATION AGAIN";
  }
 },{enableHighAccuracy:true,timeout:12000,maximumAge:300000});
}
function updateGoogleMapOrigins(coords=null){
 const originParam=coords?`&origin=${encodeURIComponent(`${coords.lat},${coords.lng}`)}`:"";
 document.querySelectorAll('.shop-location,.mobile-menu-links a[href*="google.com/maps/dir/"]').forEach(link=>{
  link.href=`https://www.google.com/maps/dir/?api=1${originParam}&destination=${encodeURIComponent("Luthuli Complex, Nairobi Town, Kenya")}&travelmode=driving`;
 });
}
function updateCheckoutGuide(){
 const steps=[...document.querySelectorAll(".checkout-step")];
 if(!steps.length)return;
 const details=Boolean($("#customerName")?.value.trim()&&normalizeKenyanPhone($("#customerPhone")?.value));
 const location=Boolean($("#customerLocation")?.value.trim()&&$("#customerDeliveryArea")?.value);
 steps.forEach(step=>step.classList.remove("active","complete"));
 if(location){steps[0].classList.add("complete");steps[1].classList.add("complete");steps[2].classList.add("active")}
 else if(details){steps[0].classList.add("complete");steps[1].classList.add("active")}
 else{steps[0].classList.add("active")}
}
["#customerName","#customerPhone","#customerLocation","#customerDeliveryArea"].forEach(selector=>$(selector)?.addEventListener("input",updateCheckoutGuide));
$("#customerDeliveryArea")?.addEventListener("change",updateCheckoutGuide);
function setDetectedLocation(location,area,coords=null){
 $("#customerLocation").value=location;
 $("#customerDeliveryArea").value=area;
 $("#detectLocationBtn").textContent=pendingOrder?"⌖ USE LOCATION & CONTINUE":"⌖ USE MY CURRENT LOCATION";
 $("#locationStatus").textContent=`Location detected: ${area==="nairobi"?"Within Nairobi":area==="kenya"?"Outside Nairobi, Kenya":area==="international"?"Outside Kenya":"Delivery area unknown"}`;
 if(coords)window.roblehUserLocation=coords;
 updateDeliveryFeePreview();
 updateGoogleMapOrigins(coords);
 updateCheckoutGuide();
 const c=customer(),phone=normalizeKenyanPhone(c.phone);
 if(!c.name||!phone){$("#accountStatus").textContent="Location detected. Enter your name and Kenyan phone number.";if(!c.name)$("#customerName")?.focus();else $("#customerPhone")?.focus();return}
 c.phone=phone;$("#customerPhone").value=phone;c.location=location;c.deliveryArea=area;
 localStorage.setItem("roblehCustomer",JSON.stringify(c));
 $("#accountStatus").className="small-note account-status account-status-success";
 $("#accountStatus").textContent=`✓ Location saved. Delivery fee: ${money(calculateDeliveryFee(area,pendingOrder?.items))}.`;
 if(pendingOrder){
  $("#accountStatus").textContent=c.name&&phone?"Location detected. Confirm your phone number and address, then continue to WhatsApp.":"Location detected. Enter your name and Kenyan phone number, then continue to WhatsApp.";
  $("#detectLocationBtn").textContent="⌖ UPDATE MY CURRENT LOCATION";
 }
 else{toast("Your location has been saved");closePanels()}
}

