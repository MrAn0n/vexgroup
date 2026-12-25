
const WORKER_URL = "YOUR_CLOUDFLARE_WORKER_URL";

const grid = document.getElementById("membersGrid");
const updateStatus = document.getElementById("updateStatus");

const fallbackAvatar =
  "https://avatars.steamstatic.com/0000000000000000000000000000000000000000_full.jpg";

function getStatus(player) {
  if (player.gameextrainfo) {
    return { label: "IN GAME", className: "ingame" };
  }

  if (player.personastate === 1) {
    return { label: "ONLINE", className: "online" };
  }

  if (player.personastate === 2) {
    return { label: "BUSY", className: "online" };
  }

  if (player.personastate === 3) {
    return { label: "AWAY", className: "" };
  }

  if (player.personastate === 4) {
    return { label: "SNOOZE", className: "" };
  }

  return { label: "OFFLINE", className: "" };
}

function createCard(member) {
  const player = member.player;
  const status = getStatus(player);

  const avatar = player.avatarfull || fallbackAvatar;
  const name = player.personaname || "Unknown Player";
  const level = member.level ?? "N/A";
  const game = player.gameextrainfo || "No game currently";

  return `
    <article class="member-card">

      <div class="member-banner"
        style="${member.banner ? `background-image:linear-gradient(90deg,rgba(10,8,18,.2),rgba(10,8,18,.65)),url('${member.banner}')` : ""}">
      </div>

      <div class="member-content">

        <div class="member-top">
          <img
            class="member-avatar"
            src="${avatar}"
            alt="Steam avatar"
            loading="lazy"
            onerror="this.src='${fallbackAvatar}'"
          >

          <span class="member-status ${status.className}">
            ${status.label}
          </span>
        </div>

        <h3 class="member-name">${escapeHTML(name)}</h3>
        <p class="member-role">VEX COMMUNITY MEMBER</p>

        <div class="member-details">
          <div class="detail-item">
            <span>STEAM LEVEL</span>
            <strong>${level}</strong>
          </div>

          <div class="detail-item">
            <span>STATUS</span>
            <strong>${status.label}</strong>
          </div>
        </div>

        <div class="member-game">
          ${escapeHTML(game)}
        </div>

        <a class="profile-link"
          href="${player.profileurl}"
          target="_blank"
          rel="noopener noreferrer">
          VIEW STEAM PROFILE ↗
        </a>

      </div>
    </article>
  `;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

async function loadMembers() {
  try {
    updateStatus.textContent = "CONNECTING TO STEAM...";

    const response = await fetch(`${WORKER_URL}/api/members`);

    if (!response.ok) {
      throw new Error("Steam API connection failed");
    }

    const data = await response.json();

    if (!data.members || !data.members.length) {
      throw new Error("No member data received");
    }

    grid.innerHTML = data.members.map(createCard).join("");

    document.getElementById("memberCount").textContent =
      String(data.members.length).padStart(2, "0");

    const time = new Date().toLocaleTimeString();

    updateStatus.textContent = `LAST UPDATE: ${time}`;

  } catch (error) {
    console.error(error);

    updateStatus.textContent = "STEAM CONNECTION ERROR";

    grid.innerHTML = `
      <div class="error-message">
        UNABLE TO LOAD STEAM MEMBERS.
        <br><br>
        PLEASE CHECK YOUR WORKER CONFIGURATION.
      </div>
    `;
  }
}

loadMembers();
setInterval(loadMembers, 60000);
