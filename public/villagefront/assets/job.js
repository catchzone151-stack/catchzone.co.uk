// The link's secret sits after the #, so browsers never send it to the web server.
(function () {
  var ENDPOINT = "https://cifnoqsssdahkgxbbkdw.supabase.co/functions/v1/job-link";
  var token = "";
  try { token = decodeURIComponent(location.hash.slice(1)); } catch (_) { token = ""; }
  var $ = function (id) { return document.getElementById(id); };
  var busy = false, job = null;

  function show(id) { ["loading", "job", "problem"].forEach(function (item) { $(item).hidden = item !== id; }); }
  function problem(title, text, canRetry) { $("problem-title").textContent = title; $("problem-text").textContent = text; $("retry").hidden = !canRetry; show("problem"); }
  function button(label, action, quiet) {
    var element = document.createElement("button");
    element.type = "button"; element.className = "button" + (quiet ? " quiet" : ""); element.textContent = label;
    element.addEventListener("click", function () { send(action); });
    $("actions").appendChild(element);
  }
  function render() {
    $("asked").textContent = (job.helperName ? "Hi " + job.helperName + ". " : "") + (job.askedBy || "A family member") + " asked if you can help:";
    $("title").textContent = job.title;
    $("when").textContent = job.when || ""; $("when").hidden = !job.when;
    $("actions").textContent = ""; $("state").className = "state";
    if (job.status === "done") $("state").textContent = "All done. Thank you!";
    else if (!job.open) $("state").textContent = "This has already been sorted. Thank you.";
    else if (job.status === "accepted") {
      $("state").textContent = "You said yes. Thank you! We’ve told " + (job.askedBy || "them") + ".";
      if (job.type === "task") button("I’ve done it", "done");
      button("I can’t do it any more", "declined", true);
    } else if (job.status === "declined") {
      $("state").textContent = "No problem. We’ve told " + (job.askedBy || "them") + ".";
      button("Actually, I can", "accepted", true);
    } else { $("state").textContent = ""; button("Yes, I’ll do it", "accepted"); button("Sorry, I can’t", "declined", true); }
    show("job");
  }
  async function send(action) {
    if (busy) return; busy = true;
    Array.prototype.forEach.call($("actions").children, function (element) { element.disabled = true; });
    try {
      var response = await fetch(ENDPOINT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(action ? { token: token, action: action } : { token: token }), referrerPolicy: "no-referrer" });
      if (response.status === 404) { problem("This link has stopped working", "It may have expired or been cancelled. Ask the person who sent it for a new one."); return; }
      if (!response.ok) throw new Error("unavailable");
      job = await response.json(); render();
    } catch (_) {
      if (job) { render(); $("state").textContent = "That didn’t save. Check your connection and try again."; $("state").className = "state bad"; }
      else problem("We couldn’t open this", "Check your connection and try again.", true);
    } finally { busy = false; }
  }
  $("retry").addEventListener("click", function () { show("loading"); send(); });
  if (/^[a-f0-9]{48}$/.test(token)) send(); else problem("This link isn’t complete", "Open the whole link from your message, or ask for a new one.");
})();
