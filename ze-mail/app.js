const WORKER_URL = "https://z-mail.charlotte-zenitsu.workers.dev";
const DOMAIN = "zenon.qd.je";

const COUNTRY_CODES = [
  "EG", "SA", "AE", "KW", "QA", "BH", "OM", "JO", "LB", "IQ", "SY", "PS", "YE",
  "DZ", "MA", "TN", "LY", "SD", "MR", "SO", "DJ", "KM",
  "US", "GB", "CA", "AU", "NZ", "DE", "FR", "ES", "IT", "PT", "NL", "BE", "CH",
  "AT", "SE", "NO", "DK", "FI", "PL", "RU", "UA", "TR", "GR",
  "JP", "KR", "CN", "IN", "ID", "MY", "SG", "TH", "VN", "PH", "PK", "BD",
  "BR", "MX", "AR", "CL", "CO", "PE", "ZA", "NG", "KE"
];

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
  btnReset: document.getElementById("btnReset"),
  createdEmailDisplay: document.getElementById("createdEmailDisplay")
};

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
    return { code, label };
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
    "titleStep1",
    "subtitleStep1",
    "labelName",
    "labelDob",
    "labelCountry",
    "labelGender",
    "optSelectGender",
    "optMale",
    "optFemale",
    "optCustom",
    "labelCustomGender",
    "labelPhone",
    "btnNext",
    "titleStep2",
    "subtitleStep2",
    "labelEmail",
    "emailHint",
    "labelPassword",
    "passwordHint",
    "btnBack",
    "btnCreate",
    "titleSuccess",
    "subtitleSuccess",
    "btnReset"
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
  return raw.replace(/[\s\-().]/g, "").trim();
}

function isValidPhone(phone) {
  return /^\+?[0-9]{7,15}$/.test(phone);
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

els.langSelect.addEventListener("change", (e) => {
  applyLanguage(e.target.value);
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
  const isPass = els.password.type === "password";
  els.password.type = isPass ? "text" : "password";
});

els.step1Form.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError(els.step1Error);
  const dict = getCurrentDictionary(currentLang);

  const name = els.fullName.value.trim();
  const dob = els.dob.value;
  const country = els.country.value;
  const genderVal = els.gender.value;
  const customGenderVal = els.customGender.value.trim();
  const cleanPhone = normalizePhone(els.phone.value);

  if (!name || !dob || !country || !genderVal || (genderVal === "custom" && !customGenderVal)) {
    showError(els.step1Error, dict.errRequired);
    return;
  }

  if (!isValidPhone(cleanPhone)) {
    showError(els.step1Error, dict.errPhoneInvalid);
    return;
  }

  els.btnNext.disabled = true;
  try {
    const res = await fetch(`${WORKER_URL}/check-phone`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: cleanPhone })
    });

    if (res.status === 409) {
      showError(els.step1Error, dict.errPhoneUsed);
      return;
    }

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.exists === true || data.used === true || data.available === false) {
        showError(els.step1Error, dict.errPhoneUsed);
        return;
      }
    }

    switchStep(2);
  } catch (err) {
    switchStep(2);
  } finally {
    els.btnNext.disabled = false;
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

  if (!isValidLocalPart(localPart)) {
    showError(els.step2Error, dict.errEmailInvalid);
    return;
  }

  if (!isValidPassword(password)) {
    showError(els.step2Error, dict.errPassInvalid);
    return;
  }

  const fullEmail = `${localPart}@${DOMAIN}`;
  const payload = {
    name: els.fullName.value.trim(),
    dob: els.dob.value,
    country: els.country.value,
    gender: els.gender.value === "custom" ? els.customGender.value.trim() : els.gender.value,
    phone: cleanPhone,
    username: localPart,
    email: fullEmail,
    password: password
  };

  els.btnCreate.disabled = true;
  els.btnCreate.textContent = dict.btnCreating;

  try {
    const res = await fetch(`${WORKER_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok || data.error || data.success === false) {
      const errCode = (data.code || data.error || "").toString().toLowerCase();
      if (errCode.includes("phone")) {
        showError(els.step2Error, dict.errPhoneUsed);
      } else if (
        res.status === 409 ||
        errCode.includes("taken") ||
        errCode.includes("exist") ||
        errCode.includes("unavailable") ||
        errCode.includes("email")
      ) {
        showError(els.step2Error, dict.errEmailTaken);
      } else {
        showError(els.step2Error, data.message || dict.errNetwork);
      }
      return;
    }

    els.createdEmailDisplay.textContent = fullEmail;
    switchStep(3);
  } catch (err) {
    showError(els.step2Error, dict.errNetwork);
  } finally {
    els.btnCreate.disabled = false;
    els.btnCreate.textContent = dict.btnCreate;
  }
});

els.btnReset.addEventListener("click", () => {
  els.step1Form.reset();
  els.step2Form.reset();
  els.customGenderWrap.classList.add("hidden");
  hideError(els.step1Error);
  hideError(els.step2Error);
  switchStep(1);
});

applyLanguage(currentLang);
