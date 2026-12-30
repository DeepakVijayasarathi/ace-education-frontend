import { apiFetch } from "@/lib/api";

export interface WhatsAppMenuAnswer {
  key: string;
  title: string;
  answer: string;
  isActive: boolean;
}

export interface WhatsAppBotSettings {
  isEnabled: boolean;
  greeting: string;
  hasVerifyToken: boolean;
  hasAppSecret: boolean;
  canSend: boolean;
  answers: WhatsAppMenuAnswer[];
}

export interface SaveWhatsAppBotSettings {
  isEnabled: boolean;
  greeting: string;
  /** Blank keeps the saved value; secrets are never returned. */
  verifyToken: string;
  appSecret: string;
}

export const getWhatsAppBot = () => apiFetch<WhatsAppBotSettings>("/api/whatsapp/bot");

export const saveWhatsAppBotSettings = (request: SaveWhatsAppBotSettings) =>
  apiFetch<WhatsAppBotSettings>("/api/whatsapp/bot/settings", { method: "PUT", body: JSON.stringify(request) });

export const saveWhatsAppMenuAnswer = ({ key, ...request }: WhatsAppMenuAnswer) =>
  apiFetch<WhatsAppBotSettings>(`/api/whatsapp/bot/answers/${key}`, { method: "PUT", body: JSON.stringify(request) });
