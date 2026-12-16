(function () {
  var form = document.getElementById("waitlist");
  var status = document.getElementById("status");
  var button = form.querySelector("button");
  function say(text, kind) { status.textContent = text; status.className = "status " + kind; }
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    var email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say("Check your email address and try again.", "bad"); form.email.focus(); return; }
    button.disabled = true; say("Adding you…", "");
    try {
      var response = await fetch("/api/villagefront-waitlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email, website: form.website.value }) });
      var result = await response.json().catch(function () { return {}; });
      if (response.ok && result.ok) { form.querySelector(".field").hidden = true; form.querySelector("label").hidden = true; say("You’re on the list. We’ll email you when it’s ready.", "good"); return; }
      say(result.reason === "rate_limited" ? "Too many tries. Wait ten minutes, then try again." : "That didn’t go through. Please email info@catchzone.co.uk and we’ll add you.", "bad");
    } catch (_) { say("You seem to be offline. Check your connection and try again.", "bad"); }
    button.disabled = false;
  });
})();
