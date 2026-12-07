
import { useState, useEffect, useRef } from "react";
import { signOut } from "firebase/auth";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import { createWorker } from "tesseract.js";
import { auth, db } from "../firebase";
import { getExpiryInfo, getTodayDate } from "./expiryUtils";
import { enableNotifications } from "../notification";
import "../App.css";

const recipes = [
  {
    name: "Palak Paneer",
    image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600",
    time: "30 minutes",
    ingredients: [
      "2 cups spinach", "150g paneer", "1 onion, chopped", "2 tomatoes",
      "1 tsp ginger-garlic paste", "1/2 tsp turmeric powder",
      "1 tsp garam masala", "2 tbsp oil", "Salt to taste"
    ],
    steps: [
      "Wash the spinach and boil it for 2–3 minutes.",
      "Cool the spinach and blend it into a smooth paste.",
      "Heat oil in a pan and sauté chopped onions.",
      "Add ginger-garlic paste and tomatoes. Cook until soft.",
      "Add turmeric, salt and garam masala.",
      "Add the spinach paste and cook for 5 minutes.",
      "Add paneer cubes and simmer for another 5 minutes.",
      "Serve hot with roti or rice."
    ]
  },
  {
    name: "Vegetable Pulao",
    image: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=600",
    time: "25 minutes",
    ingredients: [
      "1 cup basmati rice", "1/2 cup carrots", "1/2 cup green peas",
      "1 onion", "1 potato", "1 tsp ginger-garlic paste",
      "1 tsp pulao masala", "2 tbsp oil", "2 cups water", "Salt to taste"
    ],
    steps: [
      "Wash and soak the rice for 15 minutes.",
      "Heat oil in a pressure cooker.",
      "Add onions and sauté until golden.",
      "Add ginger-garlic paste and mixed vegetables.",
      "Add pulao masala and salt.",
      "Add soaked rice and water.",
      "Pressure cook for 2 whistles.",
      "Allow the pressure to release and serve hot."
    ]
  },
  {
    name: "Tomato Rasam",
    image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600",
    time: "20 minutes",
    ingredients: [
      "3 tomatoes", "1 tsp rasam powder", "1/2 tsp turmeric powder",
      "1 tsp cumin seeds", "1 tsp mustard seeds", "2 garlic cloves",
      "Curry leaves", "Small piece of tamarind", "2 cups water", "Salt to taste"
    ],
    steps: [
      "Chop the tomatoes and crush the garlic.",
      "Soak tamarind in warm water and extract its juice.",
      "Boil tomatoes with turmeric and tamarind water.",
      "Add rasam powder, salt and water.",
      "Simmer for 8–10 minutes.",
      "Heat oil separately and add mustard, cumin and curry leaves.",
      "Pour the tempering into the rasam.",
      "Serve hot with steamed rice."
    ]
  },
  {
    name: "Spinach Dal",
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=600",
    time: "30 minutes",
    ingredients: [
      "1/2 cup toor dal", "1 cup spinach", "1 onion", "1 tomato",
      "2 green chillies", "1/2 tsp turmeric powder", "1 tsp mustard seeds",
      "1 tsp cumin seeds", "2 garlic cloves", "Salt to taste"
    ],
    steps: [
      "Wash the toor dal thoroughly.",
      "Pressure cook dal with turmeric and water until soft.",
      "Heat oil in a pan and add mustard and cumin seeds.",
      "Add garlic, onions and green chillies.",
      "Add chopped tomatoes and cook until soft.",
      "Add chopped spinach and cook until wilted.",
      "Mix in the cooked dal and salt.",
      "Simmer for 5 minutes and serve with rice."
    ]
  }
];

const foodImages = {
  hero: "https://images.unsplash.com/photo-1547592180-85f173990554?w=1000",
  salad: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600",
  vegetables: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600",
};

function getDaysRemaining(expiryDate) {
  if (!expiryDate) return null;
  const today = new Date(`${getTodayDate()}T12:00:00`);
  const expiry = new Date(`${expiryDate}T12:00:00`);
  return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
}

function createGrocery(name, purchaseDate) {
  const expiryInfo = getExpiryInfo(name, purchaseDate);
  return {
    name,
    purchaseDate,
    used: false,
    trackExpiry: expiryInfo.trackExpiry,
    expiryDate: expiryInfo.expiryDate,
    days: expiryInfo.trackExpiry
      ? getDaysRemaining(expiryInfo.expiryDate)
      : null,
    detail: expiryInfo.trackExpiry
      ? "Expiry tracking enabled"
      : "Pantry item · No expiry reminders",
    emoji: "🛒",
    createdAt: Date.now(),
  };
}

async function enhanceReceiptImage(file) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.max(2, Math.min(3, 2400 / image.width));

  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);

  const context = canvas.getContext("2d", {
    willReadFrequently: true,
  });

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const imageData = context.getImageData(
    0,
    0,
    canvas.width,
    canvas.height
  );

  const pixels = imageData.data;

  for (let i = 0; i < pixels.length; i += 4) {
    const gray =
      0.299 * pixels[i] +
      0.587 * pixels[i + 1] +
      0.114 * pixels[i + 2];

    const enhanced = Math.max(
      0,
      Math.min(255, (gray - 128) * 1.5 + 128)
    );

    pixels[i] = enhanced;
    pixels[i + 1] = enhanced;
    pixels[i + 2] = enhanced;
  }

  context.putImageData(imageData, 0, 0);
  return canvas;
}

const groceryCatalog = [
  { name: "Cooking Oil", aliases: ["cooking oil", "cookingoil"] },
  { name: "Sunflower Oil", aliases: ["sunflower oil", "sunfloweroil"] },
  { name: "Groundnut Oil", aliases: ["groundnut oil", "groundnutoil"] },
  { name: "Mustard Oil", aliases: ["mustard oil", "mustardoil"] },
  { name: "Olive Oil", aliases: ["olive oil", "oliveoil"] },
  { name: "Milk Toned", aliases: ["milk toned", "toned milk"] },
  { name: "Milk", aliases: ["milk"] },
  { name: "Wheat Flour", aliases: ["wheat flour", "wheatflour"] },
  { name: "Besan", aliases: ["besan", "gram flour"] },
  { name: "Maida", aliases: ["maida"] },
  { name: "Atta", aliases: ["atta", "aata"] },
  { name: "Basmati Rice", aliases: ["basmati rice", "basmatirice"] },
  { name: "Rice", aliases: ["rice"] },
  { name: "Brown Rice", aliases: ["brown rice", "brownrice"] },
  { name: "Toor Dal", aliases: ["toor dal", "toordal", "tur dal"] },
  { name: "Moong Dal", aliases: ["moong dal", "moongdal"] },
  { name: "Masoor Dal", aliases: ["masoor dal", "masoordal"] },
  { name: "Chana Dal", aliases: ["chana dal", "chanadal"] },
  { name: "Urad Dal", aliases: ["urad dal", "uraddal"] },
  { name: "Dal", aliases: ["dal"] },
  { name: "Sugar", aliases: ["sugar"] },
  { name: "Jaggery", aliases: ["jaggery"] },
  { name: "Salt", aliases: ["salt"] },
  { name: "Tea", aliases: ["tea"] },
  { name: "Coffee", aliases: ["coffee"] },
  { name: "Tomatoes", aliases: ["tomatoes", "tomato"] },
  { name: "Onions", aliases: ["onions", "onion"] },
  { name: "Potatoes", aliases: ["potatoes", "potato"] },
  { name: "Bananas", aliases: ["bananas", "banana"] },
  { name: "Apples", aliases: ["apples", "apple"] },
  { name: "Oranges", aliases: ["oranges", "orange"] },
  { name: "Mangoes", aliases: ["mangoes", "mango"] },
  { name: "Grapes", aliases: ["grapes", "grape"] },
  { name: "Spinach", aliases: ["spinach"] },
  { name: "Coriander", aliases: ["coriander"] },
  { name: "Mint", aliases: ["mint"] },
  { name: "Carrots", aliases: ["carrots", "carrot"] },
  { name: "Cabbage", aliases: ["cabbage"] },
  { name: "Cauliflower", aliases: ["cauliflower"] },
  { name: "Brinjal", aliases: ["brinjal", "eggplant"] },
  { name: "Capsicum", aliases: ["capsicum"] },
  { name: "Green Peas", aliases: ["green peas", "greenpeas"] },
  { name: "Green Chillies", aliases: ["green chillies", "green chillis"] },
  { name: "Cucumber", aliases: ["cucumber"] },
  { name: "Lemon", aliases: ["lemon", "lemons"] },
  { name: "Ginger", aliases: ["ginger"] },
  { name: "Garlic", aliases: ["garlic"] },
  { name: "Bread", aliases: ["bread"] },
  { name: "Eggs", aliases: ["eggs", "egg"] },
  { name: "Butter", aliases: ["butter"] },
  { name: "Cheese", aliases: ["cheese"] },
  { name: "Curd", aliases: ["curd"] },
  { name: "Yogurt", aliases: ["yogurt"] },
  { name: "Paneer", aliases: ["paneer"] },
  { name: "Biscuits", aliases: ["biscuits", "biscuit"] },
  { name: "Noodles", aliases: ["noodles", "noodle"] },
  { name: "Pasta", aliases: ["pasta"] },
  { name: "Oats", aliases: ["oats"] },
  { name: "Cornflakes", aliases: ["cornflakes"] },
  { name: "Peanuts", aliases: ["peanuts", "peanut"] },
  { name: "Almonds", aliases: ["almonds", "almond"] },
  { name: "Cashews", aliases: ["cashews", "cashew"] },
  { name: "Raisins", aliases: ["raisins", "raisin"] },
  { name: "Turmeric Powder", aliases: ["turmeric powder", "turmericpowder"] },
  { name: "Chilli Powder", aliases: ["chilli powder", "chillipowder"] },
  { name: "Cumin Seeds", aliases: ["cumin seeds", "cuminseeds"] },
  { name: "Mustard Seeds", aliases: ["mustard seeds", "mustardseeds"] },
  { name: "Coriander Powder", aliases: ["coriander powder", "corianderpowder"] },
  { name: "Garam Masala", aliases: ["garam masala", "garammasala"] },
  { name: "Black Pepper", aliases: ["black pepper", "blackpepper"] },
  { name: "Cardamom", aliases: ["cardamom"] },
  { name: "Cinnamon", aliases: ["cinnamon"] },
  { name: "Cloves", aliases: ["cloves"] },
  { name: "Sambar Powder", aliases: ["sambar powder", "sambarpowder"] },
  { name: "Rasam Powder", aliases: ["rasam powder", "rasampowder"] },
];

function correctOCRText(text) {
  return text
    .replace(/[₹$€£]/g, " ")
    .replace(/\b0il\b/gi, "oil")
    .replace(/\b0nion\b/gi, "onion")
    .replace(/\btomat0\b/gi, "tomato")
    .replace(/\bbanan[a4]s?\b/gi, "bananas")
    .replace(/\batt[a4]\b/gi, "atta")
    .replace(/\bdiscos?\b/gi, "biscuits")
    .replace(/\s+/g, " ")
    .trim();
}

function extractGroceryProducts(rawLines) {
  const found = new Map();

  const products = [...groceryCatalog].sort(
    (a, b) =>
      Math.max(...b.aliases.map((x) => x.length)) -
      Math.max(...a.aliases.map((x) => x.length))
  );

  rawLines.forEach((originalLine) => {
    const line = correctOCRText(originalLine).toLowerCase();

    if (!line || !/[a-z]/i.test(line)) return;

    const normalizedLine = line.replace(/[^a-z0-9]/g, "");

    products.forEach((product) => {
      const matched = product.aliases.some((alias) => {
        const normalizedAlias = alias.replace(/[^a-z0-9]/g, "");
        const escaped = alias.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        );

        const boundaryMatch = new RegExp(
          `(^|[^a-z])${escaped}($|[^a-z])`,
          "i"
        ).test(line);

        const joinedMatch =
          normalizedAlias.length >= 5 &&
          normalizedLine.includes(normalizedAlias);

        return boundaryMatch || joinedMatch;
      });

      if (matched && !found.has(product.name.toLowerCase())) {
        found.set(product.name.toLowerCase(), product.name);
      }
    });
  });

  return [...found.values()];
}

function removeExistingGroceries(detected, existing) {
  const existingNames = new Set(
    existing.map((item) => item.name.toLowerCase())
  );

  return detected.filter(
    (name) => !existingNames.has(name.toLowerCase())
  );
}

function Dashboard({ user }) {
  const [activeTab, setActiveTab] = useState("home");
  const [expandedRecipe, setExpandedRecipe] = useState(null);
  const [items, setItems] = useState([]);
  const [groceryLoading, setGroceryLoading] = useState(true);
  const [firestoreError, setFirestoreError] = useState("");

  const [newItem, setNewItem] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(getTodayDate());
  const [showAddForm, setShowAddForm] = useState(false);
  const [search, setSearch] = useState("");

  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState("");
  const [detectedItems, setDetectedItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [scanPurchaseDate, setScanPurchaseDate] = useState(getTodayDate());

  const [notificationEnabled, setNotificationEnabled] = useState(
    () =>
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
  );

  const [notificationLoading, setNotificationLoading] = useState(false);

  // Profile dropdown state
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileRef = useRef(null);

  const firstName = user?.displayName?.split(" ")[0] || "there";

  useEffect(() => {
    if (!user?.uid) {
      setItems([]);
      setGroceryLoading(false);
      return;
    }

    setGroceryLoading(true);
    setFirestoreError("");

    const groceriesRef = collection(
      db,
      "users",
      user.uid,
      "groceries"
    );

    const unsubscribe = onSnapshot(
      groceriesRef,
      (snapshot) => {
        const savedGroceries = snapshot.docs.map((groceryDoc) => {
          const data = groceryDoc.data();

          return {
            ...data,
            used: data.used ?? false,
            id: groceryDoc.id,
            days: data.trackExpiry
              ? getDaysRemaining(data.expiryDate)
              : null,
          };
        });

        setItems(savedGroceries);
        setGroceryLoading(false);
      },
      (error) => {
        console.error("Firestore loading error:", error);
        setFirestoreError(
          "Unable to load groceries. Please check your Firebase Firestore rules."
        );
        setGroceryLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Keep notification button status in sync with browser permission.
  useEffect(() => {
    const checkPermission = () => {
      if ("Notification" in window) {
        setNotificationEnabled(
          Notification.permission === "granted"
        );
      }
    };

    checkPermission();
    window.addEventListener("focus", checkPermission);

    return () => {
      window.removeEventListener("focus", checkPermission);
    };
  }, []);

  // Close the profile dropdown when clicking outside it.
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const groceriesRef = user?.uid
    ? collection(db, "users", user.uid, "groceries")
    : null;

  const expiringItems = items.filter(
    (item) =>
      !item.used &&
      item.trackExpiry &&
      item.days !== null &&
      item.days <= 3
  );

  const goTo = (section) => {
    setActiveTab(section);

    document.getElementById(section)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleEnableNotifications = async () => {
    setNotificationLoading(true);

    try {
      const token = await enableNotifications(user.uid);

      if (token) {
        setNotificationEnabled(true);
      } else if (
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        setNotificationEnabled(true);
      }
    } catch (error) {
      console.error("Notification error:", error);
      alert("Unable to enable notifications. Please try again.");
    } finally {
      setNotificationLoading(false);
    }
  };

  const addItem = async (event) => {
    event.preventDefault();

    if (!newItem.trim() || !purchaseDate || !groceriesRef) return;

    try {
      const grocery = createGrocery(
        newItem.trim(),
        purchaseDate
      );

      await addDoc(groceriesRef, grocery);

      setNewItem("");
      setPurchaseDate(getTodayDate());
      setShowAddForm(false);
    } catch (error) {
      console.error("Error adding grocery:", error);
      alert("Could not save this grocery. Please try again.");
    }
  };

  const toggleUsed = async (item) => {
    if (!user?.uid || !item?.id) return;

    try {
      await updateDoc(
        doc(db, "users", user.uid, "groceries", item.id),
        { used: !item.used }
      );
    } catch (error) {
      console.error("Error updating grocery status:", error);
      alert("Could not update this grocery. Please try again.");
    }
  };

  const removeItem = async (id) => {
    if (!user?.uid || !id) return;

    try {
      await deleteDoc(
        doc(db, "users", user.uid, "groceries", id)
      );
    } catch (error) {
      console.error("Error deleting grocery:", error);
      alert("Could not remove this grocery. Please try again.");
    }
  };

  const handleReceiptUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setScanMessage("Please upload an image of your grocery bill.");
      event.target.value = "";
      return;
    }

    setScanning(true);
    setScanMessage("Reading your grocery bill. Please wait...");
    setDetectedItems([]);
    setSelectedItems([]);
    setScanPurchaseDate(getTodayDate());

    let worker;

    try {
      const enhancedImage = await enhanceReceiptImage(file);
      worker = await createWorker("eng");

      await worker.setParameters({
        tessedit_pageseg_mode: "11",
        preserve_interword_spaces: "1",
      });

      const result = await worker.recognize(enhancedImage);

      const rawLines = result.data.text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      console.log("Raw OCR text:", result.data.text);

      const recognisedProducts = extractGroceryProducts(rawLines);
      const newProducts = removeExistingGroceries(
        recognisedProducts,
        items
      );

      if (recognisedProducts.length === 0) {
        setScanMessage(
          "No recognised grocery products found. Try a clearer, closer photo of the product list."
        );
      } else if (newProducts.length === 0) {
        setScanMessage(
          "Grocery products were recognised, but they are already in your list."
        );
      } else {
        setDetectedItems(newProducts);
        setSelectedItems(newProducts);
        setScanMessage(
          `Found ${newProducts.length} possible grocery products. Please review them below.`
        );
      }
    } catch (error) {
      console.error("Receipt scanning error:", error);
      setScanMessage(
        "Unable to scan this bill. Please try another image."
      );
    } finally {
      if (worker) {
        await worker.terminate();
      }

      setScanning(false);
      event.target.value = "";
    }
  };

  const toggleDetectedItem = (name) => {
    setSelectedItems((previous) =>
      previous.includes(name)
        ? previous.filter((item) => item !== name)
        : [...previous, name]
    );
  };

  const addScannedItems = async () => {
    if (
      !scanPurchaseDate ||
      selectedItems.length === 0 ||
      !groceriesRef
    ) {
      return;
    }

    const newNames = selectedItems.filter(
      (name) =>
        !items.some(
          (item) =>
            item.name.toLowerCase() === name.toLowerCase()
        )
    );

    if (newNames.length === 0) {
      setScanMessage("These groceries are already in your list.");
      return;
    }

    try {
      const savePromises = newNames.map((name) => {
        const grocery = createGrocery(name, scanPurchaseDate);
        return addDoc(groceriesRef, grocery);
      });

      await Promise.all(savePromises);

      setScanMessage(
        `${newNames.length} new grocery item(s) saved successfully!`
      );

      setDetectedItems([]);
      setSelectedItems([]);
      setScanPurchaseDate(getTodayDate());
    } catch (error) {
      console.error("Error saving scanned groceries:", error);
      setScanMessage(
        "Some groceries could not be saved. Please try again."
      );
    }
  };

  // Sign out only when the user selects Sign Out.
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
      alert("Unable to sign out. Please try again.");
    }
  };

  return (
    <div className="dashboard-page">
      <header className="topbar">
        <a
          className="dashboard-logo"
          href="#home"
          onClick={() => goTo("home")}
        >
          <span className="logo-icon">🌱</span>
          <span>
            Fresh<span>Track</span>
          </span>
        </a>

        <div className="topbar-right">
          <span className="topbar-greeting">
            Hi, {firstName}!
          </span>

          <button
            type="button"
            onClick={handleEnableNotifications}
            disabled={notificationLoading || notificationEnabled}
            title="Enable FreshTrack notifications"
          >
            {notificationLoading
              ? "Enabling..."
              : notificationEnabled
              ? "🔔 Notifications enabled"
              : "🔔 Enable Notifications"}
          </button>

          {/* Profile icon and dropdown */}
          <div className="profile-menu-container" ref={profileRef}>
            <button
              type="button"
              className="avatar-button"
              onClick={() =>
                setShowProfileMenu((previous) => !previous)
              }
              title="My Profile"
              aria-label="Open profile menu"
              aria-expanded={showProfileMenu}
            >
              {firstName.charAt(0).toUpperCase()}
            </button>

            {showProfileMenu && (
              <div className="profile-dropdown">
                <div className="profile-details">
                  <strong>
                    {user?.displayName || "FreshTrack User"}
                  </strong>
                  <span>{user?.email}</span>
                </div>

                <div className="profile-divider"></div>

                <button
                  type="button"
                  className="profile-logout"
                  onClick={handleLogout}
                >
                  <span>↪</span> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="dashboard-content">
        <section className="welcome-banner" id="home">
          <div className="welcome-copy">
            <span className="banner-label">
              YOUR LITTLE STEP TOWARDS LESS WASTE
            </span>

            <h1>
              Fresh food.
              <br />
              Happy you. 💚
            </h1>

            <p>
              Make the most of what you have. Let's keep your
              kitchen fresh and your food waste low!
            </p>

            <button
              className="banner-button"
              onClick={() => goTo("groceries")}
            >
              Explore my groceries <span>→</span>
            </button>
          </div>

          <div className="welcome-image">
            <img src={foodImages.hero} alt="Fresh healthy meal" />
            <span className="floating-note">
              🥑 Eat well, waste less!
            </span>
          </div>

          <span className="banner-decoration decoration-one">✳</span>
          <span className="banner-decoration decoration-two">✿</span>
        </section>

        <section className="stats-grid">
          <div className="stat-card stat-green">
            <span className="stat-icon">🛒</span>
            <p>My groceries</p>
            <h2>{items.length}</h2>
            <span className="stat-caption">Items in your list</span>
          </div>

          <div className="stat-card stat-yellow">
            <span className="stat-icon">⏰</span>
            <p>Expiring soon</p>
            <h2>{expiringItems.length}</h2>
            <span className="stat-caption">Need your attention</span>
          </div>

          <div className="stat-card stat-pink">
            <span className="stat-icon">💚</span>
            <p>Food saved</p>
            <h2>2.5 kg</h2>
            <span className="stat-caption">Demo value</span>
          </div>

          <div className="stat-card stat-lavender">
            <span className="stat-icon">✨</span>
            <p>Money saved</p>
            <h2>₹450</h2>
            <span className="stat-caption">Demo value</span>
          </div>
        </section>

        <section
          className="content-section"
          id="scan"
          style={{
            background: "#f0f8ed",
            padding: "28px",
            borderRadius: "20px",
            marginBottom: "30px",
          }}
        >
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                SMART GROCERY SCANNER
              </span>
              <h2>Scan your grocery bill 📸</h2>
              <p>
                Upload your receipt and identify your groceries.
              </p>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "15px",
              marginTop: "20px",
            }}
          >
            <label
              style={{
                background: "#2e7d32",
                color: "white",
                padding: "14px 22px",
                borderRadius: "12px",
                cursor: "pointer",
                fontWeight: "600",
              }}
            >
              📸 Take a photo
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleReceiptUpload}
                disabled={scanning}
                style={{ display: "none" }}
              />
            </label>

            <label
              style={{
                background: "white",
                color: "#2e7d32",
                padding: "14px 22px",
                borderRadius: "12px",
                border: "2px solid #2e7d32",
                cursor: "pointer",
                fontWeight: "600",
              }}
            >
              🖼️ Upload from gallery
              <input
                type="file"
                accept="image/*"
                onChange={handleReceiptUpload}
                disabled={scanning}
                style={{ display: "none" }}
              />
            </label>
          </div>

          {scanning && (
            <p style={{ marginTop: "20px", color: "#2e7d32" }}>
              ⏳ Scanning your receipt...
            </p>
          )}

          {scanMessage && (
            <p
              role="status"
              style={{
                marginTop: "18px",
                color: "#285d31",
                fontWeight: "600",
              }}
            >
              {scanMessage}
            </p>
          )}

          {detectedItems.length > 0 && (
            <div style={{ marginTop: "25px" }}>
              <h3>Detected groceries 🧺</h3>
              <p>Select the items you want to add.</p>

              <div
                style={{
                  background: "white",
                  padding: "16px",
                  borderRadius: "12px",
                  marginTop: "18px",
                  maxWidth: "400px",
                }}
              >
                <label
                  htmlFor="scan-purchase-date"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    fontWeight: "600",
                    color: "#285d31",
                  }}
                >
                  📅 Purchase date for this bill

                  <input
                    id="scan-purchase-date"
                    type="date"
                    value={scanPurchaseDate}
                    max={getTodayDate()}
                    onChange={(event) =>
                      setScanPurchaseDate(event.target.value)
                    }
                    required
                    style={{
                      padding: "12px",
                      border: "1px solid #c8ddc4",
                      borderRadius: "8px",
                      width: "100%",
                      fontSize: "15px",
                    }}
                  />
                </label>

                <p
                  style={{
                    fontSize: "12px",
                    color: "#647568",
                    marginTop: "8px",
                  }}
                >
                  This date will be applied to all selected groceries
                  from this bill.
                </p>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "10px",
                  marginTop: "15px",
                }}
              >
                {detectedItems.map((name, index) => (
                  <label
                    key={`${name}-${index}`}
                    style={{
                      background: "white",
                      borderRadius: "10px",
                      padding: "12px",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(name)}
                      onChange={() => toggleDetectedItem(name)}
                    />
                    {name}
                  </label>
                ))}
              </div>

              <button
                type="button"
                onClick={addScannedItems}
                disabled={
                  selectedItems.length === 0 ||
                  !scanPurchaseDate
                }
                style={{
                  background: "#2e7d32",
                  color: "white",
                  border: "none",
                  padding: "13px 22px",
                  borderRadius: "10px",
                  marginTop: "20px",
                  cursor: "pointer",
                  fontWeight: "600",
                  opacity:
                    selectedItems.length === 0 || !scanPurchaseDate
                      ? 0.5
                      : 1,
                }}
              >
                + Add selected groceries
              </button>
            </div>
          )}

          <p className="demo-note">
            Only recognised grocery products are suggested.
            Please review them before adding. Select one purchase
            date for the entire bill before adding the groceries.
          </p>
        </section>

        <section className="content-section" id="groceries">
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                KEEP AN EYE ON YOUR FOOD
              </span>
              <h2>My groceries 🧺</h2>
              <p>Everything in your kitchen, all in one place.</p>
            </div>

            <button
              className="add-button"
              onClick={() => setShowAddForm(!showAddForm)}
            >
              + Add grocery
            </button>
          </div>

          {showAddForm && (
            <form className="add-item-form" onSubmit={addItem}>
              <input
                value={newItem}
                onChange={(event) => setNewItem(event.target.value)}
                placeholder="Enter grocery name..."
                aria-label="Grocery name"
                required
              />

              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "7px",
                  width: "100%",
                }}
              >
                Purchase date
                <input
                  type="date"
                  value={purchaseDate}
                  max={getTodayDate()}
                  onChange={(event) =>
                    setPurchaseDate(event.target.value)
                  }
                  required
                />
              </label>

              <button type="submit">Add item</button>
            </form>
          )}

          <div className="search-box">
            <span>🔎</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search your groceries..."
            />
          </div>

          {firestoreError && (
            <p role="alert" style={{ color: "#b42318" }}>
              {firestoreError}
            </p>
          )}

          <div className="grocery-list">
            {groceryLoading ? (
              <p className="empty-list">
                Loading your saved groceries...
              </p>
            ) : (
              <>
                {items
                  .filter((item) =>
                    item.name.toLowerCase().includes(search.toLowerCase())
                  )
                  .map((item) => (
                    <div className="grocery-item" key={item.id}>
                      <div className="grocery-emoji">
                        {item.emoji || "🛒"}
                      </div>

                      <div className="grocery-info">
                        <h3>{item.name}</h3>
                        <p>{item.detail}</p>

                        <p style={{ fontSize: "12px", marginTop: "5px" }}>
                          Bought: {item.purchaseDate}
                        </p>

                        <label
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                            marginTop: "10px",
                            fontSize: "13px",
                            fontWeight: "600",
                            color: item.used ? "#2e7d32" : "#8a5a00",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(item.used)}
                            onChange={() => toggleUsed(item)}
                          />
                          {item.used ? "Used" : "Not used"}
                        </label>

                        {item.trackExpiry && (
                          <p style={{ fontSize: "12px", marginTop: "4px" }}>
                            Estimated expiry: {item.expiryDate}
                          </p>
                        )}
                      </div>

                      {item.trackExpiry ? (
                        <span
                          className={
                            item.days <= 2
                              ? "expiry-label expiry-warning"
                              : "expiry-label"
                          }
                        >
                          {item.days < 0
                            ? "Expired"
                            : item.days === 0
                            ? "Expires today"
                            : `${item.days} days left`}
                        </span>
                      ) : (
                        <span className="expiry-label">
                          Pantry item
                        </span>
                      )}

                      <button
                        className="remove-item"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        title="Remove item"
                      >
                        ×
                      </button>
                    </div>
                  ))}

                {items.filter((item) =>
                  item.name.toLowerCase().includes(search.toLowerCase())
                ).length === 0 && (
                  <p className="empty-list">
                    {search
                      ? "No groceries found. Try another name."
                      : "Your grocery list is empty. Add your first grocery! 🧺"}
                  </p>
                )}
              </>
            )}
          </div>
        </section>

        <section className="content-section" id="expiry">
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                DON'T LET GOOD FOOD GO BAD
              </span>
              <h2>Use these first ⏳</h2>
              <p>
                Unused items that are closest to their estimated expiry date.
              </p>
            </div>
          </div>

          {expiringItems.length > 0 ? (
            <div className="expiry-grid">
              {expiringItems.map((item) => (
                <article className="expiry-card" key={item.id}>
                  <img
                    src={foodImages.vegetables}
                    alt="Fresh groceries"
                  />
                  <div>
                    <span className="expiry-chip">
                      {item.days < 0
                        ? "EXPIRED"
                        : item.days === 0
                        ? "TODAY"
                        : `${item.days} DAYS LEFT`}
                    </span>
                    <h3>{item.name}</h3>
                    <p>Estimated expiry: {item.expiryDate}</p>
                    <p
                      style={{
                        fontSize: "12px",
                        color: "#8a5a00",
                        marginTop: "5px",
                      }}
                    >
                      Not used yet
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-list">
              No groceries are close to their estimated expiry date. 🌱
            </p>
          )}

          <p className="demo-note">
            Expiry dates are estimates. Always check product labels
            and actual freshness before consuming food.
          </p>
        </section>

        <section className="content-section" id="recipes">
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                MADE FOR YOUR INDIAN KITCHEN
              </span>
              <h2>What's cooking? 🍛</h2>
              <p>
                Delicious Indian recipes to make the most of your groceries.
              </p>
            </div>
            <span className="recipe-label">Indian recipes</span>
          </div>

          <div className="recipe-grid">
            {recipes.map((recipe, index) => (
              <article className="recipe-card" key={recipe.name}>
                <img src={recipe.image} alt={recipe.name} />

                <div className="recipe-details">
                  <span>🍃 FRESH & DELICIOUS</span>
                  <h3>{recipe.name}</h3>
                  <p>⏱️ {recipe.time}</p>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedRecipe(
                        expandedRecipe === index ? null : index
                      )
                    }
                    aria-expanded={expandedRecipe === index}
                    style={{
                      marginTop: "12px",
                      padding: "10px 16px",
                      background: "#2e7d32",
                      color: "white",
                      border: "none",
                      borderRadius: "8px",
                      cursor: "pointer",
                      fontWeight: "600"
                    }}
                  >
                    {expandedRecipe === index
                      ? "Hide Recipe ▲"
                      : "View Full Recipe ▼"}
                  </button>

                  {expandedRecipe === index && (
                    <div
                      style={{
                        marginTop: "20px",
                        padding: "15px",
                        background: "#f0f8ed",
                        borderRadius: "12px",
                        textAlign: "left"
                      }}
                    >
                      <h4>🥕 Ingredients</h4>
                      <ul style={{ paddingLeft: "20px", lineHeight: "1.9" }}>
                        {recipe.ingredients.map((ingredient, i) => (
                          <li key={i}>{ingredient}</li>
                        ))}
                      </ul>

                      <h4 style={{ marginTop: "20px" }}>
                        👩‍🍳 Preparation Steps
                      </h4>
                      <ol style={{ paddingLeft: "20px", lineHeight: "1.9" }}>
                        {recipe.steps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>

                      <p style={{ marginTop: "15px", fontWeight: "600" }}>
                        ⏱️ Total cooking time: {recipe.time}
                      </p>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="content-section" id="analytics">
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                EVERY LITTLE BIT COUNTS
              </span>
              <h2>Your weekly impact 📊</h2>
              <p>
                Track both the food you save and the money you save.
              </p>
            </div>
          </div>

          <div className="impact-card">
            <div className="impact-intro">
              <span>🌍</span>
              <div>
                <h3>A little less waste, a lot more good!</h3>
                <p>Your sample weekly waste report</p>
              </div>
            </div>

            <div className="analytics-grid">
              <div className="analytics-box">
                <h3>🥗 Grocery impact</h3>
                <p className="analytics-subtitle">Food quantity</p>

                <div className="analytics-number">
                  <strong>3.2 kg</strong>
                  <span>Food saved</span>
                </div>
                <div className="analytics-track">
                  <div className="analytics-fill food-saved-fill" />
                </div>

                <div className="analytics-number">
                  <strong>0.8 kg</strong>
                  <span>Food wasted</span>
                </div>
                <div className="analytics-track">
                  <div className="analytics-fill food-wasted-fill" />
                </div>
              </div>

              <div className="analytics-box">
                <h3>💰 Money impact</h3>
                <p className="analytics-subtitle">
                  Estimated grocery value
                </p>

                <div className="analytics-number">
                  <strong>₹640</strong>
                  <span>Money saved</span>
                </div>
                <div className="analytics-track">
                  <div className="analytics-fill money-saved-fill" />
                </div>

                <div className="analytics-number">
                  <strong>₹160</strong>
                  <span>Money wasted</span>
                </div>
                <div className="analytics-track">
                  <div className="analytics-fill money-wasted-fill" />
                </div>
              </div>
            </div>

            <p className="demo-note">
              These are sample figures for demonstration.
            </p>
          </div>
        </section>

        <footer className="dashboard-footer">
          Made with 💚 for a fresher planet · FreshTrack
        </footer>
      </main>

      <nav className="bottom-nav">
        <button
          className={activeTab === "home" ? "nav-item active" : "nav-item"}
          onClick={() => goTo("home")}
        >
          <span>⌂</span>Home
        </button>

        <button
          className={activeTab === "groceries" ? "nav-item active" : "nav-item"}
          onClick={() => goTo("groceries")}
        >
          <span>🧺</span>Groceries
        </button>

        <button
          className={activeTab === "expiry" ? "nav-item active" : "nav-item"}
          onClick={() => goTo("expiry")}
        >
          <span>⏰</span>Expiry
        </button>

        <button
          className={activeTab === "recipes" ? "nav-item active" : "nav-item"}
          onClick={() => goTo("recipes")}
        >
          <span>🍳</span>Recipes
        </button>

        <button
          className={activeTab === "analytics" ? "nav-item active" : "nav-item"}
          onClick={() => goTo("analytics")}
        >
          <span>📊</span>Impact
        </button>
      </nav>
    </div>
  );
}

export default Dashboard;
