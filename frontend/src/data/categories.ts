import {
  Bean,
  Coffee,
  CookingPot,
  Milk,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
export const categories: {
  key: string;
  name: string;
  short: string;
  /** Very short name for the compact tiles. */
  tile: string;
  detail: string;
  icon: LucideIcon;
  tone: string;
  /**
   * Subcategories shown in the phone menu (a second panel slides in).
   * Example: { label: "Machines à capsules", to: "/shop?group=machines&q=capsule" }
   */
  children: { label: string; to: string }[];
}[] = [
  {
    key: "accessories",
    tile: "ACCESSOIRES ET PIÈCES",
    name: "Accessoires et pièces de rechange",
    short: "Accessoires et pièces de rechange",
    detail: "Accessoires, pièces et entretien pour votre machine à café.",
    icon: Milk,
    tone: "sand",
    children: [],
  },
];

/**
 * Rayons kept aside until there is stock (2026-11-21). To open one again, move it
 * back into `categories` above and point its kinds to it in `groupOfKind`.
 */
export const laterCategories = [
  {
    key: "machines",
    tile: "MACHINES",
    name: "Machines et moulins",
    short: "Machines et moulins",
    detail: "Pour bien s’équiper à la maison.",
    icon: CookingPot,
    tone: "clay",
    children: [],
  },
  {
    key: "capsules",
    tile: "CAPSULES",
    name: "Capsules et dosettes",
    short: "Capsules et dosettes",
    detail: "Votre café de tous les jours, en toute simplicité.",
    icon: Coffee,
    tone: "yellow",
    children: [],
  },
  {
    key: "coffee",
    tile: "CAFÉS",
    name: "Café en grains et moulu",
    short: "Café en grains et moulu",
    detail: "Trouvez le goût qui vous plaît.",
    icon: Bean,
    tone: "sage",
    children: [],
  },
  {
    key: "care",
    tile: "ENTRETIEN",
    name: "Entretien et pièces",
    short: "Entretien et pièces",
    detail: "Pour prendre soin de votre machine.",
    icon: Sparkles,
    tone: "cream",
    children: [],
  },
];

/** Which rayon a product belongs to, from its kind. */
export const groupOfKind: Record<string, string> = {
  accessory: "accessories",
  capsule: "capsules",
  pod: "capsules",
  beans: "coffee",
  "ground-coffee": "coffee",
  machine: "machines",
  grinder: "machines",
  cleaning: "accessories",
  "spare-part": "accessories",
};
/** The rayon shown when someone opens the shop without choosing one. */
export const firstCategoryKey = categories[0].key;
