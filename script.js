

const API_ALL = "https://openapi.programming-hero.com/api/plants";
const API_CATEGORIES = "https://openapi.programming-hero.com/api/categories";
const API_BY_CATEGORY = (id) => `https://openapi.programming-hero.com/api/category/${id}`;
const API_DETAIL = (id) => `https://openapi.programming-hero.com/api/plant/${id}`;

const categoriesContainer = document.getElementById("categories");
const plantsContainer = document.getElementById("plants-container");
const cartList = document.getElementById("cart-list");
const totalPriceElement = document.getElementById("total-price");

let cart = [];           
let total = 0;
const CURRENCY = "৳";




const normalizePlant = (p) => ({
  id:       p?.plantId ?? p?.plant_id ?? p?.id ?? null,
  name:     p?.plantName ?? p?.name ?? p?.title ?? "Unnamed",
  image:    p?.image ?? p?.img ?? "",
  price:    Number(p?.price ?? p?.cost ?? 0),
  short:    p?.shortDescription ?? p?.short_description ?? p?.description ?? "",
  category: p?.category ?? p?.category_name ?? ""
});




const showSpinner = () => {
  plantsContainer.innerHTML = `<div class="spinner">Loading...</div>`;
};





const setActiveButton = (btn) => {
  document.querySelectorAll(".category-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  else {
    const first = categoriesContainer.querySelector(".category-btn");
    if (first) first.classList.add("active");
  }
};






async function loadCategories() {
  try {
    const res = await fetch(API_CATEGORIES);
    const data = await res.json();

    

    const raw = data?.categories ?? data?.data ?? [];
    const cats = raw.map(c => ({
      id: c?.category_id ?? c?.id,
      name: c?.category ?? c?.category_name ?? c?.name
    })).filter(x => x.id && x.name);

    

    categoriesContainer.innerHTML = `
      <h3 class="cat-title">Categories</h3>
      <div class="category-list"></div>
    `;
    const listWrap = categoriesContainer.querySelector(".category-list");

    

    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "category-btn btn active"; 
    allBtn.textContent = "All Trees";
    allBtn.addEventListener("click", () => {
      loadPlants(null, allBtn);
    });
    listWrap.appendChild(allBtn);

    
    cats.forEach(cat => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "category-btn btn";
      b.textContent = cat.name;
      b.addEventListener("click", () => loadPlants(cat.id, b));
      listWrap.appendChild(b);
    });

    
    setActiveButton(allBtn);
  } catch (err) {
    console.error("Failed to load categories:", err);
    categoriesContainer.innerHTML = `<h3 class="cat-title">Categories</h3><p>Failed to load</p>`;
  }
}





async function loadPlants(categoryId = null, activeBtn = null) {
  showSpinner();
  try {
    const url = categoryId ? API_BY_CATEGORY(categoryId) : API_ALL;
    const res = await fetch(url);
    const data = await res.json();

    

    const rawList = data?.plants ?? data?.data ?? [];
    const plants = rawList.map(normalizePlant);

    setActiveButton(activeBtn);   
    displayPlants(plants);
  } catch (err) {
    console.error("Failed to load plants:", err);
    plantsContainer.innerHTML = `<p>Failed to load plants.</p>`;
  }
}






function displayPlants(plants) {
  plantsContainer.innerHTML = ""; 

  if (!plants || plants.length === 0) {
    plantsContainer.innerHTML = `<p>No plants available in this category.</p>`;
    return;
  }

  plants.forEach(pl => {
    // create card container
    const card = document.createElement("div");
    card.className = "card";

    // image
    const img = document.createElement("img");
    img.src = pl.image || "https://via.placeholder.com/600x400?text=No+Image";
    img.alt = pl.name;
    img.onerror = () => { img.src = "https://via.placeholder.com/600x400?text=No+Image"; };

    // card body
    const body = document.createElement("div");
    body.className = "card-body";

    // title clickable to show details
    const title = document.createElement("h3");
    title.textContent = pl.name;
    title.style.cursor = "pointer";
    title.addEventListener("click", () => showPlantDetails(pl.id));

    // short desc
    const desc = document.createElement("p");
    desc.textContent = pl.short ? (pl.short.length > 100 ? pl.short.slice(0, 100) + "..." : pl.short) : "";

    // info row (category tag left, price right)
    const info = document.createElement("div");
    info.className = "info";
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = pl.category;
    const price = document.createElement("span");
    price.className = "price";
    price.textContent = `${CURRENCY}${pl.price}`;
    info.appendChild(tag);
    info.appendChild(price);

    // add to cart button
    const addBtn = document.createElement("button");
    addBtn.className = "btn add-to-cart";
    addBtn.textContent = "Add to Cart";
    addBtn.addEventListener("click", () => addToCart(pl));

    // assemble card
    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(info);
    body.appendChild(addBtn);

    card.appendChild(img);
    card.appendChild(body);

    plantsContainer.appendChild(card);
  });
}




async function showPlantDetails(id) {
  if (!id) { alert("No ID for this plant"); return; }
  try {
    const res = await fetch(API_DETAIL(id));
    const data = await res.json();

    // Many endpoints return
    const raw = data?.plant ?? data?.data ?? data;
    const plant = {
      name: raw?.plantName ?? raw?.name ?? raw?.title ?? "Unknown",
      image: raw?.image ?? raw?.img ?? "",
      desc: raw?.description ?? raw?.shortDescription ?? raw?.short_description ?? ""
    };

    // // build modal
    // const modal = document.createElement("div");
    // modal.className = "modal";
    // modal.innerHTML = `
    //   <div class="modal-content">
    //     <button class="modal-close" aria-label="Close">&times;</button>
    //     <h2>${plant.name}</h2>
    //     <img src="${plant.image || 'https://via.placeholder.com/600x300?text=No+Image'}" alt="${plant.name}" style="width:100%;max-height:260px;object-fit:cover;border-radius:8px;">
    //     <p>${plant.desc}</p>
    //   </div>
    // `;
    // document.body.appendChild(modal);

    // // close handlers
    // modal.querySelector(".modal-close").addEventListener("click", () => modal.remove());
    // modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });

  } 
  catch (err) {
    console.error("Failed to load detail:", err);
    alert("Failed to load plant details.");
  }
}




function addToCart(plant) {
  // If item already exists, increment qty
  const existing = cart.find(i => i.name === plant.name);
  if (existing) existing.qty += 1;
  else cart.push({ name: plant.name, price: plant.price, qty: 1 });

  updateCart();
}

function removeFromCart(index) {
  if (index < 0 || index >= cart.length) return;
  cart.splice(index, 1);
  updateCart();
}

function updateCart() {
  cartList.innerHTML = "";
  total = 0;

  cart.forEach((it, idx) => {
    total += it.price * it.qty;
    const li = document.createElement("li");
    li.className = "cart-item";
    li.innerHTML = `
      <div class="item-info">
        <div class="item-name">${it.name}</div>
        <div class="item-meta">${CURRENCY}${it.price} × ${it.qty}</div>
      </div>
      <div class="item-actions">
        <div class="item-sum">${CURRENCY}${(it.price * it.qty).toFixed(2)}</div>
        <button class="remove-btn" aria-label="Remove">❌</button>
      </div>
    `;
    // attach remove handler
    li.querySelector(".remove-btn").addEventListener("click", () => removeFromCart(idx));
    cartList.appendChild(li);
  });

  totalPriceElement.textContent = total.toFixed(2);
}



//    Init page

loadCategories();        
loadPlants(null, null);    



