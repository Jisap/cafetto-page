export type MenuCategory = "espresso" | "filtro" | "cold" | "pasteleria";

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  origin: string;
  notes: string[];
  price: number;
  description: string;
}

export const MENU_CATEGORIES: { id: MenuCategory; label: string }[] = [
  { id: "espresso", label: "Espresso Bar" },
  { id: "filtro", label: "Filtro / V60" },
  { id: "cold", label: "Cold Brew" },
  { id: "pasteleria", label: "Pastelería" },
];

export const MENU_ITEMS: MenuItem[] = [
  {
    id: "flat-white-etiopia",
    name: "Flat White Etiopía",
    category: "espresso",
    origin: "Yirgacheffe · Lavado",
    notes: ["Jazmín", "Caramelo", "Cacao"],
    price: 3.8,
    description:
      "Doble ristretto de Yirgacheffe con microespuma sedosa de leche fresca de pastoreo.",
  },
  {
    id: "espresso-tonica",
    name: "Espresso Tónica",
    category: "espresso",
    origin: "Kenia Kirinyaga",
    notes: ["Grosella", "Pomelo", "Romero"],
    price: 4.5,
    description:
      "Extracción corta sobre hielo cristalino, tónica botánica artesanal y twist de pomelo.",
  },
  {
    id: "cortado-huila",
    name: "Cortado Huila",
    category: "espresso",
    origin: "Colombia · Honey",
    notes: ["Panela", "Avellana", "Ciruela"],
    price: 3.2,
    description:
      "Equilibrio perfecto entre dulzor natural del proceso honey y textura aterciopelada.",
  },
  {
    id: "v60-geisha",
    name: "V60 Geisha",
    category: "filtro",
    origin: "Panamá Boquete · Natural",
    notes: ["Bergamota", "Melocotón", "Miel"],
    price: 7.5,
    description:
      "Extracción manual en tres vertidos a 93 °C para resaltar su complejidad floral.",
  },
  {
    id: "chemex-antigua",
    name: "Chemex Antigua",
    category: "filtro",
    origin: "Guatemala · Natural",
    notes: ["Fresa", "Vainilla", "Almendra"],
    price: 5.5,
    description:
      "Taza limpia y brillante gracias al filtro grueso de Chemex. Ideal para compartir.",
  },
  {
    id: "cold-brew-18h",
    name: "Cold Brew 18h",
    category: "cold",
    origin: "Colombia Huila",
    notes: ["Chocolate negro", "Caña", "Naranja"],
    price: 4.4,
    description:
      "Macerado en frío durante 18 horas. Baja acidez, cuerpo licoroso y final achocolatado.",
  },
  {
    id: "nitro-coffee",
    name: "Nitro Cold Brew",
    category: "cold",
    origin: "Brasil · Pulped Natural",
    notes: ["Cacao", "Avellana", "Crema"],
    price: 4.9,
    description:
      "Infusionado con nitrógeno a presión para lograr una cascada cremosa sin lácteos.",
  },
  {
    id: "croissant-cardamomo",
    name: "Croissant de Cardamomo",
    category: "pasteleria",
    origin: "Obrador Cafetto",
    notes: ["Mantequilla", "Cardamomo", "Azúcar perlado"],
    price: 3.6,
    description:
      "Hojaldre fermentado 48 horas con mantequilla francesa y cardamomo recién molido.",
  },
  {
    id: "tarta-queso-matcha",
    name: "Cheesecake de Café",
    category: "pasteleria",
    origin: "Obrador Cafetto",
    notes: ["Mascarpone", "Espresso", "Vainilla"],
    price: 5.2,
    description:
      "Horneada a alta temperatura con corazón fundente infusionado en nuestro espresso de la casa.",
  },
];
