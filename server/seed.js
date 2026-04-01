import dotenv from "dotenv";
import mongoose from "mongoose";
import Product from "./models/Product.js";

dotenv.config();

const products = [
  {
    name: "Ivory Linen Kurta",
    category: "Kurta",
    fabricType: "Linen",
    description: "Breathable linen kurta with a clean band collar.",
    price: 1499,
    images: ["http://localhost:5000/images/kuta1.jpg"]
  },
  {
    name: "Midnight Silk Kurta",
    category: "Kurta",
    fabricType: "Silk Blend",
    description: "Smooth silk blend kurta for evening occasions.",
    price: 1899,
    images: ["http://localhost:5000/images/kuta2.jpg"]
  },
  {
    name: "Midnight Cotton Dhoti",
    category: "Dhoti",
    fabricType: "Silk Blend",
    description: "Smooth silk blend kurta for evening occasions.",
    price: 1899,
    images: ["http://localhost:5000/images/dhoti1.jpg"]
  },
  {
    name: "Set Of 4 Cotton Dhoti",
    category: "Dhoti",
    fabricType: "Silk Blend",
    description: "Smooth silk blend kurta for evening occasions.",
    price: 6899,
    images: ["http://localhost:5000/images/dhoti2.jpg"]
  },
  {
    name: "Midnight Cotton Dhoti",
    category: "Dhoti",
    fabricType: "Silk Blend",
    description: "Smooth silk blend kurta for evening occasions.",
    price: 1899,
    images: ["http://localhost:5000/images/dhoti3.jpg"]
  },
  {
    name: "Royal Sherwani",
    category: "Sherwani",
    fabricType: "Brocade",
    description: "Statement sherwani with subtle embroidery.",
    price: 6499,
    images: ["http://localhost:5000/images/shervani1.jpg"]
  },

  {
    name: "Royal Black Blazer",
    category: "Blazer",
    fabricType: "Brocade",
    description: "Statement sherwani with subtle embroidery.",
    price: 6499,
    images: ["http://localhost:5000/images/blazer1.jpg"]
  },
  {
    name: "Simple Blazer",
    category: "Blazer",
    fabricType: "Brocade",
    description: "Statement sherwani with subtle embroidery.",
    price: 6499,
    images: ["http://localhost:5000/images/blazer2.jpg"]
  },
  {
    name: "Grey Blazer",
    category: "Blazer",
    fabricType: "Brocade",
    description: "Statement sherwani with subtle embroidery.",
    price: 6499,
    images: ["http://localhost:5000/images/blazer3.jpg"]
  },
  {
    name: "Heritage Sherwani",
    category: "Sherwani",
    fabricType: "Jacquard",
    description: "Traditional detailing with a contemporary fit.",
    price: 7299,
    images: ["http://localhost:5000/images/shervani2.jpg"]
  },
  {
    name: "Classic Black Suit",
    category: "Suit",
    fabricType: "Wool Blend",
    description: "Tailored black suit with modern slim fit.",
    price: 8999,
    images: ["http://localhost:5000/images/suit1.jpg"]
  },
  {
    name: "Charcoal Office Suit",
    category: "Suit",
    fabricType: "Worsted Wool",
    description: "Structured two-piece suit for formal settings.",
    price: 9999,
    images: ["http://localhost:5000/images/suit2.jpg"]
  },
  {
    name: "Signature White Shirt",
    category: "Shirt",
    fabricType: "Egyptian Cotton",
    description: "Crisp shirt with premium cotton finish.",
    price: 1299,
    images: ["http://localhost:5000/images/shirt1.jpg"]
  },
  {
    name: "Sky Blue Oxford Shirt",
    category: "Shirt",
    fabricType: "Oxford Cotton",
    description: "Everyday essential tailored to your build.",
    price: 1199,
    images: ["http://localhost:5000/images/shirt2.jpg"]
  },
  {
    name: "Slim Fit Trousers",
    category: "Pants",
    fabricType: "Cotton Stretch",
    description: "Comfort-first tailored trousers with stretch.",
    price: 1799,
    images: ["http://localhost:5000/images/pant1.jpg"]
  },
  {
    name: "Formal Pleated Pants",
    category: "Pants",
    fabricType: "Poly Wool",
    description: "Sharp pleats with a polished silhouette.",
    price: 1999,
    images: ["http://localhost:5000/images/pant2.jpg"]
  }
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await Product.deleteMany();
    await Product.insertMany(products);
    console.log("Seed data inserted");
    process.exit();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seed();
