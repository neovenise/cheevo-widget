import { createInterface } from "node:readline/promises";
import widgetConfigBody from "./widget-config.json" with { type: "json" };

function extractConfigId(response: unknown): string | undefined {
  if (Array.isArray(response)) return response[0]?.config_id;
  return (response as { config_id?: string } | null)?.config_id;
}

async function main() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  console.log("Hey! Welcome to cheevo-widget setup script." + 
            "\nBefore we start, you will have to create an application on the Discord Developer Portal, and setup Social SDK." +
            "\nIn order to do that:" + 
            "\n- Go to https://discord.com/developers/applications and create a new application." +
            "\n- After giving it a name, go to `Game` and click `Social SDK`." +
            "\n- Fill the form with anything you want, but only the fields with *" +
            "\nThen you should be ready to go! Put everything that is asked in the script and you should be good to go.")

  try {
    const appId = (
      await rl.question("Please put your Discord App ID (Developer Portal > your app > General Information): ")
    ).trim();
    if (!appId) throw new Error("Application ID is required.");

    const token = (
      // yeah i know this message is pretty terrible
      await rl.question("\n\nPlease put your Discord account token (DevTools > Network > any request > authorization header)"+
                        "\nWARNING: BE CAREFUL WITH YOUR DISCORD ACCOUNT TOKEN. THIS SCRIPT IS ONLY RAN LOCALLY AND WILL NOT SEND DATA TO ANY OTHER SERVERS THAN DISCORDS"+
                        "\nNEVER SHARE IT ONLINE. JUST INPUT IT HERE." +
                        "\nInput here: ")
    ).trim();
    if (!token) throw new Error("Account token is required.");

    console.log("\nCreating widget config...");
    let configId: string | undefined;

    const createRes = await fetch(`https://discord.com/api/v9/applications/${appId}/widget-configs`, {
      method: "POST",
      headers: { Authorization: token, "Content-Type": "application/json" },
      body: JSON.stringify({ display_name: "RetroAchievements" }),
    });

    if (createRes.status === 409) {
      const existingRes = await fetch(`https://discord.com/api/v9/applications/${appId}/widget-configs`, {
        method: "GET",
        headers: { Authorization: token },
      });
      if (!existingRes.ok) {
        throw new Error(`GET widget-configs failed: ${existingRes.status} ${await existingRes.text()}`);
      }
      const existing = await existingRes.json();
      configId = extractConfigId(existing);
      if (!configId) {
        throw new Error(`Couldn't find a config_id in the existing config: ${JSON.stringify(existing)}`);
      }

      const confirmation = (
        await rl.question(
          `Widget config ${configId} already exists. Overwrite its layout with this project's config? (y/N): `,
        )
      ).trim().toLowerCase();
      if (confirmation !== "y" && confirmation !== "yes") {
        console.log("Aborted, nothing was changed.");
        return;
      }

      console.log(`Using existing widget config ${configId}.`);
    } else if (!createRes.ok) {
      throw new Error(`POST widget-configs failed: ${createRes.status} ${await createRes.text()}`);
    } else {
      const created = await createRes.json();
      configId = extractConfigId(created);
      if (!configId) {
        throw new Error(`Couldn't find a config_id in the create response: ${JSON.stringify(created)}`);
      }
      console.log(`Created widget config ${configId}.`);
    }

    console.log("Configuring layout and fields...");
    const configureRes = await fetch(
      `https://discord.com/api/v9/applications/${appId}/widget-configs/${configId}`,
      {
        method: "PATCH",
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: JSON.stringify(widgetConfigBody),
      },
    );
    if (!configureRes.ok) {
      throw new Error(`PATCH widget-configs failed: ${configureRes.status} ${await configureRes.text()}`);
    }

    console.log("Publishing widget config...");
    const publishRes = await fetch(
      `https://discord.com/api/v9/applications/${appId}/widget-configs/${configId}/publish`,
      {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/json" },
      },
    );
    if (!publishRes.ok) {
      throw new Error(`POST publish failed: ${publishRes.status} ${await publishRes.text()}`);
    }

    console.log("Attaching widget to your profile...");
    const attachRes = await fetch("https://discord.com/api/v9/users/@me/widgets", {
      method: "PUT",
      headers: { Authorization: token, "Content-Type": "application/json" },
      body: JSON.stringify({
        widgets: [{ data: { type: "application", application_id: appId } }],
      }),
    });
    if (!attachRes.ok) {
      throw new Error(`PUT users/@me/widgets failed: ${attachRes.status} ${await attachRes.text()}`);
    }

    console.log("\nDone. Your profile widget is configured, published, and attached!" +
                "\nDon't forget to set up your .env file. Have fun!"
    );
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
