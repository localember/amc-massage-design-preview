/* Inquiry form. Posts to the clinic HighLevel webhook. Fires generate_lead only after HTTP 2xx. */
(function () {
  "use strict";
  var HOOKS = {"Copperas Cove":"https://services.leadconnectorhq.com/hooks/RZotCXbZEKIVj4JcSzB9/webhook-trigger/tmTl4l0KkfLgGa5N9kYh","Georgetown":"https://services.leadconnectorhq.com/hooks/MUgNJXFDI37JQpZpTpdS/webhook-trigger/3fe664bd-843b-48a4-91f2-d1cb5272dfa3","West Georgetown":"https://services.leadconnectorhq.com/hooks/tpQkMet4Y9d2i5WnxmmP/webhook-trigger/0wZummUl9370zZVWX0hP","Hewitt":"https://services.leadconnectorhq.com/hooks/7PVuIOHahZDdAMyFxhwe/webhook-trigger/OvseggvRxdyP3JLsKWzF","Jarrell":"https://services.leadconnectorhq.com/hooks/SHV4XTWnUnmduWh52G1R/webhook-trigger/Rn2rd6MThaPRqPNFqUp8","Killeen":"https://services.leadconnectorhq.com/hooks/D3AT2bRo2MHoztDpBnij/webhook-trigger/fM2XRvGrlzyVYeBMcIjo","Round Rock":"https://services.leadconnectorhq.com/hooks/ioWHY709CfQ6zCZOWgIf/webhook-trigger/d7e91bcc-1308-47a6-a214-994c13bd20e2","Taylor":"https://services.leadconnectorhq.com/hooks/y9bZSuwhMoo1pGfewZ43/webhook-trigger/bKi25AYTENCi8ThgBwT3","Temple":"https://services.leadconnectorhq.com/hooks/xK0nD7qjPFwlYLNPNYpS/webhook-trigger/Ck7FfuF2LFQEQ3gMZkn0","Waco":"https://services.leadconnectorhq.com/hooks/3LcfZ77ab6tOLigOTzRt/webhook-trigger/riRjWgWKAKbkQ0RRBoFu","North Waco":"https://services.leadconnectorhq.com/hooks/vU5cyrX4SORsZ2rmClvB/webhook-trigger/DMz56mbgO6pS3BnCaZDU"};
  var started = Date.now();
  var KEYS = {
    "first name": "first_name",
    "last name": "last_name",
    "full name": "full_name",
    "name": "full_name",
    "phone": "phone",
    "email": "email",
    "message": "message",
    "how can we help?": "message",
    "your concern": "message",
    "office": "location",
    "preferred location": "location"
  };

  function onReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  function labelText(lab) {
    return (lab.textContent || "").replace(/\s+/g, " ").trim().toLowerCase().replace(/:$/, "");
  }

  function fieldInput(lab) {
    var inner = lab.querySelector("input, textarea, select");
    if (inner) return inner;
    var n = lab.nextElementSibling;
    if (n && /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName)) return n;
    return null;
  }

  function readFields(form) {
    var data = {};
    var nodes = form.querySelectorAll("label");
    for (var i = 0; i < nodes.length; i++) {
      var lab = nodes[i];
      var input = fieldInput(lab);
      if (!input || input.name === "website" || input.type === "hidden") continue;
      if (input.type === "checkbox" || input.type === "radio") continue;
      var key = KEYS[labelText(lab)] || labelText(lab).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
      if (!key) continue;
      data[key] = (input.value || "").trim();
    }
    return data;
  }

  function splitName(data) {
    var source = data.full_name || "";
    if (!data.first_name && source) {
      var parts = source.split(/\s+/);
      data.first_name = parts.shift() || "";
      data.last_name = parts.join(" ");
    }
  }

  function selectedOffice(form, data) {
    var sel = form.querySelector("select[data-office-select]");
    if (sel && sel.value) return sel.value.trim();
    var preset = form.getAttribute("data-office") || "";
    if (preset) return preset.trim();
    var hidden = form.querySelector('input[type="hidden"][name="office"]');
    if (hidden && hidden.value) return hidden.value.trim();
    return (data.location || "").trim();
  }

  function syncOffice(form, office) {
    var hidden = form.querySelector('input[type="hidden"][name="office"]');
    if (hidden) hidden.value = office || "";
  }

  var INFO_LEAD = "By checking this box, I agree to receive informational and customer-care text messages (appointment reminders, office updates, and inquiry responses) from ";
  var PROMO_LEAD = "By checking this box, I agree to receive promotional and marketing text messages (special offers and wellness promotions) from ";
  var CONSENT_TAIL = " at the mobile number provided. Message frequency varies. Msg & data rates may apply. Reply HELP for help or STOP to opt out. Consent is not a condition of care or purchase.";
  var consentSeq = 0;

  function consentYes(form, name) {
    var el = form.querySelector('input[type="checkbox"][name="' + name + '"]');
    return (el && el.checked) ? "Yes" : "No";
  }

  function consentClinicName(office) {
    office = (office || "").replace(/\s+/g, " ").trim();
    if (!office) return "Anthony Medical & Chiropractic Center";
    if (office.toLowerCase() === "pflugerville") return "Anthony Medical & Chiropractic Center - Pflugerville (Waco Integrated Medical)";
    if (office === "Georgetown East" || office === "Georgetown") return "Anthony Medical & Chiropractic Center - Georgetown";
    return "Anthony Medical & Chiropractic Center - " + office;
  }

  function paintConsent(form) {
    var name = consentClinicName(selectedOffice(form, {}));
    var nodes = form.querySelectorAll(".consent-who");
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = name;
  }

  function consentBox(name, lead) {
    consentSeq += 1;
    var id = name + "_" + consentSeq;
    var lab = document.createElement("label");
    lab.className = "check";
    lab.htmlFor = id;
    var input = document.createElement("input");
    input.type = "checkbox";
    input.name = name;
    input.id = id;
    input.value = "Yes";
    var span = document.createElement("span");
    span.appendChild(document.createTextNode(lead));
    var who = document.createElement("span");
    who.className = "consent-who";
    span.appendChild(who);
    span.appendChild(document.createTextNode(CONSENT_TAIL));
    lab.appendChild(input);
    lab.appendChild(span);
    return lab;
  }

  function ensureConsent(form) {
    var info = form.querySelector('input[type="checkbox"][name="sms_consent_informational"]');
    var promo = form.querySelector('input[type="checkbox"][name="sms_consent_promotional"]');
    var holder = form.querySelector(".consent-box");
    if (!info || !promo) {
      if (!holder) {
        holder = document.createElement("div");
        holder.className = "consent-box";
        var btn = form.querySelector("button");
        if (btn) form.insertBefore(holder, btn);
        else form.appendChild(holder);
      }
      if (!info) holder.appendChild(consentBox("sms_consent_informational", INFO_LEAD));
      if (!promo) holder.appendChild(consentBox("sms_consent_promotional", PROMO_LEAD));
    }
    if (!form.querySelector(".consent-policy")) {
      var p = document.createElement("p");
      p.className = "consent-policy";
      p.innerHTML = 'View our <a href="/privacy-policy/">Privacy Policy</a> and <a href="/terms-service/">SMS Terms &amp; Conditions</a>.';
      var anchor = form.querySelector('input[name="sms_consent_promotional"]');
      var lab = anchor && anchor.closest ? anchor.closest("label") : null;
      if (lab && lab.parentNode) {
        if (lab.nextSibling) lab.parentNode.insertBefore(p, lab.nextSibling);
        else lab.parentNode.appendChild(p);
      } else if (holder) {
        holder.appendChild(p);
      } else {
        form.appendChild(p);
      }
    }
    paintConsent(form);
    var selects = form.querySelectorAll("select");
    for (var s = 0; s < selects.length; s++) {
      if (selects[s].getAttribute("data-consent-bound")) continue;
      selects[s].setAttribute("data-consent-bound", "1");
      selects[s].addEventListener("change", function () { paintConsent(form); });
    }
  }

  function hookFor(office) {
    if (office && HOOKS[office]) return { office: office, url: HOOKS[office] };
    return null;
  }

  function bind(form) {
    var sel = form.querySelector("select[data-office-select]");
    if (sel) {
      sel.addEventListener("change", function () { syncOffice(form, sel.value); });
    }
    var preset = form.getAttribute("data-office") || "";
    if (preset) syncOffice(form, preset);

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var note = form.querySelector(".off");
      function say(t) { if (note) note.textContent = t; }
      var data = readFields(form);
      splitName(data);
      var hp = form.querySelector('input[name="website"]');
      var spam = (hp && hp.value) || (Date.now() - started < 3000);
      if (!(data.email || data.phone)) {
        say("Add an email or phone so the office can reach you.");
        return;
      }
      var office = selectedOffice(form, data);
      syncOffice(form, office);
      var dest = hookFor(office);
      if (!dest) {
        say("Choose an office so this goes to the right place.");
        return;
      }
      var msg = data.message || "";
      if (spam) msg = ("POSSIBLE SPAM: " + msg).trim();
      var btn = form.querySelector("button");
      var srcEl = form.querySelector('input[type="hidden"][name="source"]');
      var source = (srcEl && srcEl.value) || "anthonymassage.com";
      var payload = {
        first_name: data.first_name || "",
        last_name: data.last_name || "",
        firstName: data.first_name || "",
        lastName: data.last_name || "",
        fname: data.first_name || "",
        lname: data.last_name || "",
        name: data.full_name || ((data.first_name || "") + " " + (data.last_name || "")).trim(),
        email: data.email || "",
        phone: data.phone || "",
        message: msg,
        office: dest.office,
        location: dest.office,
        source: source,
        page_url: location.href,
        page: location.pathname,
        form_name: btn ? (btn.textContent || "").replace(/\s+/g, " ").trim() : "Inquiry",
        dnd: false,
        sms_consent_informational: consentYes(form, "sms_consent_informational"),
        sms_consent_promotional: consentYes(form, "sms_consent_promotional")
      };
      if (String(payload.first_name).toUpperCase() === "TEST" && /do not contact/i.test(payload.last_name)) {
        payload.dnd = true;
      }
      if (btn) btn.disabled = true;
      say("Sending...");
      var ctl = (typeof AbortController === "function") ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
      fetch(dest.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload),
        signal: ctl ? ctl.signal : undefined
      }).then(function (r) {
        clearTimeout(timer);
        if (!r.ok) throw new Error("bad");
        say("Your inquiry was received. The office will follow up to schedule.");
        if (typeof window.gtag === "function") {
          window.gtag("event", "generate_lead", {
            clinic_location: String(dest.office || "").toLowerCase().replace(/\s+/g, "-"),
            form_name: payload.form_name
          });
        }
      }).catch(function () {
        clearTimeout(timer);
        if (btn) btn.disabled = false;
        say("Not sent. Please call the office.");
      });
    });
  }

  function upgrade(box) {
    if (!box || box.getAttribute("data-lead") === "on") return;
    var form = document.createElement("form");
    form.className = box.className;
    form.id = box.id;
    form.setAttribute("data-lead", "on");
    form.setAttribute("novalidate", "novalidate");
    if (box.getAttribute("data-office")) form.setAttribute("data-office", box.getAttribute("data-office"));
    form.innerHTML = box.innerHTML;
    var controls = form.querySelectorAll("input, textarea, select, button");
    for (var i = 0; i < controls.length; i++) {
      controls[i].disabled = false;
      controls[i].removeAttribute("disabled");
    }
    var btn = form.querySelector("button");
    if (btn) btn.type = "submit";
    var hp = document.createElement("input");
    hp.type = "text";
    hp.name = "website";
    hp.tabIndex = -1;
    hp.autocomplete = "off";
    hp.setAttribute("aria-hidden", "true");
    hp.style.position = "absolute";
    hp.style.left = "-9999px";
    hp.style.height = "0";
    hp.style.width = "0";
    hp.style.opacity = "0";
    form.appendChild(hp);
    var note = form.querySelector(".off");
    if (note) note.textContent = "";
    ensureConsent(form);
    box.parentNode.replaceChild(form, box);
    bind(form);
  }

  onReady(function () {
    var boxes = document.querySelectorAll(".formbox");
    for (var j = 0; j < boxes.length; j++) upgrade(boxes[j]);
  });
})();
