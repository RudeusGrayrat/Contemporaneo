export const publicNavigation = [
  { label: "Inicio", href: "/" },
  { label: "Biblioteca", href: "/biblioteca" },
  { label: "Conciertos", href: "/conciertos" },
  { label: "Comunidad", href: "/comunidad" },
  { label: "Pricing", href: "/pricing" },
] as const;

export const authNavigation = {
  login: "/login",
  register: "/registro",
  account: "/mi-cuenta",
  admin: "/admin",
} as const;
