import { config } from "./config.js";

export type WidgetField =
  | { name: string; type: 1; value: string } // text
  | { name: string; type: 2; value: number } // number
  | { name: string; type: 3; value: { url: string } }; // image

export async function updateProfileWidget(fields: WidgetField[]): Promise<void> {
  const url = `https://discord.com/api/v10/applications/${config.discord.appId}/users/${config.discord.userId}/identities/0/profile`;

  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bot ${config.discord.botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ data: { dynamic: fields } }),
  });

  if (!res.ok) {
    throw new Error(`Discord widget update failed: ${res.status} ${await res.text()}`);
  }
}
