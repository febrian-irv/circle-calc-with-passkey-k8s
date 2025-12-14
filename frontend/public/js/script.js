// Configuration
// Always use relative URLs - frontend server will proxy to backend
const BACKEND_URL = "";

// API path prefix
const API_PREFIX = "/api/passkey";

// State
let currentUser = null;
let isRegistering = false;

// Elements
const authSection = document.getElementById("auth-section");
const calculatorSection = document.getElementById("calculator-section");
const registerBtn = document.getElementById("registerBtn");
const loginBtn = document.getElementById("loginBtn");
const usernameSection = document.getElementById("username-section");
const usernameInput = document.getElementById("username");
const submitUsername = document.getElementById("submitUsername");
const cancelAuth = document.getElementById("cancelAuth");
const calculateBtn = document.getElementById("calculateBtn");
const diameterInput = document.getElementById("diameter");
const results = document.getElementById("results");
const luasSpan = document.getElementById("luas");
const kelilingSpan = document.getElementById("keliling");
const messageDiv = document.getElementById("message");
const logoutBtn = document.getElementById("logoutBtn");
const welcomeMessage = document.getElementById("welcome-message");

function showMessage(text, type = "error") {
  messageDiv.textContent = text;
  messageDiv.className = `message ${type}`;
  messageDiv.style.display = "block";
  setTimeout(() => {
    messageDiv.style.display = "none";
  }, 5000);
}

function arrayBufferToBase64(buffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

function base64ToArrayBuffer(base64) {
  base64 = base64.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Authentication functions
async function startRegistration(username) {
  try {
    const response = await fetch(`${BACKEND_URL}${API_PREFIX}/registerStart`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Registration start failed");
    }

    const options = await response.json();

    options.challenge = base64ToArrayBuffer(options.challenge);
    options.user.id = base64ToArrayBuffer(options.user.id);

    const credential = await navigator.credentials.create({
      publicKey: options,
    });

    await finishRegistration(credential);
  } catch (error) {
    showMessage(error.message, "error");
    resetAuthUI();
  }
}

async function finishRegistration(credential) {
  try {
    const credentialJSON = {
      id: credential.id,
      rawId: arrayBufferToBase64(credential.rawId),
      type: credential.type,
      response: {
        clientDataJSON: arrayBufferToBase64(credential.response.clientDataJSON),
        attestationObject: arrayBufferToBase64(
          credential.response.attestationObject
        ),
      },
    };

    const response = await fetch(`${BACKEND_URL}${API_PREFIX}/registerFinish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentialJSON),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Registration failed");
    }

    const result = await response.json();
    currentUser = result.username || usernameInput.value;
    showCalculator();
    showMessage("Registration successful!", "success");
  } catch (error) {
    showMessage(error.message, "error");
    resetAuthUI();
  }
}

async function startLogin(username) {
  try {
    const response = await fetch(`${BACKEND_URL}${API_PREFIX}/loginStart`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Login start failed");
    }

    const options = await response.json();

    options.challenge = base64ToArrayBuffer(options.challenge);
    if (options.allowCredentials) {
      options.allowCredentials = options.allowCredentials.map((cred) => ({
        ...cred,
        id: base64ToArrayBuffer(cred.id),
      }));
    }

    const credential = await navigator.credentials.get({ publicKey: options });

    await finishLogin(credential);
  } catch (error) {
    showMessage(error.message, "error");
    resetAuthUI();
  }
}

async function finishLogin(credential) {
  try {
    const credentialJSON = {
      id: credential.id,
      rawId: arrayBufferToBase64(credential.rawId),
      type: credential.type,
      response: {
        clientDataJSON: arrayBufferToBase64(credential.response.clientDataJSON),
        authenticatorData: arrayBufferToBase64(
          credential.response.authenticatorData
        ),
        signature: arrayBufferToBase64(credential.response.signature),
        userHandle: credential.response.userHandle
          ? arrayBufferToBase64(credential.response.userHandle)
          : null,
      },
    };

    const response = await fetch(`${BACKEND_URL}${API_PREFIX}/loginFinish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentialJSON),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Login failed");
    }

    const result = await response.json();
    currentUser = result.username || usernameInput.value;
    showCalculator();
    showMessage("Login successful!", "success");
  } catch (error) {
    showMessage(error.message, "error");
    resetAuthUI();
  }
}

// Calculator functions
async function calculateCircle() {
  const diameter = parseFloat(diameterInput.value);

  if (!diameter || diameter <= 0) {
    showMessage("Please enter a valid diameter", "error");
    return;
  }

  try {
    const response = await fetch(`${BACKEND_URL}${API_PREFIX}/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ diameter }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Calculation failed");
    }

    const result = await response.json();
    luasSpan.textContent = result.luas;
    kelilingSpan.textContent = result.keliling;
    results.style.display = "block";
    showMessage("Calculation complete!", "success");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

function showUsernameInput() {
  registerBtn.style.display = "none";
  loginBtn.style.display = "none";
  usernameSection.style.display = "block";
  usernameInput.focus();
}

function resetAuthUI() {
  registerBtn.style.display = "inline-block";
  loginBtn.style.display = "inline-block";
  usernameSection.style.display = "none";
  usernameInput.value = "";
  isRegistering = false;
}

function showCalculator() {
  authSection.style.display = "none";
  calculatorSection.style.display = "block";
  welcomeMessage.textContent = `Welcome, ${currentUser}!`;
}

function logout() {
  currentUser = null;
  authSection.style.display = "block";
  calculatorSection.style.display = "none";
  results.style.display = "none";
  diameterInput.value = "";
  resetAuthUI();
  showMessage("Logged out successfully", "success");
}

// Event listeners
registerBtn.addEventListener("click", () => {
  isRegistering = true;
  showUsernameInput();
});

loginBtn.addEventListener("click", () => {
  isRegistering = false;
  showUsernameInput();
});

submitUsername.addEventListener("click", () => {
  const username = usernameInput.value.trim();
  if (!username) {
    showMessage("Please enter a username", "error");
    return;
  }

  if (isRegistering) {
    startRegistration(username);
  } else {
    startLogin(username);
  }
});

cancelAuth.addEventListener("click", resetAuthUI);

calculateBtn.addEventListener("click", calculateCircle);

logoutBtn.addEventListener("click", logout);

diameterInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    calculateCircle();
  }
});

usernameInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    submitUsername.click();
  }
});
