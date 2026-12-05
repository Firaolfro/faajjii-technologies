export interface SocialLinkItem {
  id:
    | "facebook"
    | "instagram"
    | "telegram"
    | "linkedin"
    | "youtube"
    | "tiktok"
    | "whatsapp"
    | "x";
  name: string;
  url: string | null;
}

export const SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: "telegram",
    name: "Telegram",
    url: "https://t.me/faajjitechnologies",
  },
  {
    id: "facebook",
    name: "Facebook",
    url: null,
  },
  {
    id: "instagram",
    name: "Instagram",
    url: null,
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    url: null,
  },
  {
    id: "youtube",
    name: "YouTube",
    url: null,
  },
  {
    id: "tiktok",
    name: "TikTok",
    url: null,
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    url: null,
  },
  {
    id: "x",
    name: "X",
    url: null,
  },
];
