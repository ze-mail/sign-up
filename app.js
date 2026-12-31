const WORKER_URL = "https://z-mail.charlotte-zenitsu.workers.dev";
const DOMAIN = "zenon.qd.je";
const USED_PHONES_STORAGE_KEY = "zenon_registered_phones_v1";
const USED_EMAILS_STORAGE_KEY = "zenon_registered_emails_v1";

const COUNTRY_DIAL_CODES = {
  EG: "+20", SA: "+966", AE: "+971", KW: "+965", QA: "+974", BH: "+973",
  OM: "+968", JO: "+962", LB: "+961", IQ: "+964", SY: "+963", PS: "+970",
  YE: "+967", DZ: "+213", MA: "+212", TN: "+216", LY: "+218", SD: "+249",
  MR: "+222", SO: "+252", DJ: "+253", KM: "+269", US: "+1", GB: "+44",
  CA: "+1", AU: "+61", NZ: "+64", DE: "+49", FR: "+33", ES: "+34",
  IT: "+39", PT: "+351", NL: "+31", BE: "+32", CH: "+41", AT: "+43",
  SE: "+46", NO: "+47", DK: "+45", FI: "+358", PL: "+48", RU: "+7",
  UA: "+380", TR: "+90", GR: "+30", JP: "+81", KR: "+82", CN: "+86",
  IN: "+91", ID: "+62", MY: "+60", SG: "+65", TH: "+66", VN: "+84",
  PH: "+63", PK: "+92", BD: "+880", BR: "+55", MX: "+52", AR: "+54",
  CL: "+56", CO: "+57", PE: "+51", ZA: "+27", NG: "+234", KE: "+254"
};

const COUNTRY_CODES = Object.keys(COUNTRY_DIAL_CODES);
let currentLang = detectBrowserLanguage();

const els = {
  langSelect: document.getElementById("langSelect"),
  step1Form: document.getElementById("step1Form"),
  step2Form: document.getElementById("step2Form"),
  successView: document.getElementById("successView"),
  dotStep1: document.getElementById("dotStep1"),
  dotStep2: document.getElementById("dotStep2"),
  fullName: document.getElementById("fullName"),
  dob: document.getElementById("dob"),
  country: document.getElementById("country"),
  gender: document.getElementById("gender"),
  customGenderWrap: document.getElementById("customGenderWrap"),
  customGender: document.getElementById("customGender"),
  phone: document.getElementById("phone"),
  step1Error: document.getElementById("step1Error"),
  emailUser: document.getElementById("emailUser"),
  password: document.getElementById("password"),
  togglePassBtn: document.getElementById("togglePassBtn"),
  step2Error: document.getElementById("step2Error"),
  btnNext: document.getElementById("btnNext"),
  btnBack: document.getElementById("btnBack"),
  btnCreate: document.getElementById("btnCreate"),
  createdEmailDisplay: document.getElementById("createdEmailDisplay")
};

function getStoredList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveToStoredList(key, value) {
  try {
    const list = getStoredList(key);
    if (!list.includes(value)) {
      list.push(value);
      localStorage.setItem(key, JSON.stringify(list));
    }
  } catch (e) {}
}

function setMaxDobDate() {
  const today = new Date();
  const maxYear = today.getFullYear() - 14;
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  els.dob.max = `${maxYear}-${month}-${day}`;
}

function calculateAge(dobString) {
  if (!dobString) return -1;
  const parts = dobString.split("-");
  if (parts.length !== 3) return -1;
  const birthYear = parseInt(parts[0], 10);
  const birthMonth = parseInt(parts[1], 10);
  const birthDay = parseInt(parts[2], 10);
  if (isNaN(birthYear) || isNaN(birthMonth) || isNaN(birthDay)) return -1;

  const today = new Date();
  let age = today.getFullYear() - birthYear;
  const currentMonth = today.getMonth() + 1;
  const currentDay = today.getDate();

  if (currentMonth < birthMonth || (currentMonth === birthMonth && currentDay < birthDay)) {
    age--;
  }
  return age;
}

function populateCountries(lang) {
  const prevValue = els.country.value;
  const dict = getCurrentDictionary(lang);
  let displayNames = null;

  try {
    displayNames = new Intl.DisplayNames([lang], { type: "region" });
  } catch (e) {
    displayNames = null;
  }

  const list = COUNTRY_CODES.map((code) => {
    let label = code;
    if (displayNames) {
      try {
        label = displayNames.of(code) || code;
      } catch (e) {
        label = code;
      }
    }
    const dial = COUNTRY_DIAL_CODES[code];
    return { code, label: `${label} (${dial})` };
  }).sort((a, b) => a.label.localeCompare(b.label, lang));

  els.country.innerHTML = "";
  const placeholderOpt = document.createElement("option");
  placeholderOpt.value = "";
  placeholderOpt.disabled = true;
  placeholderOpt.selected = !prevValue;
  placeholderOpt.id = "optSelectCountry";
  placeholderOpt.textContent = dict.optSelectCountry;
  els.country.appendChild(placeholderOpt);

  for (const item of list) {
    const opt = document.createElement("option");
    opt.value = item.code;
    opt.textContent = item.label;
    if (item.code === prevValue) {
      opt.selected = true;
    }
    els.country.appendChild(opt);
  }
}

function applyLanguage(lang) {
  currentLang = SUPPORTED_LANGS.includes(lang) ? lang : "en";
  const dict = getCurrentDictionary(currentLang);

  document.documentElement.lang = currentLang;
  document.documentElement.dir = dict.dir;
  els.langSelect.value = currentLang;

  const textMap = [
    "titleStep1", "subtitleStep1", "labelName", "labelDob", "labelCountry",
    "labelGender", "optSelectGender", "optMale", "optFemale", "optCustom",
    "labelCustomGender", "labelPhone", "btnNext", "titleStep2", "subtitleStep2",
    "labelEmail", "emailHint", "labelPassword", "passwordHint", "btnBack",
    "btnCreate", "titleSuccess", "subtitleSuccess"
  ];

  for (const key of textMap) {
    const node = document.getElementById(key);
    if (node && dict[key]) {
      node.textContent = dict[key];
    }
  }

  populateCountries(currentLang);
  hideError(els.step1Error);
  hideError(els.step2Error);
}

function showError(banner, message) {
  banner.textContent = message;
  banner.classList.remove("hidden");
}

function hideError(banner) {
  banner.textContent = "";
  banner.classList.add("hidden");
}

function switchStep(stepNumber) {
  els.step1Form.classList.remove("active");
  els.step2Form.classList.remove("active");
  els.successView.classList.remove("active");

  if (stepNumber === 1) {
    els.step1Form.classList.add("active");
    els.dotStep1.classList.add("active");
    els.dotStep2.classList.remove("active");
  } else if (stepNumber === 2) {
    els.step2Form.classList.add("active");
    els.dotStep1.classList.add("active");
    els.dotStep2.classList.add("active");
  } else if (stepNumber === 3) {
    els.successView.classList.add("active");
    els.dotStep1.classList.add("active");
    els.dotStep2.classList.add("active");
  }
}

function normalizePhone(raw) {
  let cleaned = raw.replace(/[\s\-().]/g, "").trim();
  if (cleaned.startsWith("00")) {
    cleaned = "+" + cleaned.slice(2);
  }
  return cleaned;
}

function isValidPhoneForCountry(phone, countryCode) {
  const dialCode = COUNTRY_DIAL_CODES[countryCode];
  if (!dialCode || !phone.startsWith(dialCode)) return false;
  const subscriberDigits = phone.slice(dialCode.length);
  if (!/^[0-9]{6,12}$/.test(subscriberDigits)) return false;
  if (countryCode === "EG" && subscriberDigits.startsWith("0")) return false;
  return true;
}

function isValidLocalPart(localPart) {
  if (!/^[a-z0-9.]+$/.test(localPart)) return false;
  if (localPart.startsWith(".") || localPart.endsWith(".") || localPart.includes("..")) return false;
  const lettersCount = (localPart.match(/[a-z]/g) || []).length;
  if (lettersCount < 3) return false;
  const dotsCount = (localPart.match(/\./g) || []).length;
  if (dotsCount > 2) return false;
  return true;
}

function isValidPassword(pass) {
  return /^[A-Za-z0-9@#$_&]{6,}$/.test(pass);
}

async function storeCredentialsInBrowser(fullEmail, password, displayName) {
  if (!window.PasswordCredential || !navigator.credentials) return;
  try {
    const cred = new window.PasswordCredential({
      id: fullEmail,
      password: password,
      name: displayName
    });
    await navigator.credentials.store(cred);
  } catch (e) {}
}

els.langSelect.addEventListener("change", (e) => {
  applyLanguage(e.target.value);
});

els.country.addEventListener("change", () => {
  const code = els.country.value;
  const dial = COUNTRY_DIAL_CODES[code];
  if (dial) {
    els.phone.value = dial + " ";
    els.phone.placeholder = dial + " ...";
    els.phone.focus();
  }
});

els.gender.addEventListener("change", () => {
  if (els.gender.value === "custom") {
    els.customGenderWrap.classList.remove("hidden");
    els.customGender.required = true;
  } else {
    els.customGenderWrap.classList.add("hidden");
    els.customGender.required = false;
    els.customGender.value = "";
  }
});

els.emailUser.addEventListener("input", () => {
  let val = els.emailUser.value.toLowerCase().replace(/[^a-z0-9.]/g, "");
  const parts = val.split(".");
  if (parts.length > 3) {
    val = parts.slice(0, 3).join(".") + parts.slice(3).join("");
  }
  els.emailUser.value = val;
});

els.password.addEventListener("input", () => {
  els.password.value = els.password.value.replace(/[^A-Za-z0-9@#$_&]/g, "");
});

els.togglePassBtn.addEventListener("click", () => {
  els.password.type = els.password.type === "password" ? "text" : "password";
});

els.step1Form.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError(els.step1Error);
  const dict = getCurrentDictionary(currentLang);

  const name = els.fullName.value.trim();
  const dob = els.dob.value.trim();
  const country = els.country.value;
  const genderVal = els.gender.value;
  const customGenderVal = els.customGender.value.trim();
  const cleanPhone = normalizePhone(els.phone.value);

  if (!name || !country || !genderVal || (genderVal === "custom" && !customGenderVal)) {
    showError(els.step1Error, dict.errRequired);
    return;
  }

  if (!dob) {
    showError(els.step1Error, dict.errDobRequired);
    return;
  }

  if (calculateAge(dob) < 14) {
    showError(els.step1Error, dict.errAgeUnder14);
    return;
  }

  const expectedDial = COUNTRY_DIAL_CODES[country];
  if (!cleanPhone.startsWith(expectedDial)) {
    showError(els.step1Error, dict.errPhoneDialCode.replace("{code}", expectedDial));
    return;
  }

  if (!isValidPhoneForCountry(cleanPhone, country)) {
    showError(els.step1Error, dict.errPhoneInvalid);
    return;
  }

  if (getStoredList(USED_PHONES_STORAGE_KEY).includes(cleanPhone)) {
    showError(els.step1Error, dict.errPhoneUsed);
    return;
  }

  els.btnNext.disabled = true;
  els.btnNext.textContent = dict.btnChecking;

  try {
    const res = await fetch(`${WORKER_URL}/auth/check-phone`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: cleanPhone })
    });

    if (res.status === 409) {
      saveToStoredList(USED_PHONES_STORAGE_KEY, cleanPhone);
      showError(els.step1Error, dict.errPhoneUsed);
      return;
    }

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.exists === true || data.used === true || data.available === false) {
        saveToStoredList(USED_PHONES_STORAGE_KEY, cleanPhone);
        showError(els.step1Error, dict.errPhoneUsed);
        return;
      }
    }

    switchStep(2);
  } catch (err) {
    showError(els.step1Error, dict.errNetwork);
  } finally {
    els.btnNext.disabled = false;
    els.btnNext.textContent = dict.btnNext;
  }
});

els.btnBack.addEventListener("click", () => {
  hideError(els.step2Error);
  switchStep(1);
});

els.step2Form.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError(els.step2Error);
  const dict = getCurrentDictionary(currentLang);

  const localPart = els.emailUser.value.trim().toLowerCase();
  const password = els.password.value;
  const cleanPhone = normalizePhone(els.phone.value);
  const fullEmail = `${localPart}@${DOMAIN}`;

  if (getStoredList(USED_PHONES_STORAGE_KEY).includes(cleanPhone)) {
    showError(els.step2Error, dict.errPhoneUsed);
    return;
  }

  if (!isValidLocalPart(localPart)) {
    showError(els.step2Error, dict.errEmailInvalid);
    return;
  }

  if (getStoredList(USED_EMAILS_STORAGE_KEY).includes(fullEmail)) {
    showError(els.step2Error, dict.errEmailTaken);
    return;
  }

  if (!isValidPassword(password)) {
    showError(els.step2Error, dict.errPassInvalid);
    return;
  }

  els.btnCreate.disabled = true;
  els.btnCreate.textContent = dict.btnCreating;

  try {
    const fullName = els.fullName.value.trim();
    const payload = {
      displayName: fullName,
      name: fullName,
      dob: els.dob.value,
      country: els.country.value,
      gender: els.gender.value === "custom" ? els.customGender.value.trim() : els.gender.value,
      phone: cleanPhone,
      username: localPart,
      email: fullEmail,
      password: password
    };

    const res = await fetch(`${WORKER_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok || data.error || data.success === false) {
      const errCode = (data.code || data.error || data.message || "").toString().toLowerCase();
      if (errCode.includes("phone") || errCode.includes("الهاتف")) {
        saveToStoredList(USED_PHONES_STORAGE_KEY, cleanPhone);
        showError(els.step2Error, dict.errPhoneUsed);
      } else if (
        res.status === 409 ||
        errCode.includes("taken") ||
        errCode.includes("exist") ||
        errCode.includes("unavailable") ||
        errCode.includes("email") ||
        errCode.includes("محجوز")
      ) {
        saveToStoredList(USED_EMAILS_STORAGE_KEY, fullEmail);
        showError(els.step2Error, dict.errEmailTaken);
      } else {
        showError(els.step2Error, data.error || data.message || dict.errNetwork);
      }
      return;
    }

    saveToStoredList(USED_PHONES_STORAGE_KEY, cleanPhone);
    saveToStoredList(USED_EMAILS_STORAGE_KEY, fullEmail);
    els.emailUser.value = fullEmail;
    await storeCredentialsInBrowser(fullEmail, password, fullName);

    els.createdEmailDisplay.textContent = fullEmail;
    switchStep(3);
  } catch (err) {
    showError(els.step2Error, dict.errNetwork);
  } finally {
    els.btnCreate.disabled = false;
    els.btnCreate.textContent = dict.btnCreate;
  }
});

setMaxDobDate();
applyLanguage(currentLang);
