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
  detail: string;
  icon: LucideIcon;
  tone: string;
}[] = [
  {
    key: "accessories",
    name: "Accessories & barista tools",
    short: "Accessories",
    detail: "Little tools. Better rituals.",
    icon: Milk,
    tone: "sand",
  },
  {
    key: "capsules",
    name: "Capsules & pods",
    short: "Capsules & pods",
    detail: "Your daily cup, made simple.",
    icon: Coffee,
    tone: "yellow",
  },
  {
    key: "coffee",
    name: "Beans & ground coffee",
    short: "Beans & coffee",
    detail: "Find your kind of flavour.",
    icon: Bean,
    tone: "sage",
  },
  {
    key: "machines",
    name: "Machines & grinders",
    short: "Machines & grinders",
    detail: "A great setup starts here.",
    icon: CookingPot,
    tone: "clay",
  },
  {
    key: "care",
    name: "Cleaning & spare parts",
    short: "Care & spare parts",
    detail: "Care for what makes your cup.",
    icon: Sparkles,
    tone: "cream",
  },
];
