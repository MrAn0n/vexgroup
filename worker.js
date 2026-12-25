
const MEMBERS = [
  {
    id: "76561198684488464",
    banner: ""
  },
  {
    id: "76561198687103483",
    banner: ""
  },
  {
    id: "76561198587450276",
    banner: ""
  },
  {
    vanity: "SAMI0011",
    banner: ""
  },
  {
    vanity: "FGDG941",
    banner: ""
  },
  {
    id: "76561198692295920",
    banner: ""
  }
];

const API = "https://api.steampowered.com";

export default {
  async fetch(request, env) {
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    const url = new URL(request.url);

    if (request.method !== "GET" || url.pathname !== "/api/members") {
      return Response.json(
        { error: "Not found" },
        { status: 404, headers }
      );
    }

    if (!env.STEAM_API_KEY) {
      return Response.json(
        { error: "Steam API key is missing" },
        { status: 500, headers }
      );
    }

    try {
      const members = await Promise.all(
        MEMBERS.map(async member => {
          let steamid = member.id;

          if (member.vanity) {
            const resolveURL = new URL(
              `${API}/ISteamUser/ResolveVanityURL/v1/`
            );

            resolveURL.searchParams.set("key", env.STEAM_API_KEY);
            resolveURL.searchParams.set("vanityurl", member.vanity);

            const resolveResponse = await fetch(resolveURL);
            const resolveData = await resolveResponse.json();

            if (resolveData.response?.success !== 1) {
              throw new Error(`Could not resolve ${member.vanity}`);
            }

            steamid = resolveData.response.steamid;
          }

          const summaryURL = new URL(
            `${API}/ISteamUser/GetPlayerSummaries/v2/`
          );

          summaryURL.searchParams.set("key", env.STEAM_API_KEY);
          summaryURL.searchParams.set("steamids", steamid);

          const summaryResponse = await fetch(summaryURL);
          const summaryData = await summaryResponse.json();

          const player = summaryData.response?.players?.[0];

          if (!player) {
            throw new Error(`Player unavailable: ${steamid}`);
          }

          const levelURL = new URL(
            `${API}/IPlayerService/GetSteamLevelForUser/v1/`
          );

          levelURL.searchParams.set("key", env.STEAM_API_KEY);
          levelURL.searchParams.set("steamid", steamid);

          let level = null;

          try {
            const levelResponse = await fetch(levelURL);
            const levelData = await levelResponse.json();
            level = levelData.response?.player_level ?? null;
          } catch {
            level = null;
          }

          return {
            player,
            level,
            banner: member.banner
          };
        })
      );

      return Response.json(
        {
          success: true,
          members,
          updatedAt: new Date().toISOString()
        },
        {
          headers: {
            ...headers,
            "Cache-Control": "public, max-age=50"
          }
        }
      );

    } catch (error) {
      return Response.json(
        {
          success: false,
          error: "Steam data could not be retrieved."
        },
        {
          status: 502,
          headers
        }
      );
    }
  }
};
