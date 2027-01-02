"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Category = "all" | "breakfast" | "bbq" | "wraps" | "sides";
type Dish = { id:number; name:string; category:Exclude<Category,"all">; price:number; priceLabel?:string; note:string; image:string; featured?:boolean };

// Prices and names transcribed from the restaurant's supplied Instagram screenshot.
// Channay has two listed prices; the menu image does not explain the size distinction.
const dishes:Dish[] = [
  {id:1,name:"Channay",category:"breakfast",price:150,priceLabel:"Rs. 150 / 200",note:"A comforting breakfast favourite",image:"https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=640&q=72",featured:true},
  {id:2,name:"Halwa Puri",category:"breakfast",price:80,note:"A classic morning treat",image:"https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=640&q=72",featured:true},
  {id:3,name:"Egg",category:"breakfast",price:50,note:"A simple breakfast essential",image:"https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=640&q=72"},
  {id:4,name:"Tikka Boti · 5 pcs",category:"bbq",price:160,note:"Smoky, tender and full of flavour",image:"https://images.unsplash.com/photo-1603360946369-dc9bb6258143?auto=format&fit=crop&w=640&q=72",featured:true},
  {id:5,name:"Malai Boti · 5 pcs",category:"bbq",price:400,note:"A creamy, delicate BBQ favourite",image:"https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=640&q=72"},
  {id:6,name:"Kabab",category:"bbq",price:160,note:"A savoury grilled classic",image:"https://images.unsplash.com/photo-1529042410759-befb1204b468?auto=format&fit=crop&w=640&q=72"},
  {id:7,name:"Leg Piece",category:"bbq",price:350,note:"A hearty BBQ serving",image:"https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=72"},
  {id:8,name:"Swaad Special Grill Wrap",category:"wraps",price:690,note:"The house special wrap",image:"https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=640&q=72",featured:true},
  {id:9,name:"BBQ Wrap",category:"wraps",price:590,note:"A BBQ-inspired wrap",image:"https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=640&q=72"},
  {id:10,name:"Zinger Wrap",category:"wraps",price:450,note:"Crispy, satisfying and flavourful",image:"https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=640&q=72"},
  {id:11,name:"Zinger Burger",category:"wraps",price:380,note:"A crunchy burger favourite",image:"https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=640&q=72"},
  {id:12,name:"Zinger Cheese Burger",category:"wraps",price:450,note:"Zinger with a cheesy finish",image:"https://images.unsplash.com/photo-1553979459-d2229ba7433a?auto=format&fit=crop&w=640&q=72"},
  {id:13,name:"Nuggets · 5 pcs",category:"sides",price:200,note:"Golden bites for sharing",image:"https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=640&q=72"},
  {id:14,name:"Fries",category:"sides",price:150,priceLabel:"Rs. 150 / 250",note:"A classic side for every craving",image:"https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=640&q=72"},
  {id:15,name:"Lassi",category:"sides",price:200,note:"A cool, refreshing classic",image:"https://images.unsplash.com/photo-1553909489-cd47e0ef937f?auto=format&fit=crop&w=640&q=72"},
  {id:16,name:"Chai (Tea)",category:"sides",price:80,note:"A warm cup to complete the moment",image:"https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=640&q=72"},
];
const categories:{id:Category;label:string}[]=[{id:"all",label:"All favourites"},{id:"breakfast",label:"Morning"},{id:"bbq",label:"BBQ"},{id:"wraps",label:"Wraps & burgers"},{id:"sides",label:"Sides & drinks"}];
const money=(n:number)=>`Rs. ${n.toLocaleString("en-PK")}`;
const translations = {
  en: {},
  ur: {
    "Home":"ہوم","Our menu":"ہمارا مینیو","Our vibe":"ہمارا تعارف","Find us":"ہمیں تلاش کریں","Instagram ↗":"انسٹاگرام ↗","Your order":"آپ کا آرڈر",
    "A taste worth sharing":"ذائقہ جو سب کے ساتھ بانٹیں","Taste beyond":"ذائقہ جو توقعات سے بڑھ کر ہو","expectations.":"توقعات سے بھی بڑھ کر۔",
    "From soulful desi breakfasts to sizzling BBQ and loaded favourites — there's always something delicious waiting at Swaad.":"روایتی دیسی ناشتے سے لے کر مزیدار باربی کیو اور پسندیدہ کھانوں تک، سواڈ کیفے میں ہر ذائقے کے لیے کچھ خاص ہے۔",
    "Explore our menu":"مینو دیکھیں","Order on WhatsApp":"واٹس ایپ پر آرڈر کریں","THE SWAAD EXPERIENCE":"سواڈ کا ذائقہ","GOOD FOOD · GOOD MOOD":"اچھا کھانا · اچھا موڈ",
    "WELCOME TO SWAAD CAFE":"سواڈ کیفے میں خوش آمدید","Good food.":"مزیدار کھانا۔","Great moments.":"یادگار لمحات۔",
    "Whether it's a slow breakfast, an evening BBQ craving or a quick bite with friends, Swaad Cafe brings people together over flavours worth coming back for.":"چاہے پُرسکون ناشتہ ہو، شام کی باربی کیو کی طلب یا دوستوں کے ساتھ ہلکی پھلکی دعوت، سواڈ کیفے ذائقوں کے ذریعے سب کو قریب لاتا ہے۔",
    "Fresh cravings, familiar favourites":"تازہ ذائقے، پسندیدہ کھانے","A warm welcome in Mandi Bahauddin":"منڈی بہاؤالدین میں پُرتپاک استقبال",
    "FROM OUR KITCHEN TO YOUR TABLE":"ہمارے کچن سے آپ کی میز تک","Find your ":"اپنا پسندیدہ ","favourite.":"کھانا چنیں۔",
    "Explore the Swaad Cafe menu. Pick your craving, add it to your order and send it straight to us on WhatsApp.":"سواڈ کیفے کا مینیو دیکھیں، اپنی پسند کا کھانا منتخب کریں اور واٹس ایپ کے ذریعے آرڈر بھیجیں۔",
    "Menu updated from Swaad Cafe database":"مینو تازہ ترین معلومات کے ساتھ اپ ڈیٹ ہو گیا ہے","Loading latest menu…":"تازہ مینو لوڈ ہو رہا ہے…","Showing saved menu · database connection pending":"محفوظ شدہ مینو دکھایا جا رہا ہے",
    "All favourites":"تمام پسندیدہ","Morning":"ناشتہ","BBQ":"باربی کیو","Wraps & burgers":"رول اور برگر","Sides & drinks":"دیگر اشیاء اور مشروبات",
    "Add to order":"آرڈر میں شامل کریں","SW AAD PICK":"سواڈ کی خاص پسند","MENU PRICES SHOWN AS PROVIDED BY SWAAD CAFE · PLEASE CONFIRM AVAILABILITY WHEN ORDERING":"مینو کی قیمتیں سواڈ کیفے کی فراہم کردہ ہیں · آرڈر سے پہلے دستیابی کی تصدیق کریں",
    "A MORNING RITUAL, THE SWAAD WAY":"سواڈ کے انداز میں صبح کا آغاز","One breakfast.":"ایک ناشتہ۔","Endless flavours.":"بے شمار ذائقے۔",
    "Start the day with the comfort of desi favourites. Gather around, dig in and make the morning a little more special.":"دن کا آغاز اپنے پسندیدہ دیسی ناشتے سے کریں۔ ساتھ بیٹھیں، لطف اٹھائیں اور صبح کو خاص بنائیں۔",
    "Discover breakfast":"ناشتے کا مینیو دیکھیں","COME FIND YOUR TABLE":"آئیے، ہمارے مہمان بنیے","See you at ":"سواڈ میں آپ کا ","Swaad.":"انتظار رہے گا۔","Good food is closer than you think.":"مزیدار کھانا آپ کے قریب ہے۔",
    "FIND US":"ہمیں یہاں پائیں","Munshi Mohalla Chowk":"منشی محلہ چوک","Mandi Bahauddin 50400, Punjab, Pakistan":"منڈی بہاؤالدین 50400، پنجاب، پاکستان","Get directions ↗":"راستہ دیکھیں ↗",
    "CALL OR WHATSAPP":"کال یا واٹس ایپ","For orders and enquiries, get in touch with our team.":"آرڈر اور معلومات کے لیے ہماری ٹیم سے رابطہ کریں۔","Chat on WhatsApp ↗":"واٹس ایپ پر رابطہ کریں ↗",
    "FOLLOW THE FLAVOUR":"ہمیں فالو کریں","See our latest food, updates and cafe moments.":"ہمارے تازہ کھانوں اور کیفے کی جھلکیاں دیکھیں۔","Follow on Instagram ↗":"انسٹاگرام پر فالو کریں ↗",
    "Taste Beyond Expectations":"ذائقہ جو توقعات سے بڑھ کر ہو","Menu":"مینو","Location":"مقام","YOUR SELECTION":"آپ کا انتخاب","Your order is empty for now.":"آپ کا آرڈر ابھی خالی ہے۔","Find something delicious on the menu.":"مینو میں سے کچھ مزیدار منتخب کریں۔",
    "Subtotal":"کل رقم","Proceed to checkout →":"چیک آؤٹ کریں →","Customer details":"گاہک کی معلومات","Back":"واپس","Full name":"پورا نام","Your name":"آپ کا نام","Phone number":"فون نمبر","Order type":"آرڈر کی قسم","Pickup":"خود وصول کریں","Delivery":"گھر پہنچائیں","Delivery address":"ڈیلیوری کا پتہ","House, street, area":"مکان، گلی، علاقہ",
    "Special instructions (optional)":"اضافی ہدایات (اختیاری)","Any notes for the cafe?":"کیفے کے لیے کوئی ہدایت؟","Placing order…":"آرڈر بھیجا جا رہا ہے…","Place order · ":"آرڈر جمع کریں · ",
    "Order is saved securely. WhatsApp opens after successful submission for confirmation.":"آپ کا آرڈر محفوظ کر لیا جائے گا۔ تصدیق کے لیے واٹس ایپ کھل جائے گا۔",
    "Added to your order":"آپ کے آرڈر میں شامل کر دیا گیا","Add something delicious first":"پہلے مینیو سے کچھ منتخب کریں","Could not place order":"آرڈر جمع نہیں ہو سکا","Order failed. Please try again":"آرڈر ناکام ہو گیا، دوبارہ کوشش کریں",
    "A comforting breakfast favourite":"ناشتے کا مزیدار انتخاب","A classic morning treat":"صبح کا روایتی ذائقہ","A simple breakfast essential":"سادہ اور مزیدار ناشتہ",
    "Smoky, tender and full of flavour":"دھوئیں کی خوشبو، نرم اور ذائقے سے بھرپور","A creamy, delicate BBQ favourite":"ملائم اور کریمی باربی کیو","A savoury grilled classic":"مزیدار گرل کباب","A hearty BBQ serving":"باربی کیو کی بھرپور پلیٹ",
    "The house special wrap":"گھر کا خاص رول","A BBQ-inspired wrap":"باربی کیو ذائقے والا رول","Crispy, satisfying and flavourful":"کرکرا، مزیدار اور بھرپور ذائقہ","A crunchy burger favourite":"کرکرا اور پسندیدہ برگر","Zinger with a cheesy finish":"چیز کے ساتھ زنگر کا مزہ",
    "Golden bites for sharing":"بانٹ کر کھانے کے لیے سنہری نگٹس","A classic side for every craving":"ہر کھانے کے ساتھ بہترین فرائز","A cool, refreshing classic":"ٹھنڈی اور تازگی بخش لسی","A warm cup to complete the moment":"اس لمحے کو مکمل کرتی گرم چائے",
    "Freshly prepared at Swaad Cafe":"سواڈ کیفے میں تازہ تیار کیا گیا",
    "Paratha Roll":"پراٹھا رول","Channay":"چھولے","Halwa Puri":"حلوہ پوری","Egg":"انڈا","Tikka Boti · 5 pcs":"تکہ بوٹی · ۵ عدد","Malai Boti · 5 pcs":"ملائی بوٹی · ۵ عدد","Kabab":"کباب","Leg Piece":"چکن لیگ پیس","Swaad Special Grill Wrap":"سواڈ اسپیشل گرل رول","BBQ Wrap":"باربی کیو رول","Zinger Wrap":"زنگر رول","Zinger Burger":"زنگر برگر","Zinger Cheese Burger":"زنگر چیز برگر","Nuggets · 5 pcs":"نگٹس · ۵ عدد","Fries":"فرائز","Lassi":"لسی","Chai (Tea)":"چائے"
  }
} as const;

const whatsapp="923111153101";

export default function HomePage(){
  const [menuItems,setMenuItems]=useState<Dish[]>(dishes);
  const [menuStatus,setMenuStatus]=useState<"loading"|"live"|"fallback">("loading");
  const [filter,setFilter]=useState<Category>("all");
  const [language,setLanguage]=useState<"en"|"ur">("en");
  const t=(value:string)=>language==="ur"?(translations.ur as Record<string,string>)[value]||value:value;
  const [cart,setCart]=useState<Record<number,number>>({});
  const [cartReady,setCartReady]=useState(false);
  const [cartOpen,setCartOpen]=useState(false);
  const [menuOpen,setMenuOpen]=useState(false);
  const [toast,setToast]=useState("");
  const [checkoutOpen,setCheckoutOpen]=useState(false);
  const [submitting,setSubmitting]=useState(false);
  const logoTapCount = useRef(0);
  const logoTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [customer,setCustomer]=useState({name:"",phone:"",fulfillment:"pickup",address:"",notes:""});
  function handleLogoTap(event:React.MouseEvent<HTMLAnchorElement>){
    event.preventDefault();
    logoTapCount.current += 1;
    if(logoTapTimer.current) clearTimeout(logoTapTimer.current);
    if(logoTapCount.current >= 5){
      logoTapCount.current = 0;
      window.location.assign("/admin");
      return;
    }
    logoTapTimer.current = setTimeout(()=>{logoTapCount.current=0},3000);
    window.location.hash = "home";
  }
  useEffect(()=>{
    const saved=window.localStorage.getItem("swaad-cafe-cart");
    if(saved){try{setCart(JSON.parse(saved) as Record<number,number>)}catch{window.localStorage.removeItem("swaad-cafe-cart")}}
    setCartReady(true);
  },[]);
  useEffect(()=>{if(cartReady)window.localStorage.setItem("swaad-cafe-cart",JSON.stringify(cart))},[cart,cartReady]);
  useEffect(()=>{document.documentElement.lang=language==="ur"?"ur":"en";document.documentElement.dir=language==="ur"?"rtl":"ltr";document.body.dataset.language=language;window.localStorage.setItem("swaad-cafe-language",language)},[language]);
  useEffect(()=>{
    let active=true;
    // Use a server-side catalogue endpoint so customer reads do not depend on anonymous RLS policies.
    fetch("/api/menu",{cache:"no-store"})
      .then(async response=>{if(!response.ok)throw new Error("Menu request failed");return response.json()})
      .then((rows:Array<{id:number;name:string;category:Exclude<Category,"all">;price:number;is_available:boolean}>)=>{
        if(!active||!Array.isArray(rows)||!rows.length)return;
        const byId=new Map(dishes.map(d=>[d.id,d]));
        setMenuItems(rows.map(row=>{
          const base=byId.get(row.id===17?1:row.id===18?14:row.id);
          const image=/paratha\s*roll/i.test(row.name)?"/images/paratha-roll.jpg":(base?.image||dishes[0].image);
          return {id:row.id,name:row.name.replace(/ \(Rs\. \d+\)/,""),category:row.category,price:row.price,note:base?.note||"Freshly prepared at Swaad Cafe",image,featured:base?.featured};
        }));
        setMenuStatus("live");
      }).catch(()=>{if(active)setMenuStatus("fallback")});
    return ()=>{active=false};
  },[]);
  const visible=useMemo(()=>menuItems.filter(d=>filter==="all"||d.category===filter),[filter,menuItems]);
  const entries=menuItems.filter(d=>(cart[d.id]||0)>0);
  const count=entries.reduce((n,d)=>n+(cart[d.id]||0),0);
  const total=entries.reduce((n,d)=>n+d.price*(cart[d.id]||0),0);
  function notify(s:string){setToast(t(s));window.setTimeout(()=>setToast(""),2200)}
  function add(id:number){setCart(p=>({...p,[id]:(p[id]||0)+1}));notify("Added to your order")}
  function qty(id:number,delta:number){setCart(p=>({...p,[id]:Math.max(0,(p[id]||0)+delta)}))}
  function order(){if(!count){notify("Add something delicious first");return}setCheckoutOpen(true)}
  async function submitOrder(){setSubmitting(true);try{
    const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...customer,items:entries.map(d=>({id:d.id,quantity:cart[d.id]}))})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not place order");
    setCart({});setCheckoutOpen(false);setCartOpen(false);setCustomer({name:"",phone:"",fulfillment:"pickup",address:"",notes:""});
    notify("Order received! Ref: "+String(data.orderId).slice(0,8).toUpperCase());
    const message="Assalam-o-Alaikum Swaad Cafe! I placed order #"+data.orderId+". Please confirm. Name: "+customer.name+", Phone: "+customer.phone+". ";
    window.open("https://wa.me/"+whatsapp+"?text="+encodeURIComponent(message),"_blank","noopener,noreferrer");
  }catch(error){notify(error instanceof Error?error.message:"Order failed. Please try again")}finally{setSubmitting(false)}}
  return <>
    <div className="topline"><span>MANDI BAHAUDDIN</span><span className="topline-center">Taste Beyond Expectations ✦</span><a href="tel:+923111153101">CALL 0311-1153101</a></div>
    <header className="header"><a className="logo" href="#home" onClick={handleLogoTap} aria-label="Swaad Cafe home"><img className="logo-image" src="/swaad-logo.png" alt="Swaad Cafe logo"/><span className="logo-type"><b>Swaad</b><small>CAFE · RESTAURANT</small></span></a><button className="mobile-menu" onClick={()=>setMenuOpen(v=>!v)} aria-label="Toggle menu">☰</button><nav className={menuOpen?"nav open":"nav"}><a href="#home" onClick={()=>setMenuOpen(false)}>{t("Home")}</a><a href="#menu" onClick={()=>setMenuOpen(false)}>{t("Our menu")}</a><a href="#about" onClick={()=>setMenuOpen(false)}>{t("Our vibe")}</a><a href="#visit" onClick={()=>setMenuOpen(false)}>{t("Find us")}</a></nav><div className="header-actions"><button className="language-toggle" onClick={()=>setLanguage(v=>v==="en"?"ur":"en")} aria-label="Switch language">{language==="en"?"اردو":"English"}</button><a className="instagram" href="https://www.instagram.com/swaadcafembdin/" target="_blank" rel="noreferrer">{t("Instagram ↗")}</a><button className="order-button" onClick={()=>setCartOpen(true)}>{t("Your order")} <span>{count}</span></button></div></header>
    <main>
      <section className="hero" id="home"><div className="hero-photo"><picture><source media="(max-width: 720px)" srcSet="https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=900&q=72"/><img src="https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=1800&q=76" alt="" width="1800" height="1200" fetchPriority="high" loading="eager" decoding="async"/></picture></div><div className="hero-content"><div className="hero-kicker"><i/> {t("A taste worth sharing")} <i/></div><h1>{t("Taste beyond")}<br/><em>{t("expectations.")}</em></h1><p>{t("From soulful desi breakfasts to sizzling BBQ and loaded favourites — there's always something delicious waiting at Swaad.")}</p><div className="hero-ctas"><a href="#menu" className="gold-button">{t("Explore our menu")} <span>↗</span></a><a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="outline-button">{t("Order on WhatsApp")}</a></div></div><div className="hero-seal"><span>{t("THE SWAAD EXPERIENCE")}</span><b>صواد</b><small>{t("GOOD FOOD · GOOD MOOD")}</small></div><div className="hero-bottom"><span>01 / A LITTLE MORE SWAAD</span><span>SCROLL TO EXPLORE ↓</span></div></section>
      <section className="intro" id="about"><div className="intro-image"><img src="https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=900&q=75" alt="Traditional breakfast served with care" width="900" height="1100" loading="lazy" decoding="async"/><span className="image-label">MADE TO BE SHARED</span></div><div className="intro-copy"><div className="eyebrow">{t("WELCOME TO SWAAD CAFE")}</div><h2>{t("Good food.")}<br/><em>{t("Great moments.")}</em></h2><p>{t("Whether it's a slow breakfast, an evening BBQ craving or a quick bite with friends, Swaad Cafe brings people together over flavours worth coming back for.")}</p><div className="intro-line"><span>01</span><b>{t("Fresh cravings, familiar favourites")}</b></div><div className="intro-line"><span>02</span><b>{t("A warm welcome in Mandi Bahauddin")}</b></div></div></section>
      <section className="menu-section" id="menu"><div className="section-head"><div><div className="eyebrow">{t("FROM OUR KITCHEN TO YOUR TABLE")}</div><h2>{t("Find your ")}<em>{t("favourite.")}</em></h2></div><p>{t("Explore the Swaad Cafe menu. Pick your craving, add it to your order and send it straight to us on WhatsApp.")}</p></div><div className="menu-sync-note" aria-live="polite">{menuStatus==="live"?t("Menu updated from Swaad Cafe database"):menuStatus==="loading"?t("Loading latest menu…"):t("Showing saved menu · database connection pending")}</div><div className="filters">{categories.map(c=><button key={c.id} onClick={()=>setFilter(c.id)} className={filter===c.id?"filter active":"filter"}>{t(c.label)}</button>)}</div><div className="menu-grid">{visible.map((d,i)=><article className="food-card" key={d.id}><div className="food-photo"><img src={d.image} alt={d.name} width="640" height="480" loading="lazy" decoding="async" onError={event=>{const image=event.currentTarget;if(!image.src.endsWith("/images/menu-placeholder.svg"))image.src="/images/menu-placeholder.svg"}}/><span className="food-index">{String(i+1).padStart(2,"0")}</span>{d.featured&&<span className="featured">{t("SW AAD PICK")}</span>}</div><div className="food-info"><div className="food-title"><h3>{t(d.name)}</h3><b>{d.priceLabel||money(d.price)}</b></div><p>{t(d.note)}</p><button className="add-button" onClick={()=>add(d.id)}>{t("Add to order")} <span>+</span></button></div></article>)}</div><div className="menu-footnote">{t("MENU PRICES SHOWN AS PROVIDED BY SWAAD CAFE · PLEASE CONFIRM AVAILABILITY WHEN ORDERING")}</div></section>
      <section className="feature"><div className="feature-image"><img src="https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=900&q=75" alt="Freshly prepared breakfast at Swaad Cafe" width="900" height="700" loading="lazy" decoding="async"/></div><div className="feature-copy"><div className="eyebrow">{t("A MORNING RITUAL, THE SWAAD WAY")}</div><h2>{t("One breakfast.")}<br/><em>{t("Endless flavours.")}</em></h2><p>{t("Start the day with the comfort of desi favourites. Gather around, dig in and make the morning a little more special.")}</p><a href="#menu" className="gold-button">{t("Discover breakfast")} <span>↗</span></a></div></section>
      <section className="visit" id="visit"><div className="visit-heading"><div className="eyebrow">{t("COME FIND YOUR TABLE")}</div><h2>{t("See you at ")}<em>{t("Swaad.")}</em></h2><p>{t("Good food is closer than you think.")}</p></div><div className="visit-grid"><div className="visit-card"><span className="visit-icon">⌖</span><small>{t("FIND US")}</small><b>{t("Munshi Mohalla Chowk")}</b><p>{t("Mandi Bahauddin 50400, Punjab, Pakistan")}</p><a href="https://www.google.com/maps/search/?api=1&query=Munshi+Mohalla+Chowk+Mandi+Bahauddin" target="_blank" rel="noreferrer">{t("Get directions ↗")}</a></div><div className="visit-card"><span className="visit-icon">☎</span><small>{t("CALL OR WHATSAPP")}</small><b>0311-1153101</b><p>{t("For orders and enquiries, get in touch with our team.")}</p><a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">{t("Chat on WhatsApp ↗")}</a></div><div className="visit-card"><span className="visit-icon">◎</span><small>{t("FOLLOW THE FLAVOUR")}</small><b>@swaadcafembdin</b><p>{t("See our latest food, updates and cafe moments.")}</p><a href="https://www.instagram.com/swaadcafembdin/" target="_blank" rel="noreferrer">{t("Follow on Instagram ↗")}</a></div></div></section>
    </main>
    <footer className="footer"><a className="logo footer-logo" href="#home" onClick={handleLogoTap}><img className="logo-image" src="/swaad-logo.png" alt="Swaad Cafe logo"/><span className="logo-type"><b>Swaad</b><small>CAFE · RESTAURANT</small></span></a><p>“{t("Taste Beyond Expectations")}”</p><div className="footer-links"><a href="#menu">{t("Menu")}</a><a href="#visit">{t("Location")}</a><a href="https://www.instagram.com/swaadcafembdin/" target="_blank" rel="noreferrer">Instagram ↗</a></div><small suppressHydrationWarning>© {new Date().getFullYear()} SWAAD CAFE · MANDI BAHAUDDIN</small></footer>
    <div className={cartOpen?"cart-backdrop show":"cart-backdrop"} onMouseDown={e=>{if(e.target===e.currentTarget)setCartOpen(false)}}><aside className="cart"><div className="cart-head"><div><small>{t("YOUR SELECTION")}</small><h2>{t("Your order")}</h2></div><button onClick={()=>setCartOpen(false)} aria-label="Close cart">×</button></div><div className="cart-items">{entries.length?entries.map(d=><div className="cart-row" key={d.id}><div><b>{t(d.name)}</b><small>{money(d.price)} {language==="ur"?"فی عدد":"each"}</small></div><div className="quantity"><button onClick={()=>qty(d.id,-1)}>−</button><span>{cart[d.id]}</span><button onClick={()=>qty(d.id,1)}>+</button></div></div>):<p className="empty">{t("Your order is empty for now.")}<br/>{t("Find something delicious on the menu.")}</p>}</div><div className="cart-total"><span>{t("Subtotal")}</span><b>{money(total)}</b></div>{!checkoutOpen?<button className="gold-button checkout" onClick={order} disabled={!count}>{t("Proceed to checkout →")}</button>:<form className="checkout-form" onSubmit={e=>{e.preventDefault();submitOrder()}}><div className="checkout-form-head"><b>{t("Customer details")}</b><button type="button" onClick={()=>setCheckoutOpen(false)}>{t("Back")}</button></div><label>{t("Full name")}<input required minLength={2} maxLength={100} value={customer.name} onChange={e=>setCustomer({...customer,name:e.target.value})} placeholder={t("Your name")}/></label><label>{t("Phone number")}<input required type="tel" minLength={7} maxLength={30} value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})} placeholder="03xx xxxxxxx"/></label><label>{t("Order type")}<select value={customer.fulfillment} onChange={e=>setCustomer({...customer,fulfillment:e.target.value})}><option value="pickup">{t("Pickup")}</option><option value="delivery">{t("Delivery")}</option></select></label>{customer.fulfillment==="delivery"&&<label>{t("Delivery address")}<textarea required minLength={8} value={customer.address} onChange={e=>setCustomer({...customer,address:e.target.value})} placeholder={t("House, street, area")}/></label>}<label>{t("Special instructions (optional)")}<textarea maxLength={500} value={customer.notes} onChange={e=>setCustomer({...customer,notes:e.target.value})} placeholder={t("Any notes for the cafe?")}/></label><button className="gold-button checkout" disabled={submitting}>{submitting?t("Placing order…"):t("Place order · ")+money(total)}</button><p className="cart-note">{t("Order is saved securely. WhatsApp opens after successful submission for confirmation.")}</p></form>}</aside></div>
    <div className={toast?"toast show":"toast"} role="status">{toast}</div>
  </>;
}
