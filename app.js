import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase-config.js";

const minecraftVersions = [
  "Latest release (26.2)",
  "26.2",
  "25.5",
  "1.21.8",
  "1.21.7",
  "1.21.6",
  "1.21.5",
  "1.21.4",
  "1.21.3",
  "1.21.2",
  "1.21.1",
  "1.21",
  "1.20.6",
  "1.20.5",
  "1.20.4",
  "1.20.3",
  "1.20.2",
  "1.20.1",
  "1.20",
  "1.19.4",
  "1.19.3",
  "1.19.2",
  "1.19.1"
];

const demoServers = [
  {
    name: "Survival Realm",
    software: "Paper",
    version: "26.2",
    memory: "2 GB",
    status: "online",
    join_address: "play.bestmcserver.net:25565"
  },
  {
    name: "Modded SMP",
    software: "Forge",
    version: "1.20.1",
    memory: "4 GB",
    status: "stopped",
    join_address: null
  }
];

const hasSupabaseConfig = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const hasSupabaseLibrary = Boolean(window.supabase?.createClient);
const supabase = hasSupabaseConfig && hasSupabaseLibrary
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const versionSelect = document.querySelector("#version");
const signInButtons = [
  document.querySelector("#topSignIn"),
  document.querySelector("#heroSignIn"),
  document.querySelector("#accountButton")
];
const authStatus = document.querySelector("#authStatus");
const accountName = document.querySelector("#accountName");
const avatar = document.querySelector("#avatar");
const serverGrid = document.querySelector("#serverGrid");
const createButton = document.querySelector("#createButton");
const newServerButton = document.querySelector("#newServerButton");
const serverNameInput = document.querySelector("#serverName");
const softwareInput = document.querySelector("#software");
const memoryInput = document.querySelector("#memory");
const regionInput = document.querySelector("#region");
const dropZone = document.querySelector("#dropZone");
const fileInput = document.querySelector("#fileInput");
const browseButton = document.querySelector("#browseButton");
const fileList = document.querySelector("#fileList");
const fileCount = document.querySelector("#fileCount");
const ipBox = document.querySelector("#ipBox");
const connectionCopy = document.querySelector("#connectionCopy");
const emailAuthForm = document.querySelector("#emailAuthForm");
const emailInput = document.querySelector("#emailInput");
const otpInput = document.querySelector("#otpInput");
const sendCodeButton = document.querySelector("#sendCodeButton");
const verifyCodeButton = document.querySelector("#verifyCodeButton");

let currentUser = null;
let selectedFiles = [];
let servers = [...demoServers];

minecraftVersions.forEach((version) => {
  const option = document.createElement("option");
  option.value = version;
  option.textContent = version;
  versionSelect.appendChild(option);
});

renderServers();
renderFiles();
initAuth();

signInButtons.forEach((button) => {
  button.addEventListener("click", handleSignIn);
});

newServerButton.addEventListener("click", () => {
  document.querySelector("#create").scrollIntoView({ behavior: "smooth", block: "start" });
  serverNameInput.focus();
});

createButton.addEventListener("click", createServerRequest);
emailAuthForm.addEventListener("submit", handleSendEmailCode);
verifyCodeButton.addEventListener("click", handleVerifyEmailCode);
browseButton.addEventListener("click", () => fileInput.click());

dropZone.addEventListener("click", (event) => {
  if (event.target !== browseButton) {
    fileInput.click();
  }
});

dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("dragging");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragging");
});

dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropZone.classList.remove("dragging");
  addFiles(event.dataTransfer.files);
});

fileInput.addEventListener("change", () => {
  addFiles(fileInput.files);
  fileInput.value = "";
});

async function initAuth() {
  if (!supabase) {
    setDisconnectedAuth();
    if (hasSupabaseConfig && !hasSupabaseLibrary) {
      showNotice("Supabase library could not load.");
    }
    return;
  }

  const { data } = await supabase.auth.getSession();
  await setUser(data.session?.user || null);

  supabase.auth.onAuthStateChange((_event, session) => {
    setUser(session?.user || null);
  });
}

async function handleSignIn() {
  if (!supabase) {
    showNotice("Add your Supabase URL and anon key first.");
    return;
  }

  if (currentUser) {
    await supabase.auth.signOut();
    return;
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin + window.location.pathname
    }
  });

  if (error) {
    showNotice(error.message);
  }
}

async function handleSendEmailCode(event) {
  event.preventDefault();

  const email = emailInput.value.trim();

  if (!email) {
    showNotice("Enter your email first.");
    return;
  }

  setEmailButtonsLoading(true);

  try {
    if (!supabase) {
      showNotice("No real email was sent. Add Supabase keys first.");
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: window.location.origin + window.location.pathname
      }
    });

    if (error) throw error;
    showNotice("Check your email for the 6-digit code.");
    otpInput.focus();
  } catch (error) {
    showNotice(error.message || "Could not send the code.");
  } finally {
    setEmailButtonsLoading(false);
  }
}

async function handleVerifyEmailCode() {
  const email = emailInput.value.trim();
  const token = otpInput.value.trim();

  if (!email || token.length < 6) {
    showNotice("Enter your email and 6-digit code.");
    return;
  }

  setEmailButtonsLoading(true);

  try {
    if (!supabase) {
      showNotice("Cannot verify yet. Add Supabase keys first.");
      return;
    }

    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email"
    });

    if (error) throw error;
    showNotice("Email verified. You are signed in.");
  } catch (error) {
    showNotice(error.message || "Could not verify the code.");
  } finally {
    setEmailButtonsLoading(false);
  }
}

function setEmailButtonsLoading(isLoading) {
  sendCodeButton.disabled = isLoading;
  verifyCodeButton.disabled = isLoading;
  sendCodeButton.textContent = isLoading ? "Sending..." : "Send code";
}

async function setUser(user) {
  currentUser = user;

  if (!user) {
    accountName.textContent = "Guest";
    avatar.textContent = "?";
    authStatus.textContent = hasSupabaseConfig ? "Signed out" : "Supabase not connected";
    setSignInButtons("Sign in");
    servers = [...demoServers];
    renderServers();
    return;
  }

  const name = user.user_metadata?.full_name || user.email || "Google user";
  accountName.textContent = name;
  avatar.textContent = name.slice(0, 1).toUpperCase();
  authStatus.textContent = "Signed in";
  setSignInButtons("Sign out");
  await loadServers();
}

function setDisconnectedAuth() {
  accountName.textContent = "Guest";
  avatar.textContent = "?";
  authStatus.textContent = "Supabase not connected";
  setSignInButtons("Connect Supabase");
}

function setSignInButtons(label) {
  signInButtons.forEach((button) => {
    button.innerHTML = `<span class="google-mark">G</span> ${label}`;
  });
}

async function loadServers() {
  const { data, error } = await supabase
    .from("minecraft_servers")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    showNotice(error.message);
    return;
  }

  servers = data.length ? data : [];
  renderServers();
}

async function createServerRequest() {
  const request = {
    name: serverNameInput.value.trim() || "New Minecraft Server",
    software: softwareInput.value,
    version: cleanVersion(versionSelect.value),
    memory: memoryInput.value,
    region: regionInput.value,
    status: "provisioning",
    join_address: null
  };

  createButton.disabled = true;
  createButton.textContent = "Creating...";

  try {
    if (!supabase || !currentUser) {
      servers.unshift(request);
      renderServers();
      showNotice("Demo request created. Add Supabase keys to save it for real.");
      return;
    }

    const { data, error } = await supabase
      .from("minecraft_servers")
      .insert(request)
      .select()
      .single();

    if (error) throw error;

    await uploadSelectedFiles(data.id);
    await supabase.functions.invoke("provision-minecraft-server", {
      body: { server_id: data.id }
    });

    servers.unshift(data);
    renderServers();
    showNotice("Server request saved. Your VPS provisioner can now create the real IP.");
  } catch (error) {
    showNotice(error.message || "Could not create the server request.");
  } finally {
    createButton.disabled = false;
    createButton.textContent = "Create server request";
  }
}

async function uploadSelectedFiles(serverId) {
  if (!selectedFiles.length) return;

  for (const file of selectedFiles) {
    const path = `${currentUser.id}/${serverId}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("server-files").upload(path, file);
    if (error) throw error;

    await supabase.from("server_files").insert({
      server_id: serverId,
      file_name: file.name,
      file_path: path,
      file_size: file.size
    });
  }
}

function renderServers() {
  serverGrid.innerHTML = "";

  if (!servers.length) {
    serverGrid.innerHTML = `
      <article class="server-card empty-card">
        <h3>No servers yet</h3>
        <p>Create one and the real host machine can return its join IP.</p>
      </article>
    `;
    updateIpBox(null);
    return;
  }

  servers.forEach((server, index) => {
    const card = document.createElement("article");
    const isReady = Boolean(server.join_address);
    card.className = `server-card ${index === 0 ? "active-server" : ""}`;
    card.innerHTML = `
      <div class="server-head">
        <span class="server-icon ${isReady ? "grass" : "stone"}">${escapeHtml(server.name.slice(0, 1).toUpperCase())}</span>
        <div>
          <h3>${escapeHtml(server.name)}</h3>
          <p>${escapeHtml(server.software)} ${escapeHtml(server.version)}</p>
        </div>
      </div>
      <div class="meter" aria-label="Server provisioning progress">
        <span style="width: ${isReady ? "100" : server.status === "provisioning" ? "48" : "26"}%"></span>
      </div>
      <div class="server-meta">
        <span>${escapeHtml(server.memory || "2 GB")} RAM</span>
        <span>${escapeHtml(formatStatus(server.status))}</span>
      </div>
      <div class="join-address">
        <span>${isReady ? "Join IP" : "Join IP pending"}</span>
        <strong>${escapeHtml(server.join_address || "waiting for host machine")}</strong>
      </div>
    `;
    serverGrid.appendChild(card);
  });

  updateIpBox(servers.find((server) => server.join_address));
}

function updateIpBox(server) {
  if (server?.join_address) {
    ipBox.innerHTML = `<span>Ready to join</span><strong>${escapeHtml(server.join_address)}</strong>`;
    connectionCopy.textContent = "This IP comes from the machine that actually runs Minecraft. Supabase stores it after provisioning finishes.";
    return;
  }

  ipBox.innerHTML = "<span>Waiting for server</span><strong>pending.bestmcserver.net</strong>";
  connectionCopy.textContent = "Supabase can save users, files, and server requests. A VPS or dedicated machine must create the Minecraft process and send the join IP back.";
}

function addFiles(files) {
  selectedFiles = [...selectedFiles, ...Array.from(files)];
  renderFiles();
}

function renderFiles() {
  fileList.innerHTML = "";
  fileCount.textContent = `${selectedFiles.length} ${selectedFiles.length === 1 ? "file" : "files"}`;

  selectedFiles.forEach((file, index) => {
    const item = document.createElement("li");
    item.innerHTML = `
      <span>${escapeHtml(file.name)}</span>
      <span class="file-size">${formatBytes(file.size)}</span>
    `;
    item.addEventListener("dblclick", () => {
      selectedFiles.splice(index, 1);
      renderFiles();
    });
    fileList.appendChild(item);
  });
}

function cleanVersion(version) {
  return version.replace("Latest release (", "").replace(")", "");
}

function formatStatus(status = "draft") {
  return status.replaceAll("_", " ").replace(/^\w/, (letter) => letter.toUpperCase());
}

function showNotice(message) {
  authStatus.textContent = message;
}

function formatBytes(bytes) {
  if (!bytes) return "0 KB";

  const units = ["B", "KB", "MB", "GB"];
  const unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** unitIndex;
  return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
