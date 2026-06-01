export const ROLE_COLORS = {
  MINORISTA: {
    primary: '#7CB9E8',      // Celeste Racing
    accent: '#F0F7FF',       // Celeste Light
    secondary: '#FF5C39',    // Naranja MiLocal
    gradient: 'from-[#7CB9E8] to-[#00275B]',
    sidebarGradient: 'from-[#00275B] to-[#001A3D]', // Dark Navy Sidebar
    text: 'text-[#7CB9E8]',
    textClass: 'text-[#00275B]',
    bg: 'bg-[#7CB9E8]',
    bgLight: 'bg-[#F0F7FF]',
    border: 'border-[#7CB9E8]/20',
    name: 'Minorista',
    icon: '🛒'
  },
  MAYORISTA: {
    primary: '#7CB9E8',
    accent: '#F0F7FF',
    secondary: '#FF5C39',
    gradient: 'from-[#7CB9E8] to-[#00275B]',
    sidebarGradient: 'from-[#00275B] to-[#001A3D]',
    text: 'text-[#7CB9E8]',
    textClass: 'text-[#00275B]',
    bg: 'bg-[#7CB9E8]',
    bgLight: 'bg-[#F0F7FF]',
    border: 'border-[#7CB9E8]/20',
    name: 'Mayorista',
    icon: '�Y"�'
  },
  FABRICA: {
    primary: '#7CB9E8',
    accent: '#F0F7FF',
    secondary: '#FF5C39',
    gradient: 'from-[#7CB9E8] to-[#00275B]',
    sidebarGradient: 'from-[#00275B] to-[#001A3D]',
    text: 'text-[#7CB9E8]',
    textClass: 'text-[#00275B]',
    bg: 'bg-[#7CB9E8]',
    bgLight: 'bg-[#F0F7FF]',
    border: 'border-[#7CB9E8]/20',
    name: 'Fábrica',
    icon: '�Y��'
  },
  ADMIN: {
    primary: '#7CB9E8',
    accent: '#F0F7FF',
    secondary: '#FF5C39',
    gradient: 'from-[#7CB9E8] to-[#00275B]',
    sidebarGradient: 'from-[#00275B] to-[#001A3D]',
    text: 'text-[#7CB9E8]',
    textClass: 'text-[#00275B]',
    bg: 'bg-[#7CB9E8]',
    bgLight: 'bg-[#F0F7FF]',
    border: 'border-[#7CB9E8]/20',
    name: 'Administrador',
    icon: '�Y>�️'
  }
} as const;

export type Role = keyof typeof ROLE_COLORS;

export const roleColors = ROLE_COLORS;
export type UserRole = Role;

